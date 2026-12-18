import { getDecisionLabel } from "./enforcement-action-constants";
import { FC, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Contravention, EnforcementAction, InvestigationParty } from "@/generated/graphql";
import { useAppSelector } from "@/app/hooks/hooks";
import { selectCodeTable } from "@store/reducers/code-table";
import { CODE_TABLE_TYPES } from "@/app/constants/code-table-types";
import { selectOfficers } from "@/app/store/reducers/officer";
import { EnforcementActionViewEditContentReadOnly } from "./enforcement-action-view-edit-content-read-only";
import { EnforcementActionForm, NOTICE_OF_CANCELLATION_ACT_CITATIONS } from "./enforcement-action-form";
import { fetchAttachmentsWithMetadata } from "@/app/common/attachment-utils";
import { useLegislation } from "@/app/graphql/hooks/useLegislationSearchQuery";
import { CONTRAVENTION_MAX_LINES, LegislationDisplay } from "@/app/common/legislation-display";
import { ExpandableContent } from "@/app/common/expandable-content";
import { useComsAccess } from "@/app/hooks/use-coms-access";
import AttachmentEnum from "@/app/constants/attachment-enum";

interface EnforcementActionViewEditContentProps {
  currentStep: number;
  investigationGuid: string;
  contravention: Contravention;
  party?: InvestigationParty;
  primaryInvestigatorGuid?: string;
  enforcementAction?: EnforcementAction;
  isReadOnly?: boolean;
  handleChildDirtyChange: (index: number, isDirty: boolean) => void;
  onRequestValidate: (fn: (step: number) => Promise<boolean>) => void;
  onRequestSave: (fn: () => Promise<void>) => void;
  onRequestDelete: (fn: () => Promise<void>) => void;
  onClose: () => void;
  onIsSavingChange: (isSaving: boolean) => void;
  onIsBlockedChange?: (isBlocked: boolean) => void;
}

export const EnforcementActionViewEditContent: FC<EnforcementActionViewEditContentProps> = ({
  investigationGuid,
  currentStep,
  contravention,
  party,
  primaryInvestigatorGuid,
  enforcementAction,
  isReadOnly,
  handleChildDirtyChange,
  onRequestValidate,
  onRequestSave,
  onRequestDelete,
  onClose,
  onIsSavingChange,
  onIsBlockedChange,
}) => {
  const eaId = enforcementAction?.enforcementActionIdentifier;

  const comsAccess = useComsAccess(AttachmentEnum.ENFORCEMENT_ACTION_ATTACHMENT);

  const attachmentsQuery = useQuery({
    queryKey: ["enforcement-action-attachments", investigationGuid, eaId],
    queryFn: () => fetchAttachmentsWithMetadata(investigationGuid, undefined, eaId, true),
    enabled: !!eaId && comsAccess.isSuccess,
  });

  const existingAttachments = attachmentsQuery.data ?? [];

  const enforcementActionCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.ENFORCEMENT_ACTION_TYPE));
  const ticketOutcomeCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.TICKET_OUTCOME_TYPE));
  const ticketTypeCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.TICKET_TYPE));
  const sanctionTypeCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.SANCTION_TYPE));
  const sanctionStatusCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.SANCTION_STATUS_TYPE));
  const orderTypeCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.ORDER_TYPE));
  const orderStatusCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.ORDER_STATUS_TYPE));
  const courtProsecutionStatusCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.COURT_PROSECUTION_STATUS_TYPE));
  const administrativePenaltyStatusCodes = useAppSelector(
    selectCodeTable(CODE_TABLE_TYPES.ADMINISTRATIVE_PENALTY_STATUS_TYPE),
  );
  const officers = useAppSelector(selectOfficers);

  const legislationQuery = useLegislation(contravention.legislationIdentifierRef, true);
  const legislation = legislationQuery?.data?.legislation;

  const showNoticeOfCancellation = useMemo(() => {
    if (!legislation) return false;
    const nodes = [legislation, ...(legislation.ancestors ?? [])];
    return nodes.some(
      (node) =>
        node?.legislationTypeCode === "ACT" && NOTICE_OF_CANCELLATION_ACT_CITATIONS.has((node.citation ?? "").trim()),
    );
  }, [legislation]);

  const contraventionLabel = (
    <ExpandableContent maxLines={CONTRAVENTION_MAX_LINES}>
      <LegislationDisplay legislation={legislation} />
    </ExpandableContent>
  );

  const enforcementActionLabel = getDecisionLabel(
    enforcementActionCodes.find(
      (c) => c.enforcementActionCode === enforcementAction?.enforcementActionCode?.enforcementActionCode,
    ),
  );

  const ticketOutcomeLabel =
    ticketOutcomeCodes.find((c) => c.ticketOutcomeCode === enforcementAction?.ticket?.ticketOutcomeCode)
      ?.shortDescription ?? "";

  const servingOfficer = officers?.find((o) => o.app_user_guid === enforcementAction?.appUserIdentifier);
  const servingOfficerLabel = servingOfficer ? `${servingOfficer.last_name}, ${servingOfficer.first_name}` : "";

  const issuingOfficer = officers?.find((o) => o.app_user_guid === enforcementAction?.issuingOfficerIdentifier);
  const issuingOfficerLabel = issuingOfficer ? `${issuingOfficer.last_name}, ${issuingOfficer.first_name}` : "";

  const decisionDetailLabels = {
    ticketType:
      ticketTypeCodes.find((c) => c.ticketTypeCode === enforcementAction?.ticket?.ticketTypeCode)?.shortDescription ??
      "",
    sanctionType:
      sanctionTypeCodes.find((c) => c.sanctionTypeCode === enforcementAction?.sanctionTypeCode)?.shortDescription ?? "",
    sanctionStatus:
      sanctionStatusCodes.find((c) => c.sanctionStatusCode === enforcementAction?.sanctionStatusCode)
        ?.shortDescription ?? "",
    orderType: orderTypeCodes.find((c) => c.orderTypeCode === enforcementAction?.orderTypeCode)?.shortDescription ?? "",
    orderStatus:
      orderStatusCodes.find((c) => c.orderStatusCode === enforcementAction?.orderStatusCode)?.shortDescription ?? "",
    courtProsecutionStatus:
      courtProsecutionStatusCodes.find(
        (c) => c.courtProsecutionStatusCode === enforcementAction?.courtProsecutionStatusCode,
      )?.shortDescription ?? "",
    administrativePenaltyStatus:
      administrativePenaltyStatusCodes.find(
        (c) => c.administrativePenaltyStatusCode === enforcementAction?.administrativePenaltyStatusCode,
      )?.shortDescription ?? "",
  };

  return (
    <>
      <div className={currentStep === 0 && enforcementAction ? "" : "d-none"}>
        {enforcementAction && (
          <EnforcementActionViewEditContentReadOnly
            enforcementAction={enforcementAction}
            party={party}
            contraventionLabel={contraventionLabel}
            servingOfficerLabel={servingOfficerLabel}
            issuingOfficerLabel={issuingOfficerLabel}
            enforcementActionLabel={enforcementActionLabel}
            ticketOutcomeLabel={ticketOutcomeLabel}
            decisionDetailLabels={decisionDetailLabels}
            attachments={existingAttachments}
            isLoadingAttachments={attachmentsQuery.isLoading}
            hasComsAccess={!comsAccess.isError}
            contravention={contravention}
            showNoticeOfCancellation={showNoticeOfCancellation}
          />
        )}
      </div>
      {!isReadOnly && (
        <div className={currentStep === 1 || !enforcementAction ? "" : "d-none"}>
          <EnforcementActionForm
            investigationGuid={investigationGuid}
            party={party}
            primaryInvestigatorGuid={primaryInvestigatorGuid}
            contravention={contravention}
            enforcementAction={enforcementAction}
            existingAttachments={existingAttachments}
            onDirtyChange={handleChildDirtyChange}
            onRequestValidate={onRequestValidate}
            onRequestSave={onRequestSave}
            onRequestDelete={onRequestDelete}
            onIsSavingChange={onIsSavingChange}
            onClose={onClose}
            onIsBlockedChange={onIsBlockedChange}
            contraventionLabel={contraventionLabel}
            showNoticeOfCancellation={showNoticeOfCancellation}
          />
        </div>
      )}
    </>
  );
};
