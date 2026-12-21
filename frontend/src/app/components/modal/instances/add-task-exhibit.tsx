import { useAppSelector } from "@/app/hooks/hooks";
import { selectModalData } from "@/app/store/reducers/app";
import { FC, useEffect, useMemo, useState } from "react";
import { Alert, Col, Modal, Row } from "react-bootstrap";
import { useForm, useStore } from "@tanstack/react-form";
import { z } from "zod";
import { CompInput } from "@components/common/comp-input";
import { CompSelect } from "@components/common/comp-select";
import { FormField } from "@components/common/form-field";
import { ToggleError, ToggleSuccess } from "@/app/common/toast";
import { ValidationDatePicker } from "@/app/common/validation-date-picker";
import { selectOfficers, selectOfficerListByAgencyCode, toOfficerOption } from "@/app/store/reducers/officer";
import { useFormDirtyState } from "@/app/hooks/use-unsaved-changes-warning";
import { CreateUpdateExhibitInput, Exhibit, Investigation, InvestigationParty } from "@/generated/graphql";
import { getUserAgency } from "@/app/service/user-service";
import { useGraphQLQuery } from "@/app/graphql/hooks";
import { useGraphQLMutation } from "@/app/graphql/hooks/useGraphQLMutation";
import { GET_INVESTIGATION } from "@/app/components/containers/investigations/details/investigation-details";
import { selectCodeTable } from "@/app/store/reducers/code-table";
import { CODE_TABLE_TYPES } from "@/app/constants/code-table-types";
import { buildPartyOptionsByRole } from "@/app/common/party-options";
import { getSeizedFrom } from "@/app/common/exhibit-party";
import { formatPhoneNumber } from "react-phone-number-input";
import {
  CREATE_EXHIBIT,
  DELETE_EXHIBIT,
  UPDATE_EXHIBIT,
} from "@/app/components/containers/investigations/details/investigation-task/detail/exhibit/task-exhibits";
import { PROPERTY_TYPE_OPTIONS, PropertyTypeEnum } from "@/app/types/app/investigation/exhibits";
import { formatDateObjectAsString, parseUTCDateToLocal } from "@/app/common/date-utils";
import { ModalFooter } from "@/app/components/modal/modal-footer";

type ExhibitValidatorApi = { form: { getFieldValue: (field: string) => unknown } };

// The party is only required when the property type is Seized.
const requiredWhenSeized =
  (message: string) =>
  ({ value, fieldApi }: { value: string; fieldApi: ExhibitValidatorApi }) =>
    fieldApi.form.getFieldValue("propertyType") === PropertyTypeEnum.SEIZED && !value?.trim() ? message : undefined;

type AddEditTaskExhibitModalProps = {
  close: () => void;
  submit: () => void;
};

export const AddEditTaskExhibitModal: FC<AddEditTaskExhibitModalProps> = ({ close, submit }) => {
  const modalData = useAppSelector(selectModalData);
  const userAgency = getUserAgency();
  const allOfficers = useAppSelector(selectOfficers);

  const officerSelector = useMemo(() => selectOfficerListByAgencyCode(userAgency), [userAgency]);
  const assignableOfficers = useAppSelector(officerSelector);

  const {
    title,
    investigationIdentifier,
    taskIdentifier,
    taskAssignedUserGuid,
    exhibit,
    onDirtyChange,
  }: {
    title: string;
    investigationIdentifier: string;
    taskIdentifier: string;
    taskAssignedUserGuid: string;
    exhibit?: Exhibit;
    onDirtyChange?: any;
  } = modalData;

  // Shares its cache with the investigation pages
  const { data: investigationData } = useGraphQLQuery<{ getInvestigation: Investigation }>(GET_INVESTIGATION, {
    queryKey: ["getInvestigation", investigationIdentifier],
    variables: { investigationGuid: investigationIdentifier },
    enabled: !!investigationIdentifier,
  });
  const partyRoles = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.PARTY_ASSOCIATION_ROLE));
  const partyOptions = useMemo(
    () =>
      buildPartyOptionsByRole(
        (investigationData?.getInvestigation?.parties ?? []).filter(Boolean) as InvestigationParty[],
        partyRoles,
      ),
    [investigationData, partyRoles],
  );
  const hasNoParties = !!investigationData && partyOptions.length === 0;

  // Details typed in before exhibits were linked to parties, shown so the matching party can be selected
  const previousSeizedFrom = exhibit && !exhibit.seizedFromParty ? getSeizedFrom(exhibit) : undefined;
  const unlinkedSeizedFrom =
    previousSeizedFrom &&
    [previousSeizedFrom.name, previousSeizedFrom.address, formatPhoneNumber(previousSeizedFrom.phoneNumber)]
      .filter(Boolean)
      .join("; ");

  // Existing officer on the exhibit being edited (if any)
  const existingOfficer = exhibit?.collectedAppUserGuidRef
    ? allOfficers?.find((item: { app_user_guid: string }) => item.app_user_guid === exhibit.collectedAppUserGuidRef)
    : undefined;

  // For new exhibits default to the task's assigned officer (primary investigator on the investigation)
  const defaultAssignedOfficer = taskAssignedUserGuid
    ? allOfficers?.find((item: { app_user_guid: string }) => item.app_user_guid === taskAssignedUserGuid)
    : undefined;

  const initialOfficer = existingOfficer ?? defaultAssignedOfficer;
  const collectedByInitialValue = initialOfficer?.app_user_guid ?? "";

  // Track intake time in component state
  const initialIntakeDateTime = parseUTCDateToLocal(exhibit?.intakeDate, exhibit?.intakeTime);

  const [selectedIntakeTime, setSelectedIntakeTime] = useState<string | null>(() =>
    initialIntakeDateTime && exhibit?.intakeTime
      ? formatDateObjectAsString(initialIntakeDateTime, { format: "time" })
      : null,
  );

  // Include the initial officer in the dropdown list even if they're inactive or in a different agency
  const assignableOfficersExtended =
    initialOfficer && !assignableOfficers.some((opt) => opt.value === initialOfficer.app_user_guid)
      ? [...assignableOfficers, toOfficerOption(initialOfficer)]
      : assignableOfficers;

  const assignableOfficersSorted = [...assignableOfficersExtended].sort((a, b) =>
    String(a.label ?? "").localeCompare(String(b.label ?? ""), undefined, { sensitivity: "base" }),
  );

  // State
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Mutations
  const createMutation = useGraphQLMutation(CREATE_EXHIBIT, {
    onSuccess: () => {
      ToggleSuccess("Exhibit saved successfully");
      submit();
    },
    onError: () => {
      ToggleError("Failed to create exhibit");
    },
  });

  const updateMutation = useGraphQLMutation(UPDATE_EXHIBIT, {
    onSuccess: () => {
      ToggleSuccess("Exhibit saved successfully");
      submit();
    },
    onError: () => {
      ToggleError("Failed to update exhibit");
    },
  });

  const deleteMutation = useGraphQLMutation(DELETE_EXHIBIT, {
    onSuccess: () => {
      ToggleSuccess("Exhibit deleted successfully");
      submit();
    },
    onError: () => {
      ToggleError("Failed to delete exhibit");
    },
  });

  // Form Definition
  const form = useForm({
    defaultValues: {
      propertyType: exhibit?.propertyType ?? "",
      seizedFromPartyGuid: exhibit?.seizedFromParty?.partyIdentifier ?? "",
      description: exhibit?.description ?? "",
      quantity: exhibit?.quantity ?? 1,
      dateCollected: initialIntakeDateTime ?? null,
      collectedAppUserGuidRef: collectedByInitialValue,
      locationOfIntake: exhibit?.locationOfIntake ?? "",
      propertyTagNumber: exhibit?.propertyTagNumber ?? "",
    },
    onSubmitInvalid: () => {
      ToggleError("Errors in form");
    },
    onSubmit: async ({ value }) => {
      if (showDeleteConfirm) {
        await handleDelete();
      } else if (exhibit) {
        await handleUpdate(value);
      } else {
        await handleCreate(value);
      }
    },
  });

  type FormValues = typeof form.state.values;

  // Dirty tracking
  const { markDirty } = useFormDirtyState(onDirtyChange);
  const isFormDirty = useStore(form.baseStore, (state) =>
    Object.values(state.fieldMetaBase).some((field) => field?.isTouched),
  );

  useEffect(() => {
    if (isFormDirty) markDirty();
  }, [isFormDirty, markDirty]);

  const buildIntakeFields = (
    dateCollected: Date | null,
    time: string | null,
  ): { intakeDate: string | null; intakeTime: string | null } => {
    if (!dateCollected) {
      return { intakeDate: null, intakeTime: null };
    }
    if (time) {
      const combined = new Date(dateCollected);
      const [hh, mm] = time.split(":").map(Number);
      combined.setHours(hh, mm, 0, 0);
      const iso = combined.toISOString();
      return { intakeDate: iso, intakeTime: iso };
    }
    return { intakeDate: formatDateObjectAsString(dateCollected, { format: "date" }), intakeTime: null };
  };

  // Handlers
  const handleCreate = async (value: FormValues) => {
    const isSeized = value.propertyType === PropertyTypeEnum.SEIZED;
    const { intakeDate, intakeTime } = buildIntakeFields(value.dateCollected, selectedIntakeTime);
    const input: CreateUpdateExhibitInput = {
      taskGuid: taskIdentifier,
      investigationGuid: investigationIdentifier,
      propertyType: value.propertyType,
      description: value.description,
      quantity: value.quantity ?? null,
      seizedFromPartyGuid: isSeized ? value.seizedFromPartyGuid : null,
      intakeDate: intakeDate,
      intakeTime: intakeTime,
      collectedAppUserGuidRef: value.collectedAppUserGuidRef,
      locationOfIntake: value.locationOfIntake?.trim() ? value.locationOfIntake : null,
      propertyTagNumber: value.propertyTagNumber,
      appUserIdentifier: "",
    };
    await createMutation.mutateAsync({ input });
    submit();
  };

  const handleUpdate = async (value: FormValues) => {
    const isSeized = value.propertyType === PropertyTypeEnum.SEIZED;
    const { intakeDate, intakeTime } = buildIntakeFields(value.dateCollected, selectedIntakeTime);
    const input: CreateUpdateExhibitInput = {
      exhibitGuid: exhibit!.exhibitGuid,
      taskGuid: taskIdentifier,
      investigationGuid: investigationIdentifier,
      propertyType: value.propertyType,
      description: value.description,
      quantity: value.quantity ?? null,
      seizedFromPartyGuid: isSeized ? value.seizedFromPartyGuid : null,
      intakeDate: intakeDate,
      intakeTime: intakeTime,
      collectedAppUserGuidRef: value.collectedAppUserGuidRef,
      locationOfIntake: value.locationOfIntake?.trim() ? value.locationOfIntake : null,
      propertyTagNumber: value.propertyTagNumber,
    };
    await updateMutation.mutateAsync({ input });
    submit();
  };

  const handleDelete = async () => {
    await deleteMutation.mutateAsync({ exhibitGuid: exhibit!.exhibitGuid });
    submit();
  };

  const handleSubmit = async () => {
    await form.handleSubmit();
  };

  const handleClose = () => {
    if (showDeleteConfirm) {
      setShowDeleteConfirm(false);
      return;
    }
    close();
  };

  const handleIntakeDateTimeChange = (date: Date | null, time: string | null) => {
    setSelectedIntakeTime(time);
    if (date) {
      const intakeDate = new Date(date);
      if (time) {
        const [hh, mm] = time.split(":").map(Number);
        intakeDate.setHours(hh, mm, 0, 0);
      }
      form.setFieldValue("dateCollected", intakeDate);
    } else {
      form.setFieldValue("dateCollected", null);
    }
    form.setFieldMeta("dateCollected", (meta: any) => ({ ...meta, isDirty: false, isTouched: false }));
  };

  return (
    <>
      {title && (
        <Modal.Header closeButton={true}>
          <Modal.Title as="h3">{title}</Modal.Title>
        </Modal.Header>
      )}

      <Modal.Body>
        <form onSubmit={form.handleSubmit}>
          <fieldset>
            {/* Property type */}
            <FormField
              form={form}
              name="propertyType"
              label="Property type"
              required
              validators={{ onChange: z.string().min(1, "Property type is required") }}
              render={(field) => (
                <CompSelect
                  id="exhibit-property-type-select"
                  classNamePrefix="comp-select"
                  className="comp-details-input"
                  options={PROPERTY_TYPE_OPTIONS}
                  value={PROPERTY_TYPE_OPTIONS.find((opt) => opt.value === field.state.value)}
                  onChange={(option) => field.handleChange(option?.value || "")}
                  placeholder="Select property type"
                  isClearable={false}
                  showInactive={false}
                  enableValidation={true}
                  errorMessage={field.state.meta.errors?.[0]?.message || ""}
                />
              )}
            />
            {/* Seized from — only shown and required when property type is Seized */}
            <form.Subscribe selector={(state) => state.values.propertyType}>
              {(propertyType) =>
                propertyType === PropertyTypeEnum.SEIZED ? (
                  <FormField
                    form={form}
                    name="seizedFromPartyGuid"
                    label="Seized from"
                    required
                    validators={{ onChange: requiredWhenSeized("Party is required") }}
                    render={(field) => (
                      <>
                        <CompSelect
                          id="exhibit-seized-from-party-select"
                          classNamePrefix="comp-select"
                          className="comp-details-input"
                          options={partyOptions}
                          value={
                            partyOptions
                              .flatMap((group) => group.options)
                              .find((opt) => opt.value === field.state.value) ?? null
                          }
                          onChange={(option) => field.handleChange(option?.value || "")}
                          placeholder="Select party"
                          isClearable={true}
                          showInactive={false}
                          enableValidation={true}
                          errorMessage={field.state.meta.errors.map((error: any) => error.message || error).join(", ")}
                        />
                        {hasNoParties && (
                          <div
                            id="exhibit-no-parties-message"
                            className="text-muted small mt-1"
                          >
                            There are no parties on this investigation. Add the party to the investigation before
                            recording a seized exhibit.
                          </div>
                        )}
                        {unlinkedSeizedFrom && (
                          <div
                            id="exhibit-previous-seized-from"
                            className="text-muted small mt-1"
                          >
                            Previously recorded as: {unlinkedSeizedFrom}
                          </div>
                        )}
                      </>
                    )}
                  />
                ) : null
              }
            </form.Subscribe>
            {/* Description */}
            <FormField
              form={form}
              name="description"
              label="Item description"
              required
              validators={{ onChange: z.string().min(1, "Item description is required") }}
              render={(field) => (
                <CompInput
                  id="exhibit-description"
                  divid="exhibit-description-value"
                  type="input"
                  inputClass="comp-form-control"
                  error={field.state.meta.errors.map((error: any) => error.message || error).join(", ")}
                  onChange={(evt: any) => field.handleChange(evt.target.value)}
                  value={field.state.value}
                  placeholder="Enter description"
                />
              )}
            />

            {/* Quantity / Date-time of intake / Property tag number */}
            <Row className="my-3">
              <Col
                xs={12}
                md={3}
              >
                {/* Quantity */}
                <FormField
                  form={form}
                  name="quantity"
                  label="Quantity"
                  required
                  validators={{
                    onChange: z
                      .number()
                      .min(1, "Quantity must be at least 1")
                      .nullable()
                      .refine((value) => value !== null, { message: "Quantity is required" }),
                  }}
                  render={(field) => (
                    <CompInput
                      id="exhibit-quantity"
                      divid="exhibit-quantity-value"
                      type="input"
                      inputClass="comp-form-control"
                      onChange={(evt: any) => {
                        const raw = evt.target.value;
                        if (raw === "") {
                          field.handleChange(null);
                          return;
                        }
                        const parsed = Number(raw);
                        field.handleChange(Number.isInteger(parsed) ? parsed : field.state.value);
                      }}
                      value={field.state.value ?? ""}
                      placeholder="Enter quantity"
                      error={field.state.meta.errors.map((error: any) => error.message || error).join(", ")}
                    />
                  )}
                />
              </Col>

              <Col
                xs={12}
                md={5}
              >
                {/* Date/time of intake */}
                <FormField
                  form={form}
                  name="dateCollected"
                  label="Date/time of intake"
                  required
                  validators={{
                    onChange: z
                      .date()
                      .nullable()
                      .refine((val) => val !== null, { message: "Date/time of intake is required" })
                      .refine((val) => val === null || val <= new Date(), {
                        message: "Date/time of intake cannot be in the future",
                      }),
                  }}
                  render={(field) => (
                    <ValidationDatePicker
                      id="exhibit-date-collected"
                      classNamePrefix="comp-details-input"
                      className="comp-form-control comp-details-input"
                      selectedDate={field.state.value}
                      selectedTime={selectedIntakeTime}
                      maxDate={new Date()}
                      showTimePicker={true}
                      nullableTime={true}
                      onChange={(date: Date | null, time: string | null) => handleIntakeDateTimeChange(date, time)}
                      errMsg={field.state.meta.errors?.[0]?.message || ""}
                    />
                  )}
                />
              </Col>

              <Col
                xs={12}
                md={4}
              >
                {/* Property tag number */}
                <FormField
                  form={form}
                  name="propertyTagNumber"
                  label="Property tag number"
                  required
                  validators={{ onChange: z.string().min(1, "Property tag number is required") }}
                  render={(field) => (
                    <CompInput
                      id="exhibit-property-tag-number"
                      divid="exhibit-property-tag-number-value"
                      type="input"
                      inputClass="comp-form-control"
                      error={field.state.meta.errors.map((error: any) => error.message || error).join(", ")}
                      onChange={(evt: any) => field.handleChange(evt.target.value)}
                      value={field.state.value}
                      placeholder="Enter property tag number"
                    />
                  )}
                />
              </Col>
            </Row>

            {/* Location of intake */}
            <FormField
              form={form}
              name="locationOfIntake"
              label="Location of intake"
              render={(field) => (
                <CompInput
                  id="exhibit-location-of-intake"
                  divid="exhibit-location-of-intake-value"
                  type="input"
                  inputClass="comp-form-control"
                  onChange={(evt: any) => field.handleChange(evt.target.value)}
                  value={field.state.value}
                  placeholder="Enter location of intake"
                />
              )}
            />

            {/* Officer Collected */}
            <FormField
              form={form}
              name="collectedAppUserGuidRef"
              label="Officer"
              required
              validators={{ onChange: z.string().min(1, "Officer collected is required") }}
              render={(field) => (
                <CompSelect
                  id="officer-collected-select"
                  classNamePrefix="comp-select"
                  className="comp-details-input"
                  options={assignableOfficersSorted}
                  value={assignableOfficersSorted.find((opt) => opt.value === field.state.value)}
                  onChange={(option) => field.handleChange(option?.value || "")}
                  placeholder="Select officer"
                  isClearable={true}
                  showInactive={false}
                  enableValidation={true}
                  errorMessage={field.state.meta.errors?.[0]?.message || ""}
                />
              )}
            />
          </fieldset>
        </form>

        {/* Delete Confirmation */}
        {showDeleteConfirm && (
          <Alert
            variant="danger"
            className="comp-complaint-details-alert mt-3 mb-0"
            id="exhibit-delete-confirm-alert"
          >
            <div className="d-flex align-items-start gap-2">
              <i className="bi bi-info-circle" />
              <span>
                <strong>Delete exhibit</strong>
                <p className="mb-0">
                  Are you sure you want to delete exhibit #{exhibit?.exhibitDisplayNumber}? This action cannot be
                  undone.
                </p>
              </span>
            </div>
          </Alert>
        )}
      </Modal.Body>

      <Modal.Footer>
        <ModalFooter
          isEdit={exhibit?.exhibitNumber != null}
          showDeleteConfirm={showDeleteConfirm}
          onCancel={handleClose}
          onSave={handleSubmit}
          onDelete={() => setShowDeleteConfirm(true)}
          onConfirmDelete={handleSubmit}
        />
      </Modal.Footer>
    </>
  );
};
