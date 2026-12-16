import { FC, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useForm, useStore } from "@tanstack/react-form";
import { Alert } from "react-bootstrap";
import { z } from "zod";
import {
  Contravention,
  CreateEnforcementActionInput,
  EnforcementAction,
  Investigation,
  InvestigationParty,
  UpdateEnforcementActionInput,
} from "@/generated/graphql";
import { useGraphQLQuery } from "@/app/graphql/hooks";
import { GET_INVESTIGATION } from "@/app/components/containers/investigations/details/investigation-details";
import { FormField } from "@/app/components/common/form-field";
import { CompSelect } from "@/app/components/common/comp-select";
import { CompInput } from "@/app/components/common/comp-input";
import { ValidationDatePicker } from "@/app/common/validation-date-picker";
import { ValidationTextArea } from "@/app/common/validation-textarea";
import { formatDateObjectAsString, parseUTCDateToLocal } from "@/app/common/date-utils";
import { useAppDispatch, useAppSelector } from "@/app/hooks/hooks";
import { selectOfficerAgency } from "@/app/store/reducers/app";
import { selectOfficersByAgency, toOfficerOption } from "@/app/store/reducers/officer";
import {
  selectAdministrativePenaltyStatuses,
  selectCourtProsecutionStatuses,
  selectEnforcementActionsByAgency,
  selectNoEnforcementActionCodes,
  selectOrderStatuses,
  selectOrderTypes,
  selectSanctionStatuses,
  selectSanctionTypes,
  selectTicketOutcomes,
  selectTicketTypes,
} from "@/app/store/reducers/code-table-selectors";
import { gql } from "graphql-request";
import { useGraphQLMutation } from "@/app/graphql/hooks/useGraphQLMutation";
import { ToggleError, ToggleSuccess } from "@/app/common/toast";
import {
  AttachmentSectionNames,
  EMPTY_SECTION_NAMES,
  EnforcementActionAttachmentSection,
  EnforcementActionAttachmentSectionHandle,
} from "./enforcement-action-attachment-section";
import { getPartyMissingFields, isPartyProfileComplete } from "@/app/common/party-name";
import {
  getFieldErrorMessage,
  getGraphQLErrorMessage,
  isPartyDuplicatedIdentifier,
  setFieldError,
} from "@/app/components/containers/parties/form/party-form-errors";
import { PARTY_DUPLICATE_MESSAGE } from "@/app/components/containers/parties/form/party-unique-fields";
import { joinWithAnd } from "@/app/common/methods";
import Option from "@apptypes/app/option";
import {
  NO_ENFORCEMENT_ACTION,
  NO_ENFORCEMENT_ACTION_LABEL,
  CODE_WARNING,
  CODE_VIOLATION_TICKET,
  CODE_ADMINISTRATIVE_SANCTION,
  CODE_ORDER,
  CODE_RESTORATIVE_JUSTICE,
  CODE_COURT_PROSECUTION,
  CODE_ADMINISTRATIVE_PENALTY,
  CODE_PROVINCIAL_TICKET,
  COMMENT_DECISION_CODES,
  NOC_ATTACHMENT_DESCRIPTION,
} from "./enforcement-action-constants";
import { Attachment } from "@/app/common/attachment-utils";
import { ContraventionSummary } from "@/app/components/containers/investigations/details/investigation-contravention/contravention-summary";
import { deleteEnforcementActionAttachments } from "@/app/common/enforcement-action-attachment-utils";

// Chapter numbers that enable NOC on violation tickets: Firearm Act (RSBC 1996 c. 145), Wildlife Act (RSBC 1996 c. 488) and Firearm Violence Prevention Act (SBC 2021 c. 7)
export const NOTICE_OF_CANCELLATION_ACT_CITATIONS = new Set(["Chapter 145", "Chapter 488", "Chapter 7"]);

// Section filters used when a violation ticket shows separate ticket and NOC attachment sections
const isNoticeOfCancellationAttachment = (attachment: Attachment): boolean =>
  attachment.description === NOC_ATTACHMENT_DESCRIPTION;
const isTicketAttachment = (attachment: Attachment): boolean => !isNoticeOfCancellationAttachment(attachment);

const YES_NO_OPTIONS = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

const CONTRAVENTION_NUMBER_OPTIONS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
];

const TICKET_DUPLICATE_MESSAGE =
  "This ticket number and number of contravention already exist on another violation ticket";
const TICKET_NUMBER_FORMAT_MESSAGE = "Ticket number must be 2 letters followed by 8 digits";
const TICKET_CONTRAVENTION_NUMBER_MESSAGE = "Number of contravention must be 1, 2 or 3";

const boolToOption = (value: boolean | null | undefined): string => {
  if (value == null) return "";
  return value ? "true" : "false";
};
const optionToBool = (value: string): boolean | null => (value === "" ? null : value === "true");

// ticket_amount is stored as Decimal(10, 2) so enforce max amount
const fineAmountValidator = z
  .string()
  .min(1, "Ticket fine amount is required")
  .refine(
    (val) => {
      const amount = Number.parseFloat(val);
      return Number.isNaN(amount) || amount < 100_000_000;
    },
    { message: "Ticket fine amount must be less than 100,000,000" },
  );
const paidAmountValidator = z.string().refine(
  (val) => {
    const amount = Number.parseFloat(val);
    return Number.isNaN(amount) || amount < 100_000_000;
  },
  { message: "Ticket paid amount must be less than 100,000,000" },
);
const UPDATE_INVESTIGATION_TIMESTAMP = gql`
  mutation UpdateInvestigationTimestamp($investigationGuid: String!) {
    updateInvestigationTimestamp(investigationGuid: $investigationGuid) {
      investigationGuid
      updatedTimestamp
    }
  }
`;

const ENFORCEMENT_ACTION_FIELDS = `
  enforcementActionIdentifier
  enforcementActionCode {
    enforcementActionCode
    shortDescription
  }
  dateIssued
  appUserIdentifier
  activeIndicator
  comment
  issuingOfficerIdentifier
  dateServed
  warningNumber
  sanctionTypeCode
  effectiveDate
  endDate
  sanctionStatusCode
  orderTypeCode
  orderStatusCode
  remediationRequired
  appealHearingDate
  hearingDate
  decisionDate
  courtProsecutionStatusCode
  administrativePenaltyStatusCode
  approvalInd
  ticket {
    ticketIdentifier
    ticketOutcomeCode
    fineAmount
    paidAmount
    ticketNumber
    contraventionNumber
    ticketTypeCode
    appealHearingDate
    paidDate
    noticeOfCancellationNumber
  }
`;

const CREATE_ENFORCEMENT_ACTION = gql`
  mutation CreateEnforcementAction($input: CreateEnforcementActionInput!) {
    createEnforcementAction(input: $input) {
      ${ENFORCEMENT_ACTION_FIELDS}
    }
  }
`;

const UPDATE_ENFORCEMENT_ACTION = gql`
  mutation UpdateEnforcementAction($input: UpdateEnforcementActionInput!) {
    updateEnforcementAction(input: $input) {
      ${ENFORCEMENT_ACTION_FIELDS}
    }
  }
`;

const REMOVE_ENFORCEMENT_ACTION = gql`
  mutation RemoveEnforcementAction($enforcementActionId: String!) {
    removeEnforcementAction(enforcementActionId: $enforcementActionId) {
      enforcementActionIdentifier
    }
  }
`;

interface EnforcementActionFormProps {
  investigationGuid: string;
  contravention?: Contravention;
  party?: InvestigationParty;
  primaryInvestigatorGuid?: string;
  enforcementAction?: EnforcementAction;
  existingAttachments: Attachment[];
  onDirtyChange?: (index: number, isDirty: boolean) => void;
  onRequestValidate: (fn: (step: number) => Promise<boolean>) => void;
  onRequestSave: (fn: () => Promise<void>) => void;
  onRequestDelete?: (fn: () => Promise<void>) => void;
  onIsSavingChange?: (isSaving: boolean) => void;
  onClose: () => void;
  onIsBlockedChange?: (isBlocked: boolean) => void;
  contraventionLabel?: ReactNode;
  showNoticeOfCancellation: boolean;
}

export const EnforcementActionForm: FC<EnforcementActionFormProps> = ({
  investigationGuid,
  contravention,
  party,
  primaryInvestigatorGuid,
  enforcementAction,
  existingAttachments,
  onDirtyChange,
  onRequestValidate,
  onRequestSave,
  onRequestDelete,
  onIsSavingChange,
  onClose,
  onIsBlockedChange,
  contraventionLabel,
  showNoticeOfCancellation,
}) => {
  const isEdit = !!enforcementAction;
  const attachmentsRef = useRef<EnforcementActionAttachmentSectionHandle>(null);
  const nocAttachmentsRef = useRef<EnforcementActionAttachmentSectionHandle>(null);
  const dispatch = useAppDispatch();

  const agency = useAppSelector(selectOfficerAgency);
  const officersInAgency = useAppSelector((state) => selectOfficersByAgency(state, agency));
  const enforcementActionSelector = useMemo(() => selectEnforcementActionsByAgency(agency), [agency]);
  const enforcementActionOptions = useAppSelector(enforcementActionSelector);
  const noEnforcementActionCodes = useAppSelector(selectNoEnforcementActionCodes);
  const ticketOutcomeOptions = useAppSelector(selectTicketOutcomes);
  const ticketTypeOptions = useAppSelector(selectTicketTypes);
  const sanctionTypeOptions = useAppSelector(selectSanctionTypes);
  const sanctionStatusOptions = useAppSelector(selectSanctionStatuses);
  const orderTypeOptions = useAppSelector(selectOrderTypes);
  const orderStatusOptions = useAppSelector(selectOrderStatuses);
  const courtProsecutionStatusOptions = useAppSelector(selectCourtProsecutionStatuses);
  const administrativePenaltyStatusOptions = useAppSelector(selectAdministrativePenaltyStatuses);

  const isRestrictedToCommentDecisions = !isPartyProfileComplete(party);

  const [attachmentsDirty, setAttachmentsDirty] = useState(false);
  const [attachmentsBlocked, setAttachmentsBlocked] = useState(false);
  const [nocAttachmentsDirty, setNocAttachmentsDirty] = useState(false);
  const [nocAttachmentsBlocked, setNocAttachmentsBlocked] = useState(false);
  // each attachment section's saved and staged file names, so the other section can reject the same file
  const [ticketAttachmentNames, setTicketAttachmentNames] = useState<AttachmentSectionNames>(EMPTY_SECTION_NAMES);
  const [nocAttachmentNames, setNocAttachmentNames] = useState<AttachmentSectionNames>(EMPTY_SECTION_NAMES);

  const noEnforcementActionReasonOptions = useMemo(
    () =>
      enforcementActionOptions
        .filter((opt) => noEnforcementActionCodes.has(opt.value ?? ""))
        .sort((a, b) => (a.label ?? "").localeCompare(b.label ?? "")),
    [enforcementActionOptions, noEnforcementActionCodes],
  );

  const enforcementActionSelectOptions = useMemo(() => {
    const enforcementActions = enforcementActionOptions
      .filter((opt) => !noEnforcementActionCodes.has(opt.value ?? ""))
      .map((opt) => {
        if (!isRestrictedToCommentDecisions) return opt;

        return {
          ...opt,
          isDisabled: true,
          labelElement: <span className="enforcement-action-decision-option-disabled">{opt.label}</span>,
        };
      });
    return [{ value: NO_ENFORCEMENT_ACTION, label: NO_ENFORCEMENT_ACTION_LABEL }, ...enforcementActions];
  }, [enforcementActionOptions, noEnforcementActionCodes, isRestrictedToCommentDecisions]);

  const enforcementActionSelectGroups = [
    { options: enforcementActionSelectOptions.slice(0, 1) },
    { options: enforcementActionSelectOptions.slice(1) },
  ];

  const officerOptions = [...(officersInAgency ?? [])].map((o) => toOfficerOption(o));

  const savedCode = enforcementAction?.enforcementActionCode?.enforcementActionCode ?? "";
  const isSavedNoEnforcementAction = noEnforcementActionCodes.has(savedCode);
  const [selectedCode, setSelectedCode] = useState(isSavedNoEnforcementAction ? NO_ENFORCEMENT_ACTION : savedCode);
  const [hasDecision, setHasDecision] = useState(!!selectedCode);

  const isNonEADecision = selectedCode === NO_ENFORCEMENT_ACTION;
  const isWarning = selectedCode === CODE_WARNING;
  const isViolationTicket = selectedCode === CODE_VIOLATION_TICKET;
  const showNocAttachments = isViolationTicket && showNoticeOfCancellation;
  const showAttachments = hasDecision && !isNonEADecision;
  const isAdministrativeSanction = selectedCode === CODE_ADMINISTRATIVE_SANCTION;
  const isOrder = selectedCode === CODE_ORDER;
  const isRestorativeJustice = selectedCode === CODE_RESTORATIVE_JUSTICE;
  const isCourtProsecution = selectedCode === CODE_COURT_PROSECUTION;
  const isAdministrativePenalty = selectedCode === CODE_ADMINISTRATIVE_PENALTY;
  const hasCommentField = isNonEADecision || COMMENT_DECISION_CODES.has(selectedCode);

  const saveMutation = useGraphQLMutation(CREATE_ENFORCEMENT_ACTION);
  const updateMutation = useGraphQLMutation(UPDATE_ENFORCEMENT_ACTION);
  const deleteMutation = useGraphQLMutation(REMOVE_ENFORCEMENT_ACTION);
  const updateTimestampMutation = useGraphQLMutation(UPDATE_INVESTIGATION_TIMESTAMP, {
    onError: () => ToggleError("Failed to update investigation timestamp"),
  });

  const dateValidator = z.preprocess(
    (val) => {
      if (val instanceof Date) return val;
      if (val) return new Date(val as string);
      return null;
    },
    z
      .date({ error: "Date is required" })
      .nullable()
      .refine((val) => val !== null, { message: "Date is required" }),
  );

  const optionalDateValidator = z.preprocess((val) => {
    if (!val) return null;
    if (val instanceof Date) return val;
    return new Date(val as string);
  }, z.date().nullable());

  const form = useForm({
    defaultValues: {
      dateIssued: parseUTCDateToLocal(enforcementAction?.dateIssued) ?? new Date(),
      servingOfficer: enforcementAction?.appUserIdentifier ?? primaryInvestigatorGuid ?? "",
      issuingOfficer: enforcementAction?.issuingOfficerIdentifier ?? primaryInvestigatorGuid ?? "",
      dateServed: parseUTCDateToLocal(enforcementAction?.dateServed) ?? new Date(),
      enforcementActionCode: isSavedNoEnforcementAction ? NO_ENFORCEMENT_ACTION : savedCode,
      noEnforcementActionReason: isSavedNoEnforcementAction ? savedCode : "",
      comment: enforcementAction?.comment ?? "",
      // Violation Ticket
      ticketTypeCode: enforcementAction?.ticket?.ticketTypeCode ?? "",
      fineAmount: enforcementAction?.ticket?.fineAmount?.toString() ?? "",
      paidAmount: enforcementAction?.ticket?.paidAmount?.toString() ?? "",
      paidDate: parseUTCDateToLocal(enforcementAction?.ticket?.paidDate),
      ticketNumber: enforcementAction?.ticket?.ticketNumber ?? "",
      contraventionNumber: enforcementAction?.ticket?.contraventionNumber?.toString() ?? "1",
      ticketOutcomeCode: enforcementAction?.ticket?.ticketOutcomeCode ?? "INPR",
      noticeOfCancellationNumber: enforcementAction?.ticket?.noticeOfCancellationNumber ?? "",
      // Warning
      warningNumber: enforcementAction?.warningNumber ?? "",
      // Administrative Sanction
      sanctionTypeCode: enforcementAction?.sanctionTypeCode ?? "",
      effectiveDate: parseUTCDateToLocal(enforcementAction?.effectiveDate),
      endDate: parseUTCDateToLocal(enforcementAction?.endDate),
      sanctionStatusCode: enforcementAction?.sanctionStatusCode ?? "ISUD",
      // Order
      orderTypeCode: enforcementAction?.orderTypeCode ?? "",
      orderStatusCode: enforcementAction?.orderStatusCode ?? "ISUD",
      // Shared: Order/Violation Ticket appeal hearing date
      appealHearingDate: parseUTCDateToLocal(
        enforcementAction?.ticket?.appealHearingDate ?? enforcementAction?.appealHearingDate,
      ),
      // Shared: Order/Restorative Justice/Court Prosecution/Administrative Penalty
      remediationRequired: boolToOption(enforcementAction?.remediationRequired),
      // Restorative Justice
      hearingDate: parseUTCDateToLocal(enforcementAction?.hearingDate),
      decisionDate: parseUTCDateToLocal(enforcementAction?.decisionDate),
      // Court Prosecution
      courtProsecutionStatusCode: enforcementAction?.courtProsecutionStatusCode ?? "INPR",
      // Shared: Court Prosecution/Administrative Penalty
      approvalInd: boolToOption(enforcementAction?.approvalInd),
      // Administrative Penalty
      administrativePenaltyStatusCode: enforcementAction?.administrativePenaltyStatusCode ?? "ISUD",
    },
    onSubmit: async () => {},
  });

  const ticketNumberValidator = z
    .string()
    .min(1, "Ticket number is required")
    .max(32, "Ticket number must be 32 characters or fewer")
    .refine(
      (val) =>
        form.getFieldValue("ticketTypeCode") !== CODE_PROVINCIAL_TICKET ||
        /^[A-Z]{2}\d{8}$/.test(val.trim().toUpperCase()),
      { message: TICKET_NUMBER_FORMAT_MESSAGE },
    );

  const { data: investigationData } = useGraphQLQuery<{ getInvestigation: Investigation }>(GET_INVESTIGATION, {
    queryKey: ["getInvestigation", investigationGuid],
    variables: { investigationGuid },
    enabled: !!investigationGuid,
  });

  const getNextContraventionNumber = (ticketNumber: string): string => {
    const usedNumbers = new Set(
      (investigationData?.getInvestigation?.contraventions ?? [])
        .flatMap((investigationContravention) => investigationContravention?.investigationParty ?? [])
        .flatMap((investigationParty) => investigationParty?.enforcementActions ?? [])
        .filter((action) => action?.ticket?.ticketNumber === ticketNumber.trim().toUpperCase())
        .map((action) => `${action?.ticket?.contraventionNumber}`),
    );
    return CONTRAVENTION_NUMBER_OPTIONS.find((option) => !usedNumbers.has(option.value))?.value ?? "1";
  };

  const validateForm = async (): Promise<boolean> => {
    const results = await form.validateAllFields("submit");
    const hasErrors = Object.values(results).some((fieldErrors) => fieldErrors && Object.keys(fieldErrors).length > 0);
    return !hasErrors;
  };

  const isFormDirty = useStore(form.baseStore, (state) =>
    Object.values(state.fieldMetaBase).some((field) => field?.isTouched),
  );
  // Attachment sections stay mounted while hidden, so only count them when they apply to the current decision
  const isDirty = isFormDirty || (showAttachments && attachmentsDirty) || (showNocAttachments && nocAttachmentsDirty);
  const isAttachmentsBlocked = (showAttachments && attachmentsBlocked) || (showNocAttachments && nocAttachmentsBlocked);

  useEffect(() => {
    onDirtyChange?.(0, isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    onIsBlockedChange?.(isAttachmentsBlocked);
  }, [isAttachmentsBlocked, onIsBlockedChange]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(0, false);
    };
  }, []);

  // Expose validate to modal
  useEffect(() => {
    onRequestValidate(async () => {
      return validateForm();
    });
  }, [onRequestValidate]);

  type FormValues = typeof form.state.values;

  // Ticket details only apply to violation ticket actions, and are shared by create and update
  const buildTicketFields = (value: FormValues) => {
    if (!isViolationTicket) return {};

    return {
      ticketOutcomeCode: value.ticketOutcomeCode,
      fineAmount: Number.parseFloat(value.fineAmount),
      paidAmount: Number.parseFloat(value.paidAmount),
      paidDate: value.paidDate ? new Date(value.paidDate).toISOString() : null,
      ticketNumber: value.ticketNumber.trim().toUpperCase(),
      contraventionNumber: Number.parseInt(value.contraventionNumber, 10),
      ticketTypeCode: value.ticketTypeCode || null,
      appealHearingDate: value.appealHearingDate ? new Date(value.appealHearingDate).toISOString() : null,
      ...(showNoticeOfCancellation && { noticeOfCancellationNumber: value.noticeOfCancellationNumber }),
    };
  };

  const buildDecisionDetailFields = (value: FormValues) => {
    switch (selectedCode) {
      case CODE_WARNING:
        return { warningNumber: value.warningNumber };
      case CODE_ADMINISTRATIVE_SANCTION:
        return {
          sanctionTypeCode: value.sanctionTypeCode,
          effectiveDate: value.effectiveDate ? new Date(value.effectiveDate).toISOString() : null,
          endDate: value.endDate ? new Date(value.endDate).toISOString() : null,
          sanctionStatusCode: value.sanctionStatusCode,
        };
      case CODE_ORDER:
        return {
          orderTypeCode: value.orderTypeCode || null,
          remediationRequired: optionToBool(value.remediationRequired),
          appealHearingDate: value.appealHearingDate ? new Date(value.appealHearingDate).toISOString() : null,
          orderStatusCode: value.orderStatusCode,
        };
      case CODE_RESTORATIVE_JUSTICE:
        return {
          hearingDate: value.hearingDate ? new Date(value.hearingDate).toISOString() : null,
          decisionDate: value.decisionDate ? new Date(value.decisionDate).toISOString() : null,
          remediationRequired: optionToBool(value.remediationRequired),
        };
      case CODE_COURT_PROSECUTION:
        return {
          approvalInd: optionToBool(value.approvalInd),
          remediationRequired: optionToBool(value.remediationRequired),
          courtProsecutionStatusCode: value.courtProsecutionStatusCode,
        };
      case CODE_ADMINISTRATIVE_PENALTY:
        return {
          approvalInd: optionToBool(value.approvalInd),
          remediationRequired: optionToBool(value.remediationRequired),
          administrativePenaltyStatusCode: value.administrativePenaltyStatusCode,
        };
      default:
        return {};
    }
  };

  const getDecisionCode = (value: FormValues) =>
    value.enforcementActionCode === NO_ENFORCEMENT_ACTION
      ? value.noEnforcementActionReason
      : value.enforcementActionCode;

  const buildCommentField = (value: FormValues) => ({
    comment: hasCommentField ? value.comment : null,
  });

  // Issuing officer/date served apply to every decision except "No enforcement action"
  const buildMutualFields = (value: FormValues) => ({
    issuingOfficerIdentifier: isNonEADecision ? null : value.issuingOfficer,
    dateServed:
      isNonEADecision || !value.dateServed ? null : formatDateObjectAsString(value.dateServed, { format: "date" }),
  });

  // Runs one post-save step, reporting a failure without skipping the steps that follow it
  const runPostSaveStep = async (step: () => Promise<void>) => {
    try {
      await step();
    } catch (sideEffectError) {
      console.error("Enforcement action saved, but a post-save update failed", sideEffectError);
      ToggleError("Enforcement action saved, but a post-save update failed");
    }
  };

  // Everything that follows a successful save
  const runPostSaveSideEffects = async (enforcementActionId: string, value: FormValues) => {
    const enforcementActionLabel =
      enforcementActionOptions.find((opt) => opt.value === value.enforcementActionCode)?.label ?? "";
    // ticket type changes dont clear the form fields so we need to explicitly check the type
    let enforcementActionTitle = "";
    if (isViolationTicket) {
      enforcementActionTitle = value.ticketNumber;
    } else if (isWarning) {
      enforcementActionTitle = value.warningNumber;
    }

    // The attachment sections stay mounted while hidden, so skip them when they don't apply to the decision being saved
    if (showAttachments) {
      await runPostSaveStep(async () => {
        await attachmentsRef.current?.persist(enforcementActionId, {
          fileType: "Document",
          title: enforcementActionTitle,
          description: enforcementActionLabel,
          date: value.dateIssued,
          takenBy: value.servingOfficer,
          location: "",
        });
      });
    }

    // Runs after the ticket attachments so its sequence numbers follow theirs
    if (showNocAttachments) {
      await runPostSaveStep(async () => {
        await nocAttachmentsRef.current?.persist(enforcementActionId, {
          fileType: "Document",
          title: value.noticeOfCancellationNumber,
          description: NOC_ATTACHMENT_DESCRIPTION,
          date: value.dateIssued,
          takenBy: value.servingOfficer,
          location: "",
        });
      });
    }

    await runPostSaveStep(async () => {
      await updateTimestampMutation.mutateAsync({ investigationGuid });
    });
  };

  const showSaveSuccessToast = () => {
    ToggleSuccess(isEdit ? "Decision updated successfully" : "Decision saved successfully");
  };

  const deleteDecisionAttachments = async (enforcementActionId: string) => {
    try {
      await deleteEnforcementActionAttachments(dispatch, investigationGuid, enforcementActionId);
    } catch (attachmentError) {
      console.error("Enforcement action deleted, but its attachments could not be removed", attachmentError);
      ToggleError("Enforcement action deleted, but its attachments could not be removed");
    }
  };

  // Expose save to modal
  useEffect(() => {
    onRequestSave(async () => {
      const formValid = await validateForm();
      if (!formValid) return;

      const value = form.state.values;
      onIsSavingChange?.(true);
      try {
        let enforcementActionId: string;
        if (isEdit) {
          const input: UpdateEnforcementActionInput = {
            enforcementActionIdentifier: enforcementAction!.enforcementActionIdentifier,
            enforcementActionCode: getDecisionCode(value),
            dateIssued: formatDateObjectAsString(value.dateIssued, { format: "date" }),
            appUserIdentifier: value.servingOfficer,
            ...buildMutualFields(value),
            ...buildTicketFields(value),
            ...buildDecisionDetailFields(value),
            ...buildCommentField(value),
          };
          await updateMutation.mutateAsync({ input });
          enforcementActionId = enforcementAction!.enforcementActionIdentifier;
        } else {
          const input: CreateEnforcementActionInput = {
            contraventionIdentifier: contravention?.contraventionIdentifier ?? "",
            partyIdentifier: party?.partyIdentifier,
            enforcementActionCode: getDecisionCode(value),
            dateIssued: formatDateObjectAsString(value.dateIssued, { format: "date" }),
            appUserIdentifier: value.servingOfficer,
            ...buildMutualFields(value),
            ...buildTicketFields(value),
            ...buildDecisionDetailFields(value),
            ...buildCommentField(value),
          };
          const created: any = await saveMutation.mutateAsync({ input });
          enforcementActionId = created.createEnforcementAction.enforcementActionIdentifier;
        }

        await runPostSaveSideEffects(enforcementActionId, value);

        showSaveSuccessToast();
        onDirtyChange?.(0, false);
        onClose();
      } catch (error) {
        const message = getGraphQLErrorMessage(error);
        if (isPartyDuplicatedIdentifier(error)) {
          ToggleError(PARTY_DUPLICATE_MESSAGE);
        } else if (message === TICKET_DUPLICATE_MESSAGE || message === TICKET_CONTRAVENTION_NUMBER_MESSAGE) {
          setFieldError(form, "contraventionNumber", message);
          ToggleError(message);
        } else if (message === TICKET_NUMBER_FORMAT_MESSAGE) {
          setFieldError(form, "ticketNumber", message);
          ToggleError(message);
        } else {
          ToggleError(isEdit ? "Failed to update decision" : "Failed to save decision");
        }
      } finally {
        onIsSavingChange?.(false);
      }
    });
  }, [
    onRequestSave,
    isEdit,
    selectedCode,
    enforcementAction,
    contravention,
    party,
    investigationGuid,
    showNoticeOfCancellation,
  ]);

  // Expose delete to modal
  useEffect(() => {
    if (!onRequestDelete || !isEdit) return;

    onRequestDelete(async () => {
      if (!enforcementAction?.enforcementActionIdentifier) return;
      onIsSavingChange?.(true);
      try {
        await deleteMutation.mutateAsync({
          enforcementActionId: enforcementAction.enforcementActionIdentifier,
        });
        await deleteDecisionAttachments(enforcementAction.enforcementActionIdentifier);
        await updateTimestampMutation.mutateAsync({ investigationGuid });
        ToggleSuccess("Decision deleted successfully");
        onDirtyChange?.(0, false);
        onClose();
      } catch {
        ToggleError("Failed to delete decision");
      } finally {
        onIsSavingChange?.(false);
      }
    });
  }, [onRequestDelete, isEdit, enforcementAction, investigationGuid]);

  const renderCommentField = () => (
    <div className="row mb-3">
      <div className="col-12">
        <FormField
          form={form}
          name="comment"
          label="Comment"
          render={(field) => (
            <ValidationTextArea
              id="enforcement-action-comment"
              className="comp-form-control comp-details-input"
              rows={4}
              value={field.state.value}
              onChange={(value: string) => field.handleChange(value)}
              placeholderText="Enter a comment"
              maxLength={4000}
              errMsg={field.state.meta.errors?.[0]?.message ?? ""}
            />
          )}
        />
      </div>
    </div>
  );

  const renderSelectField = (
    name: string,
    label: string,
    options: Option[],
    config: { id: string; required?: boolean; placeholder?: string; isClearable?: boolean },
  ) => {
    const { id, required = false, placeholder = "Select", isClearable = true } = config;
    return (
      <FormField
        form={form}
        name={name}
        label={label}
        required={required}
        validators={
          required
            ? {
                onChange: z.string().min(1, `${label} is required`),
                onSubmit: z.string().min(1, `${label} is required`),
              }
            : undefined
        }
        render={(field) => (
          <CompSelect
            id={id}
            classNamePrefix="comp-select"
            className="comp-details-input"
            options={options}
            value={options.find((opt) => opt.value === field.state.value)}
            onChange={(option) => field.handleChange(option?.value ?? "")}
            placeholder={placeholder}
            isClearable={isClearable}
            showInactive={false}
            enableValidation
            errorMessage={getFieldErrorMessage(field)}
          />
        )}
      />
    );
  };

  const renderYesNoField = (name: string, label: string, id: string) =>
    renderSelectField(name, label, YES_NO_OPTIONS, { id });

  const renderDateField = (
    name: string,
    label: string,
    id: string,
    maxDate: Date | undefined,
    config: { required?: boolean } = {},
  ) => {
    const { required = false } = config;
    const validator = required ? dateValidator : optionalDateValidator;
    return (
      <FormField
        form={form}
        name={name}
        label={label}
        required={required}
        validators={{ onChange: validator, onSubmit: validator }}
        render={(field) => (
          <ValidationDatePicker
            classNamePrefix="comp-details-edit-calendar-input"
            className="comp-details-input full-width"
            maxDate={maxDate}
            id={id}
            onChange={(date: Date, _time: string | null) => field.handleChange(date)}
            selectedDate={field.state.value}
            errMsg={field.state.meta.errors?.[0]?.message ?? ""}
            vertical={true}
          />
        )}
      />
    );
  };

  const renderTextField = (
    name: string,
    label: string,
    placeholder: string,
    config: { required?: boolean; maxLength?: number } = {},
  ) => {
    const { required = false, maxLength } = config;
    let validator = z.string();
    if (required) validator = validator.min(1, `${label} is required`);
    if (maxLength !== undefined)
      validator = validator.max(maxLength, `${label} must be ${maxLength} characters or fewer`);
    const validators = required || maxLength !== undefined ? { onChange: validator, onSubmit: validator } : undefined;
    return (
      <FormField
        form={form}
        name={name}
        label={label}
        required={required}
        validators={validators}
        render={(field) => (
          <CompInput
            id={`enforcement-action-${name}`}
            divid={`enforcement-action-${name}-value`}
            type="input"
            inputClass="comp-form-control"
            error={field.state.meta.errors?.[0]?.message ?? ""}
            onChange={(evt: any) => field.handleChange(evt.target.value)}
            value={field.state.value}
            placeholder={placeholder}
            maxLength={maxLength}
          />
        )}
      />
    );
  };

  return (
    <form onSubmit={(e) => e.preventDefault()}>
      {contravention && (
        <ContraventionSummary
          contravention={contravention}
          party={party}
          contraventionLabel={contraventionLabel}
          notice={
            isRestrictedToCommentDecisions ? (
              <Alert
                variant="warning"
                id="enforcement-action-restricted-decisions-notice"
                className="px-2 py-2"
              >
                <i className="bi bi-info-circle-fill pe-2" />
                {party
                  ? `This profile is incomplete. Add ${joinWithAnd(getPartyMissingFields(party))} before logging an enforcement action.`
                  : "The party is unknown. Enforcement actions are unavailable."}
              </Alert>
            ) : undefined
          }
        />
      )}
      <div className="row mb-3">
        <div className="col-6">
          <FormField
            form={form}
            name="enforcementActionCode"
            label="Decision"
            required
            validators={{
              onChange: z.string().min(1, "Decision is required"),
              onSubmit: z.string().min(1, "Decision is required"),
            }}
            render={(field) => (
              <CompSelect
                id="enforcement-action-code"
                classNamePrefix="comp-select"
                className="comp-details-input"
                options={enforcementActionSelectGroups}
                value={enforcementActionSelectOptions.find((opt) => opt.value === field.state.value)}
                onChange={(option) => {
                  const newCode = option?.value ?? "";
                  // The comment field is shared across decision types ("No enforcement action" plus
                  // Administrative Sanction/Restorative Justice/Administrative Penalty) - clear it
                  // when the decision type changes so a comment written for one decision can't be
                  // carried over and saved against a different one.
                  if (newCode !== selectedCode) {
                    form.setFieldValue("comment", "");
                  }
                  if (newCode !== NO_ENFORCEMENT_ACTION) {
                    form.setFieldValue("noEnforcementActionReason", "");
                  }
                  field.handleChange(newCode);
                  setSelectedCode(newCode);
                  setHasDecision(!!newCode);
                }}
                placeholder="Select"
                isClearable
                showInactive={false}
                enableValidation
                errorMessage={field.state.meta.errors?.[0]?.message ?? ""}
              />
            )}
          />
        </div>
        {isNonEADecision && (
          <div className="col-6">
            {renderSelectField("noEnforcementActionReason", "Reason", noEnforcementActionReasonOptions, {
              id: "enforcement-action-no-enforcement-action-reason",
              required: true,
              placeholder: "Select reason",
            })}
          </div>
        )}
        {isAdministrativeSanction && (
          <div className="col-6">
            {renderSelectField("sanctionTypeCode", "Sanction type", sanctionTypeOptions, {
              id: "enforcement-action-sanction-type",
              required: true,
              placeholder: "Select sanction type",
            })}
          </div>
        )}
        {isOrder && (
          <div className="col-6">
            {renderSelectField("orderTypeCode", "Order type", orderTypeOptions, {
              id: "enforcement-action-order-type",
              placeholder: "Select order type",
              required: true,
            })}
          </div>
        )}
        {isViolationTicket && (
          <div className="col-6">
            {renderSelectField("ticketTypeCode", "Ticket type", ticketTypeOptions, {
              id: "enforcement-action-ticket-type",
              required: true,
              placeholder: "Select ticket type",
            })}
          </div>
        )}
      </div>

      {isNonEADecision && renderCommentField()}

      {!isNonEADecision && hasDecision && (
        <>
          <div className="row mb-3">
            <div className="col-6">
              {renderDateField("dateIssued", "Date issued", "enforcement-action-date-issued", new Date(), {
                required: true,
              })}
            </div>
            <div className="col-6">
              {renderSelectField("issuingOfficer", "Issuing officer", officerOptions, {
                id: "enforcement-action-issuing-officer",
                required: true,
                placeholder: "Select officer",
              })}
            </div>
          </div>

          <div className="row mb-3">
            <div className="col-6">
              {renderDateField("dateServed", "Date served", "enforcement-action-date-served", new Date(), {
                required: true,
              })}
            </div>
            <div className="col-6">
              {renderSelectField("servingOfficer", "Serving officer", officerOptions, {
                id: "enforcement-action-serving-officer",
                required: true,
                placeholder: "Select officer",
              })}
            </div>
          </div>

          {isWarning && (
            <div className="row mb-3">
              <div className="col-6">
                {renderTextField("warningNumber", "Warning number", "Enter warning number", {
                  required: true,
                  maxLength: 32,
                })}
              </div>
            </div>
          )}

          {isViolationTicket && (
            <>
              <div className="row mb-3">
                <div className="col-6">
                  <FormField
                    form={form}
                    name="ticketNumber"
                    label="Ticket number"
                    required
                    validators={{
                      onChange: ticketNumberValidator,
                      onSubmit: ticketNumberValidator,
                    }}
                    render={(field) => (
                      <CompInput
                        id="enforcement-action-ticketNumber"
                        divid="enforcement-action-ticketNumber-value"
                        type="input"
                        inputClass="comp-form-control"
                        error={getFieldErrorMessage(field)}
                        onChange={(evt: any) => {
                          field.handleChange(evt.target.value);
                          if (!isEdit) {
                            form.setFieldValue("contraventionNumber", getNextContraventionNumber(evt.target.value));
                          }
                        }}
                        value={field.state.value}
                        placeholder="Enter ticket number"
                        maxLength={32}
                      />
                    )}
                  />
                </div>
                <div className="col-6">
                  {renderSelectField("contraventionNumber", "Number of contravention", CONTRAVENTION_NUMBER_OPTIONS, {
                    id: "enforcement-action-ticket-contravention-number",
                    required: true,
                    placeholder: "Select number of contravention",
                    isClearable: false,
                  })}
                </div>
              </div>
              <div className="row mb-3">
                <div className="col-6">
                  <FormField
                    form={form}
                    name="fineAmount"
                    label="Fine amount"
                    required
                    validators={{
                      onChange: fineAmountValidator,
                      onSubmit: fineAmountValidator,
                    }}
                    render={(field) => (
                      <CompInput
                        id="enforcement-action-ticket-fine-amount"
                        divid="enforcement-action-ticket-fine-amount-value"
                        type="input"
                        inputClass="comp-form-control"
                        error={field.state.meta.errors?.[0]?.message ?? ""}
                        onChange={(evt: any) => {
                          const value = evt.target.value;
                          if (/^\d*\.?\d{0,2}$/.test(value)) {
                            field.handleChange(value);
                          }
                        }}
                        value={field.state.value}
                        placeholder="Enter fine amount"
                      />
                    )}
                  />
                </div>
                <div className="col-6">
                  <FormField
                    form={form}
                    name="paidAmount"
                    label="Paid amount"
                    validators={{
                      onChange: paidAmountValidator,
                      onSubmit: paidAmountValidator,
                    }}
                    render={(field) => (
                      <CompInput
                        id="enforcement-action-ticket-paid-amount"
                        divid="enforcement-action-ticket-paid-amount-value"
                        type="input"
                        inputClass="comp-form-control"
                        error={field.state.meta.errors?.[0]?.message ?? ""}
                        onChange={(evt: any) => {
                          const value = evt.target.value;
                          if (/^\d*\.?\d{0,2}$/.test(value)) {
                            field.handleChange(value);
                          }
                        }}
                        value={field.state.value}
                        placeholder="Enter paid amount"
                      />
                    )}
                  />
                </div>
              </div>
              <div className="row mb-3">
                <div className="col-6">
                  {renderDateField("paidDate", "Paid date", "enforcement-action-ticket-paid-date", undefined)}
                </div>
                <div className="col-6">
                  {renderSelectField("ticketOutcomeCode", "Status", ticketOutcomeOptions, {
                    id: "enforcement-action-ticket-outcome",
                    required: true,
                    placeholder: "Select status",
                    isClearable: false,
                  })}
                </div>
              </div>
              <div className="row mb-3">
                <div className="col-6">
                  {renderDateField(
                    "appealHearingDate",
                    "Appeal hearing date",
                    "enforcement-action-ticket-appeal-hearing-date",
                    undefined,
                  )}
                </div>
                {showNoticeOfCancellation && (
                  <div className="col-6">
                    {renderTextField(
                      "noticeOfCancellationNumber",
                      "Notice of cancellation number",
                      "Enter notice of cancellation number",
                      { maxLength: 32 },
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {isAdministrativeSanction && (
            <>
              <div className="row mb-3">
                <div className="col-6">
                  {renderDateField("effectiveDate", "Effective date", "enforcement-action-effective-date", undefined, {
                    required: true,
                  })}
                </div>
                <div className="col-6">
                  {renderDateField("endDate", "End date", "enforcement-action-end-date", undefined, {
                    required: false,
                  })}
                </div>
              </div>
              <div className="row mb-3">
                <div className="col-6">
                  {renderSelectField("sanctionStatusCode", "Status", sanctionStatusOptions, {
                    id: "enforcement-action-sanction-status",
                    required: true,
                    placeholder: "Select status",
                  })}
                </div>
              </div>
            </>
          )}

          {isOrder && (
            <>
              <div className="row mb-3">
                <div className="col-6">
                  {renderYesNoField(
                    "remediationRequired",
                    "Remediation required",
                    "enforcement-action-order-remediation-required",
                  )}
                </div>
                <div className="col-6">
                  {renderDateField(
                    "appealHearingDate",
                    "Appeal hearing date",
                    "enforcement-action-order-appeal-hearing-date",
                    undefined,
                  )}
                </div>
              </div>
              <div className="row mb-3">
                <div className="col-6">
                  {renderSelectField("orderStatusCode", "Status", orderStatusOptions, {
                    id: "enforcement-action-order-status",
                    required: true,
                    placeholder: "Select status",
                  })}
                </div>
              </div>
            </>
          )}

          {isRestorativeJustice && (
            <>
              <div className="row mb-3">
                <div className="col-6">
                  {renderDateField("hearingDate", "Hearing date", "enforcement-action-rj-hearing-date", undefined)}
                </div>
                <div className="col-6">
                  {renderDateField("decisionDate", "Decision date", "enforcement-action-rj-decision-date", undefined)}
                </div>
              </div>
              <div className="row mb-3">
                <div className="col-6">
                  {renderYesNoField(
                    "remediationRequired",
                    "Remediation required",
                    "enforcement-action-rj-remediation-required",
                  )}
                </div>
              </div>
            </>
          )}

          {isCourtProsecution && (
            <>
              <div className="row mb-3">
                <div className="col-6">
                  {renderYesNoField("approvalInd", "Approval", "enforcement-action-cp-approval")}
                </div>
                <div className="col-6">
                  {renderYesNoField(
                    "remediationRequired",
                    "Remediation required",
                    "enforcement-action-cp-remediation-required",
                  )}
                </div>
              </div>
              <div className="row mb-3">
                <div className="col-6">
                  {renderSelectField("courtProsecutionStatusCode", "Status", courtProsecutionStatusOptions, {
                    id: "enforcement-action-cp-status",
                    required: true,
                    placeholder: "Select status",
                  })}
                </div>
              </div>
            </>
          )}

          {isAdministrativePenalty && (
            <>
              <div className="row mb-3">
                <div className="col-6">
                  {renderYesNoField("approvalInd", "Approval", "enforcement-action-ap-approval")}
                </div>
                <div className="col-6">
                  {renderYesNoField(
                    "remediationRequired",
                    "Remediation required",
                    "enforcement-action-ap-remediation-required",
                  )}
                </div>
              </div>
              <div className="row mb-3">
                <div className="col-6">
                  {renderSelectField("administrativePenaltyStatusCode", "Status", administrativePenaltyStatusOptions, {
                    id: "enforcement-action-ap-status",
                    required: true,
                    placeholder: "Select status",
                  })}
                </div>
              </div>
            </>
          )}

          {COMMENT_DECISION_CODES.has(selectedCode) && renderCommentField()}
        </>
      )}

      {/* Attachment sections stay mounted while hidden so staged files survive a decision type change */}
      <div className={showAttachments ? "" : "d-none"}>
        <EnforcementActionAttachmentSection
          ref={attachmentsRef}
          investigationGuid={investigationGuid}
          existingAttachments={existingAttachments}
          onDirtyChange={setAttachmentsDirty}
          onBlockedChange={setAttachmentsBlocked}
          {...(isViolationTicket
            ? {
                label: "Add Violation Ticket Attachments",
                // Gated on the decision type rather than NOC visibility, so NOC files are still excluded and
                // protected while the NOC section is hidden (e.g. legislation still loading or failed to load)
                belongsToSection: isTicketAttachment,
                namesInOtherSection: nocAttachmentNames,
                otherSectionLabel: "Notice of Cancellation Attachments",
                onNamesChange: setTicketAttachmentNames,
              }
            : {})}
          yieldToStagedFiles={false}
        />
      </div>

      {showNocAttachments && (
        <>
          <hr className="comp-details-section-divider mt-4 mb-3" />
          <div className="row mb-3">
            <div className="col-6">
              {renderTextField(
                "noticeOfCancellationNumber",
                "Notice of cancellation number",
                "Enter notice of cancellation number",
                { maxLength: 32 },
              )}
            </div>
          </div>
        </>
      )}

      <div className={showNocAttachments ? "" : "d-none"}>
        <EnforcementActionAttachmentSection
          ref={nocAttachmentsRef}
          investigationGuid={investigationGuid}
          existingAttachments={existingAttachments}
          onDirtyChange={setNocAttachmentsDirty}
          onBlockedChange={setNocAttachmentsBlocked}
          label="Add Notice of Cancellation Attachments"
          belongsToSection={isNoticeOfCancellationAttachment}
          namesInOtherSection={ticketAttachmentNames}
          otherSectionLabel="Violation Ticket Attachments"
          onNamesChange={setNocAttachmentNames}
          // the ticket section gives way to staged NOC files, so this one only gives way to saved ticket files
          yieldToStagedFiles={false}
        />
      </div>
    </form>
  );
};
