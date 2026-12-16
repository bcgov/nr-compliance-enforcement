import { useAppDispatch, useAppSelector } from "@/app/hooks/hooks";
import { appUserGuid, selectModalData } from "@/app/store/reducers/app";
import { FC, useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Form, Modal } from "react-bootstrap";
import { useForm, useStore } from "@tanstack/react-form";
import { z } from "zod";
import { CompInput } from "@components/common/comp-input";
import { CompSelect } from "@components/common/comp-select";
import { FormField } from "@components/common/form-field";
import { DismissToast, TOAST_POSITION, ToggleError, ToggleInformation } from "@/app/common/toast";
import { ValidationDatePicker } from "@/app/common/validation-date-picker";
import {
  getDisplayFilename,
  handlePersistAttachments,
  Attachment,
  buildUploadedByMeta,
  MAX_ATTACHMENT_PREVIEWS,
} from "@/app/common/attachment-utils";
import { uploadAttachmentsWithProgress, uploadToSharedParty } from "@/app/common/attachment-upload-helper";
import AttachmentEnum from "@/app/constants/attachment-enum";
import { attachmentUploadComplete$ } from "@/app/types/events/attachment-events";
import format from "date-fns/format";
import {
  selectOfficerByAppUserGuid,
  selectOfficerListByAgencyCode,
  toOfficerOption,
} from "@/app/store/reducers/officer";
import { getUserAgency } from "@/app/service/user-service";
import { COMSObject } from "@/app/types/coms/object";
import { getAttachments, updateAttachmentMetadata } from "@/app/store/reducers/attachments";
import { useFormDirtyState } from "@/app/hooks/use-unsaved-changes-warning";
import { fileTypeOptions } from "@/app/components/common/file-type-options";
import { parseISO } from "date-fns";
import { gql } from "graphql-request";
import { useGraphQLMutation } from "@/app/graphql/hooks/useGraphQLMutation";
import { fetchHighestSequenceNumber } from "@/app/common/attachment-sequence-utils";
import { useAttachmentStaging } from "@/app/hooks/use-attachment-staging";
import AttachmentCarousel from "@/app/components/common/attachment-carousel";
import AttachmentDuplicateWarning from "@/app/components/common/attachment-duplicate-warning";
import { useDuplicateFileWarning } from "@/app/hooks/use-duplicate-file-warning";
import { InvestigationParty } from "@/generated/graphql";
import { getPartyName } from "@/app/common/party-name";
import Option from "@/app/types/app/option";
import { selectCodeTable } from "@/app/store/reducers/code-table";
import { CODE_TABLE_TYPES } from "@/app/constants/code-table-types";
import { ModalFooter } from "@/app/components/modal/modal-footer";
import { Id } from "react-toastify";

const UPDATE_INVESTIGATION_TIMESTAMP = gql`
  mutation UpdateInvestigationTimestamp($investigationGuid: String!) {
    updateInvestigationTimestamp(investigationGuid: $investigationGuid) {
      investigationGuid
      updatedTimestamp
    }
  }
`;

const RECORD_INVESTIGATION_PARTY_IMAGE_CHANGES = gql`
  mutation RecordInvestigationPartyImageChanges(
    $investigationGuid: String!
    $partyIdentifier: String!
    $images: [ImageUpdateInput!]!
  ) {
    recordInvestigationPartyImageChanges(
      investigationGuid: $investigationGuid
      partyIdentifier: $partyIdentifier
      images: $images
    )
  }
`;

type AddEditTaskAttachmentModalProps = {
  close: () => void;
  submit: () => void;
};

export const AddEditTaskAttachmentModal: FC<AddEditTaskAttachmentModalProps> = ({ close, submit }) => {
  // Hooks
  const dispatch = useAppDispatch();
  const modalData = useAppSelector(selectModalData);
  const currentAppUserGuid = useAppSelector(appUserGuid);
  const userAgency = getUserAgency();
  const officerSelector = useMemo(() => selectOfficerListByAgencyCode(userAgency), [userAgency]);
  const assignableOfficers = useAppSelector(officerSelector);
  const {
    title,
    investigationIdentifier,
    taskIdentifier,
    existingAttachments,
    parties,
    attachment,
    defaultAssignee,
    onDirtyChange,
  } = modalData;

  const takenByInitialValue = attachment?.takenBy ?? defaultAssignee ?? "";
  const takenByOfficer = useAppSelector(
    useMemo(() => selectOfficerByAppUserGuid(takenByInitialValue), [takenByInitialValue]),
  );

  const assignableOfficersExtended =
    takenByOfficer && !assignableOfficers.some((opt) => opt.value === takenByOfficer.app_user_guid)
      ? [...assignableOfficers, toOfficerOption(takenByOfficer)]
      : assignableOfficers;

  const assignableOfficersExtendedSorted = [...assignableOfficersExtended].sort((a, b) => {
    const labelA = String(a.label ?? "");
    const labelB = String(b.label ?? "");
    return labelA.localeCompare(labelB, undefined, { sensitivity: "base" });
  });

  const partyRoles = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.PARTY_ASSOCIATION_ROLE));

  const partyOptions = (parties as InvestigationParty[])
    .map((party) => {
      const name = getPartyName(party);
      const roleText =
        partyRoles.find(
          (r) => r.partyAssociationRole === party.partyAssociationRole && r.caseActivityTypeCode === "INVSTGTN",
        )?.shortDescription ?? party.partyAssociationRole;
      return {
        value: party.partyIdentifier,
        label: name,
        labelElement: (
          <>
            {name} <span className="text-muted">({roleText})</span>
          </>
        ),
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }));

  const takenByOptions: Option[] = [...partyOptions, ...assignableOfficersExtendedSorted];

  const takenByOptionGroups = [
    { label: "Parties", options: partyOptions },
    { label: "Officers", options: assignableOfficersExtendedSorted },
  ];

  const updateInvestigationTimestampMutation = useGraphQLMutation(UPDATE_INVESTIGATION_TIMESTAMP, {
    onError: () => {
      ToggleError("Failed to update investigation timestamp");
    },
  });

  const recordPartyImageChangesMutation = useGraphQLMutation(RECORD_INVESTIGATION_PARTY_IMAGE_CHANGES, {
    onError: () => {
      ToggleError("Failed to update party history");
    },
  });

  const {
    slides,
    setSlides,
    onFileSelect: stageFiles,
    onFileRemove,
  } = useAttachmentStaging({
    attachmentType: AttachmentEnum.TASK_ATTACHMENT,
    identifier: investigationIdentifier,
    confirmDuplicates: false,
  });

  // State
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  // Display names of the files the selected party already has, on the investigation party and the shared party
  const [partyFileNames, setPartyFileNames] = useState<string[]>([]);
  // Save waits for the party's file names, otherwise a matching photo could be replaced without a warning
  const [isLoading, setIsLoading] = useState(false);

  // Form Definition
  const form = useForm({
    defaultValues: {
      file: null as FileList | null,
      originalFileName: attachment?.name ? getDisplayFilename(attachment.name) : "",
      fileType: attachment?.fileType ?? "",
      description: attachment?.description ?? "",
      title: attachment?.title ?? "",
      date: attachment?.date ? parseISO(attachment.date) : new Date(),
      takenBy: attachment?.takenBy ?? defaultAssignee ?? "",
      location: attachment?.location ?? "",
      uploadToParty: false,
      partyIdentifier: "",
    },
    onSubmitInvalid: () => {
      ToggleError("Errors in form");
    },
    onSubmit: async ({ value }) => {
      await persistTaskAttachments(value, taskIdentifier);
    },
  });

  // Data and Types
  const fileType = useStore(form.baseStore, (state) => state.values.fileType);
  const uploadToParty = useStore(form.baseStore, (state) => state.values.uploadToParty);
  const selectedPartyIdentifier = useStore(form.baseStore, (state) => state.values.partyIdentifier);
  type FormValues = typeof form.state.values;

  // Form Dirty Tracking
  const { markDirty } = useFormDirtyState(onDirtyChange);

  const isFormDirty = useStore(form.baseStore, (state) =>
    Object.values(state.fieldMetaBase).some((field) => field?.isTouched),
  );

  // Use Effects and Callbacks

  // Detects if a form field is touched and marks form dirty
  useEffect(() => {
    if (isFormDirty) {
      markDirty();
    }
  }, [isFormDirty, markDirty]);

  // Brings the newly shown party fields into view when the user opts to also upload to a party
  useEffect(() => {
    if (uploadToParty) {
      document.getElementById("upload-to-party-alert")?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [uploadToParty]);

  const { duplicateFileNames, isBlocked, confirm, reset } = useDuplicateFileWarning({
    stagedNames: slides.map((s) => getDisplayFilename(s.name)),
    existingNames: (existingAttachments ?? []).map((a: COMSObject) => getDisplayFilename(a.name)),
  });

  // Same check against the selected party, so a party photo is never replaced without confirmation
  const {
    duplicateFileNames: partyDuplicateFileNames,
    isBlocked: isPartyBlocked,
    confirm: confirmPartyDuplicates,
    reset: resetPartyDuplicates,
  } = useDuplicateFileWarning({
    stagedNames: slides.map((s) => getDisplayFilename(s.name)),
    existingNames: partyFileNames,
  });

  // Loads the selected party's file names whenever the selection changes. Confirmations are cleared so they never
  // carry over from a previously selected party.
  useEffect(() => {
    resetPartyDuplicates();
    setPartyFileNames([]);
    if (!selectedPartyIdentifier) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    let isCurrent = true;
    const selectedParty = (parties as InvestigationParty[]).find(
      (party) => party.partyIdentifier === selectedPartyIdentifier,
    );

    const loadPartyFileNames = async () => {
      try {
        const [investigationPartyAttachments, sharedPartyAttachments] = await Promise.all([
          dispatch(
            getAttachments(
              investigationIdentifier,
              selectedPartyIdentifier,
              AttachmentEnum.INVESTIGATION_PARTY_ATTACHMENT,
              false,
              true,
            ),
          ),
          selectedParty?.partyReference
            ? dispatch(
                getAttachments(selectedParty.partyReference, undefined, AttachmentEnum.PARTY_ATTACHMENT, false, true),
              )
            : Promise.resolve([]),
        ]);

        // ignore a response for a party that is no longer selected
        if (isCurrent) {
          setPartyFileNames(
            [...investigationPartyAttachments, ...sharedPartyAttachments].map((obj: COMSObject) =>
              getDisplayFilename(obj.name),
            ),
          );
        }
      } catch {
        // without the party's file names a photo could be replaced without a warning, so the selection is cleared
        if (isCurrent) {
          ToggleError("Unable to check the party's existing photos. Select the party again to retry.");
          form.setFieldValue("partyIdentifier", "");
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    void loadPartyFileNames();

    return () => {
      isCurrent = false;
    };
  }, [selectedPartyIdentifier, parties, investigationIdentifier, dispatch, resetPartyDuplicates, form]);

  // Orchestrates integration with TanStack Form and contains logic for tracking duplicates
  const onFileSelect = useCallback(
    (files: FileList) => {
      const existingFiles = form.getFieldValue("file");
      const existingFilesArray = existingFiles ? Array.from<File>(existingFiles) : [];
      const newFilesArray = Array.from<File>(files);

      // Merge, ignoring files already in the form selection by name
      const mergedFiles = [
        ...existingFilesArray,
        ...newFilesArray.filter((f) => !existingFilesArray.some((e) => e.name === f.name)),
      ];

      // Convert back to FileList via DataTransfer
      const dataTransfer = new DataTransfer();
      mergedFiles.forEach((f) => dataTransfer.items.add(f));
      const mergedFileList = dataTransfer.files;

      form.setFieldValue("file", mergedFileList);
      form.setFieldValue("originalFileName", mergedFiles.map((f) => f.name).join("\n"));

      void stageFiles(files);
    },
    [form, existingAttachments, stageFiles],
  );

  // Edit mode only - stages a single replacement for the saved attachment, superseding any earlier selection
  const onReplacementSelect = useCallback(
    async (files: FileList) => {
      if (files.length !== 1) {
        ToggleError("Select a single file to replace this attachment");
        return;
      }

      const replacement = files[0];
      // a matching filename would overwrite that other attachment in COMS on save, so it can't be used as a replacement
      const isUsedByAnotherAttachment = (existingAttachments ?? []).some(
        (existing: COMSObject) =>
          existing.id !== attachment.id && getDisplayFilename(existing.name) === replacement.name,
      );
      if (isUsedByAnotherAttachment) {
        ToggleError(
          `Another attachment already uses the file name "${replacement.name}". Rename the file and try again.`,
        );
        return;
      }

      form.setFieldValue("file", files);
      form.setFieldValue("originalFileName", replacement.name);

      await stageFiles(files);
      // staging merges with earlier selections, so keep only the slide for the latest file
      setSlides((staged) => staged.filter((slide) => decodeURIComponent(slide.name) === replacement.name));
    },
    [form, stageFiles, setSlides, existingAttachments, attachment],
  );

  // Functions

  // Handle save button click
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

  // Controller function for adding / editing / deleting attachments
  const persistTaskAttachments = async (value: FormValues, taskIdentifier: string) => {
    if (showDeleteConfirm) {
      await handleDelete(taskIdentifier);
    } else if (attachment && value.file) {
      await handleReplace(value, taskIdentifier);
    } else if (attachment) {
      await handleEditMetadata(value, taskIdentifier);
    } else {
      await handleAdd(value, taskIdentifier);
    }
    await updateInvestigationTimestampMutation.mutateAsync({ investigationGuid: investigationIdentifier });
  };

  // Function to add attachments to a task.
  const handleAdd = async (value: FormValues, taskIdentifier: string) => {
    const files = value.file ? Array.from<File>(value.file) : null;
    if (!files) return;

    const toastId = ToggleInformation("Upload in progress, do not close the NatSuite application.", {
      position: TOAST_POSITION,
      autoClose: false,
      closeOnClick: false,
      closeButton: false,
      draggable: false,
    });

    submit();

    // Pre-calculate sequence numbers for each file. The base is investigation-wide (all tasks
    // and enforcement actions), fetched at upload time so it reflects the current state.
    let baseSequence: number;
    try {
      baseSequence = await fetchHighestSequenceNumber(investigationIdentifier, value.fileType);
    } catch {
      DismissToast(toastId);
      ToggleError("Unable to determine the attachment number. The files were not uploaded, please try again.");
      return;
    }

    const fileSequences = files.map((file, i) => {
      const existingSequence = existingAttachments.find(
        (a: Attachment) => getDisplayFilename(a.name) === file.name && a.fileType === value.fileType,
      )?.sequenceNumber;

      return existingSequence ?? String(baseSequence + i + 1).padStart(4, "0");
    });

    const failedFiles = await uploadAttachmentsWithProgress({
      dispatch,
      files,
      identifier: investigationIdentifier,
      subIdentifier: taskIdentifier,
      attachmentType: AttachmentEnum.TASK_ATTACHMENT,
      toastId,
      buildExtendedMeta: (_file: File, i: number) => ({
        ...buildExtendedMeta(value),
        ...buildUploadedByMeta(currentAppUserGuid),
        "sequence-number": fileSequences[i],
      }),
    });

    // only files that made it onto the task are also uploaded to the party
    const uploadedTaskFiles = files.filter((file) => !failedFiles.includes(file.name));
    const uploadedPartyFiles =
      value.uploadToParty && value.partyIdentifier && uploadedTaskFiles.length > 0
        ? await uploadToSelectedParty(uploadedTaskFiles, value.partyIdentifier, toastId)
        : [];

    DismissToast(toastId);
    attachmentUploadComplete$.next(taskIdentifier);

    if (uploadedPartyFiles.length > 0) {
      try {
        await recordPartyImageChangesMutation.mutateAsync({
          investigationGuid: investigationIdentifier,
          partyIdentifier: value.partyIdentifier,
          images: uploadedPartyFiles.map((file) => {
            const fileName = getDisplayFilename(file.name);
            return { fileName, verb: partyFileNames.includes(fileName) ? "EDITED" : "ADDED" };
          }),
        });
      } catch {
        // the mutation's onError has already notified the user; the uploads succeeded, so carry on with the save
      }
    }
  };

  // Uploads the files to the selected investigation party, then copies them to the shared party if it is published.
  // Returns the files to record in party history.
  const uploadToSelectedParty = async (files: File[], partyIdentifier: string, toastId: Id): Promise<File[]> => {
    const failedPartyFiles = await uploadAttachmentsWithProgress({
      dispatch,
      files,
      identifier: investigationIdentifier,
      subIdentifier: partyIdentifier,
      attachmentType: AttachmentEnum.INVESTIGATION_PARTY_ATTACHMENT,
      toastId,
      isSilent: true,
      failureMessage: "Attachment saved to the task, but could not upload to the party",
    });

    const uploadedPartyFiles = files.filter((file) => !failedPartyFiles.includes(file.name));
    if (uploadedPartyFiles.length === 0) return [];

    const selectedParty = (parties as InvestigationParty[]).find((party) => party.partyIdentifier === partyIdentifier);
    const failedSharedFiles = await uploadToSharedParty({
      dispatch,
      files: uploadedPartyFiles,
      sharedPartyGuid: selectedParty?.partyReference ?? undefined,
      toastId,
    });

    // history lives on the shared party, so a file that didn't reach it isn't recorded
    return uploadedPartyFiles.filter((file) => !failedSharedFiles.includes(file.name));
  };

  // function to delete a single object from a task
  const handleDelete = async (taskIdentifier: string) => {
    submit();
    handlePersistAttachments({
      dispatch,
      attachmentsToAdd: null,
      attachmentsToDelete: [attachment],
      identifier: investigationIdentifier,
      subIdentifier: taskIdentifier,
      setAttachmentsToAdd: () => {},
      setAttachmentsToDelete: () => {},
      attachmentType: AttachmentEnum.TASK_ATTACHMENT,
      isSynchronous: false,
    }).then(() => {
      attachmentUploadComplete$.next(taskIdentifier);
    });
  };

  // function to edit an object metadata
  const handleEditMetadata = async (value: FormValues, taskIdentifier: string) => {
    submit();

    dispatch(
      updateAttachmentMetadata(attachment.id, {
        ...buildExtendedMeta(value),
        ...buildUploadedByMeta(attachment?.uploadedBy),
        "sequence-number": attachment?.sequenceNumber ?? "",
      }),
    ).then(() => {
      attachmentUploadComplete$.next(taskIdentifier);
    });
  };

  // Function to replace the file on an existing attachment. The replacement keeps the attachment's sequence number.
  const handleReplace = async (value: FormValues, taskIdentifier: string) => {
    const replacement = value.file?.[0];
    if (!replacement) return;

    const toastId = ToggleInformation("Upload in progress, do not close the NatSuite application.", {
      position: TOAST_POSITION,
      autoClose: false,
      closeOnClick: false,
      closeButton: false,
      draggable: false,
    });

    submit();

    const failedFiles = await uploadAttachmentsWithProgress({
      dispatch,
      files: [replacement],
      identifier: investigationIdentifier,
      subIdentifier: taskIdentifier,
      attachmentType: AttachmentEnum.TASK_ATTACHMENT,
      toastId,
      buildExtendedMeta: () => ({
        ...buildExtendedMeta(value),
        ...buildUploadedByMeta(currentAppUserGuid),
        "sequence-number": attachment?.sequenceNumber ?? "",
      }),
    });

    DismissToast(toastId);

    // A replacement with the same filename overwrites the saved object in COMS, so there is nothing left to remove.
    // Otherwise the saved file is only removed once its replacement has uploaded, so a failed upload never loses it.
    const isSameFilename = replacement.name === getDisplayFilename(attachment.name);
    if (failedFiles.length === 0 && !isSameFilename) {
      await handlePersistAttachments({
        dispatch,
        attachmentsToAdd: null,
        attachmentsToDelete: [attachment],
        identifier: investigationIdentifier,
        subIdentifier: taskIdentifier,
        setAttachmentsToAdd: () => {},
        setAttachmentsToDelete: () => {},
        attachmentType: AttachmentEnum.TASK_ATTACHMENT,
        isSynchronous: false,
        isSilent: true,
      });
    }

    attachmentUploadComplete$.next(taskIdentifier);
  };

  // helper function - shared meta building logic
  const buildExtendedMeta = (value: FormValues) => {
    const isMediaType = ["Audio", "Video", "Photo"].includes(value.fileType);
    return {
      "is-thumb": "N",
      "attachment-type": String(AttachmentEnum.TASK_ATTACHMENT),
      "investigation-id": investigationIdentifier,
      "task-id": taskIdentifier,
      title: value.title,
      description: value.description,
      "file-type": value.fileType,
      date: value.date ? format(value.date, "yyyy-MM-dd") : "",
      ...(isMediaType && value.takenBy && { "taken-by": value.takenBy }),
      ...(isMediaType && value.location && { location: value.location }),
    };
  };

  // Function to remove a file that was selected from the modal (do not upload it)
  const handleRemoveFile = (nameToRemove: string) => {
    const currentFiles = form.getFieldValue("file");
    const updatedFiles = currentFiles ? Array.from<File>(currentFiles).filter((f) => f.name !== nameToRemove) : [];

    const dataTransfer = new DataTransfer();
    updatedFiles.forEach((f) => dataTransfer.items.add(f));
    const updatedFileList = dataTransfer.files;

    form.setFieldValue("file", updatedFileList.length > 0 ? updatedFileList : null);
    form.setFieldValue("originalFileName", updatedFiles.map((f) => f.name).join("\n"));
  };

  // a staged slide was removed from the carousel, so drop the matching file from the form selection
  const handleSlideRemove = (attachment: COMSObject) => {
    onFileRemove(attachment);
    handleRemoveFile(decodeURIComponent(attachment.name));
  };

  // Edit mode only - the staged replacement was removed, so the saved attachment is shown again
  const handleReplacementRemove = (replacement: COMSObject) => {
    onFileRemove(replacement);
    form.setFieldValue("file", null);
    form.setFieldValue("originalFileName", getDisplayFilename(attachment.name));
  };

  return (
    <>
      {title && (
        <Modal.Header closeButton={true}>
          <Modal.Title as="h3">{title}</Modal.Title>
        </Modal.Header>
      )}
      <Modal.Body className="modal-add-edit-attachment">
        <form onSubmit={form.handleSubmit}>
          <fieldset>
            {/* File Upload - don't render on edit  */}
            {!attachment && (
              <FormField
                form={form}
                name="file"
                label="File"
                required
                validators={{
                  onChange: attachment
                    ? z.custom<FileList | null>(() => true) // optional in edit mode
                    : z.custom<FileList | null>((val) => val != null && (val as FileList).length > 0, {
                        message: "At least one file is required",
                      }),
                }}
                render={(field) => (
                  <>
                    <AttachmentCarousel
                      slides={slides}
                      showPreview={true}
                      onFileSelect={onFileSelect}
                      onFileRemove={handleSlideRemove}
                      allowUpload={true}
                      allowDelete={true}
                      variant="comp-carousel-modal"
                      maxPreviews={MAX_ATTACHMENT_PREVIEWS}
                    />
                    {field.state.meta.errors?.[0]?.message && (
                      <span className="error-message">{field.state.meta.errors[0].message}</span>
                    )}
                  </>
                )}
              />
            )}

            {/* Existing attachment preview - edit mode only */}
            {attachment && (
              <AttachmentCarousel
                slides={slides.length > 0 ? slides : [attachment]}
                showPreview={true}
                onFileSelect={onReplacementSelect}
                onFileRemove={handleReplacementRemove}
                allowUpload={true}
                allowDelete={slides.length > 0}
                variant="comp-carousel-modal"
              />
            )}

            {/* Duplicate Warning */}
            {isBlocked && (
              <AttachmentDuplicateWarning
                fileNames={duplicateFileNames}
                existsIn="on this task"
                onCancel={() => {
                  reset();
                  form.setFieldValue("file", null);
                  form.setFieldValue("originalFileName", attachment ? getDisplayFilename(attachment.name) : "");
                  setSlides([]);
                }}
                onConfirm={confirm}
              />
            )}

            {/* File Type */}
            <FormField
              form={form}
              name="fileType"
              label="File type"
              required
              validators={{ onChange: z.string().min(1, "File type is required") }}
              render={(field) => (
                <CompSelect
                  id="file-type-select"
                  classNamePrefix="comp-select"
                  className="comp-details-input"
                  options={fileTypeOptions}
                  value={fileTypeOptions.find((opt) => opt.value === field.state.value)}
                  onChange={(option) => {
                    field.handleChange(option?.value || "");
                    const isMediaType = ["Audio", "Video", "Photo"].includes(option?.value || "");
                    if (!isMediaType) {
                      form.setFieldValue("takenBy", "");
                      form.setFieldValue("location", "");
                      form.resetField("takenBy");
                      form.resetField("location");
                    }
                    if (option?.value !== "Photo") {
                      form.setFieldValue("uploadToParty", false);
                      form.setFieldValue("partyIdentifier", "");
                      form.resetField("uploadToParty");
                      form.resetField("partyIdentifier");
                    }
                  }}
                  placeholder="Select file type"
                  isClearable={true}
                  showInactive={false}
                  enableValidation={true}
                  isDisabled={attachment}
                  errorMessage={field.state.meta.errors?.[0]?.message || ""}
                  menuPlacement="bottom"
                />
              )}
            />

            {/* Description */}
            <FormField
              form={form}
              name="description"
              label="Description"
              required
              validators={{ onChange: z.string().min(1, "Description is required") }}
              render={(field) => (
                <CompInput
                  id="description"
                  divid="description-value"
                  type="input"
                  inputClass="comp-form-control"
                  error={field.state.meta.errors.map((error: any) => error.message || error).join(", ")}
                  onChange={(evt: any) => field.handleChange(evt.target.value)}
                  value={field.state.value}
                  placeholder="Describe what the file is"
                />
              )}
            />

            {/* Title */}
            <FormField
              form={form}
              name="title"
              label="Title"
              required
              validators={{ onChange: z.string().min(1, "Title is required") }}
              render={(field) => (
                <CompInput
                  id="title"
                  divid="title-value"
                  type="input"
                  inputClass="comp-form-control"
                  error={field.state.meta.errors.map((error: any) => error.message || error).join(", ")}
                  onChange={(evt: any) => field.handleChange(evt.target.value)}
                  value={field.state.value}
                  placeholder="Enter the subject of the file, or what the file is about"
                />
              )}
            />

            {/* Date */}
            <FormField
              form={form}
              name="date"
              label="Date"
              required
              validators={{
                onChange: z
                  .date()
                  .nullable()
                  .refine((val) => val !== null, {
                    message: "Date is required",
                  }),
              }}
              render={(field) => (
                <ValidationDatePicker
                  id="DateOfBirth"
                  classNamePrefix="comp-details-input"
                  className="comp-form-control comp-details-input"
                  selectedDate={field.state.value}
                  maxDate={new Date()}
                  onChange={(date: Date | undefined) => field.handleChange(date ?? undefined)}
                  errMsg={field.state.meta.errors?.[0]?.message || ""}
                />
              )}
            />

            {["Audio", "Video", "Photo"].includes(fileType) && (
              <>
                <FormField
                  form={form}
                  name="takenBy"
                  label="Taken by"
                  required
                  validators={{ onChange: z.string().min(1, "Taken by is required") }}
                  render={(field) => (
                    <CompSelect
                      id="taken-by-select"
                      classNamePrefix="comp-select"
                      className="comp-details-input"
                      options={takenByOptionGroups}
                      value={takenByOptions.find((opt) => opt.value === field.state.value)}
                      onChange={(option) => field.handleChange(option?.value || "")}
                      placeholder="Select taken by"
                      isClearable={true}
                      showInactive={false}
                      enableValidation={true}
                      errorMessage={field.state.meta.errors?.[0]?.message || ""}
                    />
                  )}
                />

                <FormField
                  form={form}
                  name="location"
                  label="Location"
                  render={(field) => (
                    <CompInput
                      id="location"
                      divid="location-value"
                      type="input"
                      inputClass="comp-form-control"
                      error={field.state.meta.errors.map((error: any) => error.message || error).join(", ")}
                      onChange={(evt: any) => field.handleChange(evt.target.value)}
                      value={field.state.value}
                      placeholder="Enter where the file was taken"
                      maxLength={1024}
                    />
                  )}
                />
              </>
            )}

            {/* Also upload to a party - photos only, add mode only */}
            {!attachment && fileType === "Photo" && partyOptions.length > 0 && (
              <>
                <FormField
                  form={form}
                  name="uploadToParty"
                  label="Party profile"
                  render={(field) => (
                    <Form.Check
                      type="checkbox"
                      id="upload-to-party-checkbox"
                      label="Attach a copy to party profile"
                      checked={!!field.state.value}
                      onChange={(e) => {
                        field.handleChange(e.target.checked);
                        if (!e.target.checked) {
                          form.setFieldValue("partyIdentifier", "");
                          form.resetField("partyIdentifier");
                        }
                      }}
                    />
                  )}
                />

                {uploadToParty && (
                  <>
                    <FormField
                      form={form}
                      name="partyIdentifier"
                      label="Party"
                      required
                      validators={{
                        onChange: ({ value }: { value: string }) => {
                          const isUploadToPartyChecked = !!form.getFieldValue("uploadToParty");
                          return isUploadToPartyChecked && !value ? { message: "Party is required" } : undefined;
                        },
                      }}
                      render={(field) => (
                        <CompSelect
                          id="upload-party-select"
                          classNamePrefix="comp-select"
                          className="comp-details-input"
                          options={partyOptions}
                          value={partyOptions.find((opt) => opt.value === field.state.value)}
                          onChange={(option) => field.handleChange(option?.value || "")}
                          placeholder="Select party"
                          isClearable={true}
                          showInactive={false}
                          enableValidation={true}
                          errorMessage={field.state.meta.errors?.[0]?.message || ""}
                        />
                      )}
                    />

                    {/* Party Duplicate Warning */}
                    {isPartyBlocked && (
                      <AttachmentDuplicateWarning
                        fileNames={partyDuplicateFileNames}
                        existsIn="on the selected party's profile"
                        onCancel={() => {
                          resetPartyDuplicates();
                          form.setFieldValue("partyIdentifier", "");
                        }}
                        onConfirm={confirmPartyDuplicates}
                      />
                    )}

                    {!isBlocked && !isPartyBlocked && (
                      <Alert
                        variant="info"
                        className="comp-complaint-details-alert mt-3 mb-0"
                        id="upload-to-party-alert"
                      >
                        <div className="d-flex align-items-start gap-2">
                          <i className="bi bi-info-circle" />
                          <span>
                            <strong>Shared with party profile</strong>
                            <p className="mb-0">
                              This photo will also be added to the selected party's profile. It will be visible to all
                              NatSuite users, including users outside of your agency.
                            </p>
                          </span>
                        </div>
                      </Alert>
                    )}
                  </>
                )}
              </>
            )}
          </fieldset>
        </form>
        {showDeleteConfirm && (
          <Alert
            variant="danger"
            className="comp-complaint-details-alert mt-3 mb-0"
            id={`attachment-delete-confirm-alert`}
          >
            <div className="d-flex align-items-start gap-2">
              <i className="bi bi-info-circle" />
              <span>
                <strong> Delete attachment</strong>
                <p className="mb-0">
                  Are you sure you want to delete "{attachment ? getDisplayFilename(attachment.name) : ""}"? This action
                  cannot be undone.
                </p>
              </span>
            </div>
          </Alert>
        )}
      </Modal.Body>
      <Modal.Footer>
        <ModalFooter
          isEdit={attachment}
          showDeleteConfirm={showDeleteConfirm}
          onCancel={handleClose}
          onSave={handleSubmit}
          onDelete={() => setShowDeleteConfirm(true)}
          isBlocked={isBlocked || isPartyBlocked || isLoading}
          onConfirmDelete={handleSubmit}
        />
      </Modal.Footer>
    </>
  );
};
