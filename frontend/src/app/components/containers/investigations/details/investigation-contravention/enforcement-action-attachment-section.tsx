import { forwardRef, useEffect, useImperativeHandle, useState, useCallback, useRef } from "react";
import { Alert, Button } from "react-bootstrap";
import {
  Attachment,
  buildUploadedByMeta,
  fetchAttachmentsWithMetadata,
  getDisplayFilename,
  handlePersistAttachments,
  MAX_ATTACHMENT_PREVIEWS,
} from "@/app/common/attachment-utils";
import { uploadAttachmentsWithProgress } from "@/app/common/attachment-upload-helper";
import AttachmentEnum from "@/app/constants/attachment-enum";
import { attachmentUploadComplete$ } from "@/app/types/events/attachment-events";
import { DismissToast, ToggleInformation } from "@/app/common/toast";
import {
  buildEnforcementActionMeta,
  computeSequenceNumbers,
  EnforcementActionAttachmentFieldValues,
} from "@/app/common/enforcement-action-attachment-utils";
import { useAppDispatch, useAppSelector } from "@/app/hooks/hooks";
import { appUserGuid } from "@/app/store/reducers/app";
import { updateAttachmentMetadata } from "@/app/store/reducers/attachments";
import { COMSObject } from "@/app/types/coms/object";
import { useAttachmentStaging } from "@/app/hooks/use-attachment-staging";
import AttachmentCarousel from "@/app/components/common/attachment-carousel";
import AttachmentDuplicateWarning from "@/app/components/common/attachment-duplicate-warning";
import { useDuplicateFileWarning } from "@/app/hooks/use-duplicate-file-warning";

export interface EnforcementActionAttachmentSectionHandle {
  // True if files are staged to add or existing attachments are staged to remove.
  isDirty: () => boolean;
  // Persist staged adds/removes against the given enforcement action id.
  persist: (enforcementActionId: string, fieldValues: EnforcementActionAttachmentFieldValues) => Promise<void>;
}

// A section's file names, split so a sibling section can decide whether to give way to staged files
export interface AttachmentSectionNames {
  // display names of saved attachments, including any staged for removal (the delete doesn't happen until save)
  saved: string[];
  // display names of files staged for upload
  staged: string[];
}

export const EMPTY_SECTION_NAMES: AttachmentSectionNames = { saved: [], staged: [] };

interface EnforcementActionAttachmentSectionProps {
  investigationGuid: string;
  // Existing attachments already in COMS for this EA (empty for a brand-new EA).
  existingAttachments: Attachment[];
  onDirtyChange?: (isDirty: boolean) => void;
  // Reports when a pending duplicate-file decision should block saving.
  onBlockedChange?: (isBlocked: boolean) => void;
  // Sub-header shown above the upload area.
  label?: string;
  // Selects which saved attachments on this EA belong to this section (all of them by default).
  belongsToSection?: (attachment: Attachment) => boolean;
  // Display names saved or staged in a sibling section on the same EA. Matching files are rejected, since both
  // sections upload under the same enforcement action and would overwrite each other in COMS.
  namesInOtherSection?: AttachmentSectionNames;
  // Whether this section gives way to files merely staged in the other section when names arrive late. Only one
  // section of a pair should, so a file staged in both stays in exactly one of them. Saved files always win.
  yieldToStagedFiles?: boolean;
  // Sibling section name used in the rejection message, e.g. "Violation Ticket Attachments".
  otherSectionLabel?: string;
  // Reports this section's saved and staged display names so a sibling section can reject matches.
  onNamesChange?: (names: AttachmentSectionNames) => void;
}

export const EnforcementActionAttachmentSection = forwardRef<
  EnforcementActionAttachmentSectionHandle,
  EnforcementActionAttachmentSectionProps
>(
  (
    {
      investigationGuid,
      existingAttachments,
      onDirtyChange,
      onBlockedChange,
      label = "Add attachments",
      belongsToSection = includeAllAttachments,
      namesInOtherSection = EMPTY_SECTION_NAMES,
      yieldToStagedFiles = true,
      otherSectionLabel,
      onNamesChange,
    },
    ref,
  ) => {
    const dispatch = useAppDispatch();
    const currentAppUserGuid = useAppSelector(appUserGuid);

    const [filesToAdd, setFilesToAdd] = useState<File[]>([]);
    const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());
    // existing (already-saved) attachment awaiting delete confirmation
    const [pendingRemove, setPendingRemove] = useState<(Attachment & { id: string }) | null>(null);
    // files from the last selection that were rejected because they are already in the other section
    const [rejectedNames, setRejectedNames] = useState<string[]>([]);

    const handleFilesSelected = useCallback((files: File[]) => {
      setFilesToAdd((prev) => mergeNewFiles(prev, files));
    }, []);

    // a staged slide was removed from the carousel, so drop the matching file from the upload list
    const handleFileDeleted = useCallback((attachment: COMSObject) => {
      const removedName = decodeURIComponent(attachment.name);
      setFilesToAdd((prev) => prev.filter((f) => f.name !== removedName));
    }, []);

    const {
      slides,
      setSlides,
      onFileSelect: stageFiles,
      onFileRemove,
    } = useAttachmentStaging({
      attachmentType: AttachmentEnum.ENFORCEMENT_ACTION_ATTACHMENT,
      identifier: investigationGuid,
      onFilesSelected: handleFilesSelected,
      onFilesReplaced: handleFilesSelected,
      onFileDeleted: handleFileDeleted,
      confirmDuplicates: false,
    });

    const isSectionDirty = filesToAdd.length > 0 || removedIds.size > 0;
    useEffect(() => {
      onDirtyChange?.(isSectionDirty);
    }, [isSectionDirty, onDirtyChange]);

    const handleRemoveExisting = (id: string) => {
      setRemovedIds((prev) => new Set(prev).add(id));
    };

    const visibleExisting = existingAttachments.filter(
      (a): a is Attachment & { id: string } => !!a.id && !removedIds.has(a.id) && belongsToSection(a),
    );

    const { duplicateFileNames, isBlocked, confirm, reset } = useDuplicateFileWarning({
      stagedNames: slides.map((s) => getDisplayFilename(s.name)),
      existingNames: visibleExisting.map((a) => getDisplayFilename(a.name)),
    });

    useEffect(() => {
      onBlockedChange?.(isBlocked);
    }, [isBlocked, onBlockedChange]);

    // staged files first, matching the carousel's own ordering when new files are staged.
    // A staged file supersedes the saved attachment of the same name, since it will replace it in
    // COMS on save, so the saved one is dropped from the display rather than shown alongside it.
    const stagedNames = new Set(slides.map((s) => getDisplayFilename(s.name)));
    const mergedSlides: COMSObject[] = [
      ...slides,
      ...visibleExisting.filter((a) => !stagedNames.has(getDisplayFilename(a.name))),
    ];

    // Saved names include ones staged for removal, since the delete doesn't happen until save.
    // Reported from joined keys so the parent only re-renders when the names actually change.
    const savedNamesKey = toNamesKey(
      existingAttachments.filter(belongsToSection).map((a) => getDisplayFilename(a.name)),
    );
    const stagedNamesKey = toNamesKey([...stagedNames]);

    useEffect(() => {
      onNamesChange?.({ saved: fromNamesKey(savedNamesKey), staged: fromNamesKey(stagedNamesKey) });
    }, [savedNamesKey, stagedNamesKey, onNamesChange]);

    // AttachmentCarousel's slider (pure-react-carousel) treats functions with identical source as equal and skips
    // re-rendering, so the upload control can keep an older handleFileSelect. Reading the other section's names
    // through a ref keeps the check current regardless of which handleFileSelect instance runs.
    const namesInOtherSectionRef = useRef(namesInOtherSection);
    useEffect(() => {
      namesInOtherSectionRef.current = namesInOtherSection;
    }, [namesInOtherSection]);

    // The other section's names can arrive after files are staged here (e.g. its saved attachments finish loading),
    // so unstage any staged file that now matches, the same as if it had been selected after they loaded.
    // Only the yielding section gives way to staged files, so a file staged in both is never dropped from both.
    const conflictNames = yieldToStagedFiles
      ? [...namesInOtherSection.saved, ...namesInOtherSection.staged]
      : namesInOtherSection.saved;
    const conflictNamesKey = toNamesKey(conflictNames);
    useEffect(() => {
      const otherNames = new Set(conflictNames);
      const conflicting = slides.filter((slide) => otherNames.has(getDisplayFilename(slide.name)));
      if (conflicting.length === 0) return;

      conflicting.forEach((slide) => onFileRemove(slide));
      setRejectedNames(conflicting.map((slide) => getDisplayFilename(slide.name)));
      // only re-check when the other section's names change; new selections are checked in handleFileSelect
    }, [conflictNamesKey]);

    // the rejection notice names the other section, so drop it once this section is no longer checked against one
    useEffect(() => {
      if (!otherSectionLabel) setRejectedNames([]);
    }, [otherSectionLabel]);

    // files already in the other section are rejected rather than staged; the rest stage as normal
    const handleFileSelect = async (files: FileList) => {
      const { saved, staged } = namesInOtherSectionRef.current;
      const otherNames = new Set([...saved, ...staged]);
      const selected = Array.from(files);
      setRejectedNames(selected.filter((file) => otherNames.has(file.name)).map((file) => file.name));

      const accepted = selected.filter((file) => !otherNames.has(file.name));
      if (accepted.length === 0) return;

      const dataTransfer = new DataTransfer();
      accepted.forEach((file) => dataTransfer.items.add(file));
      await stageFiles(dataTransfer.files);
    };

    const handleSlideRemove = (attachment: COMSObject) => {
      if (attachment.pendingUpload) {
        onFileRemove(attachment);
        return;
      }

      const existing = visibleExisting.find((a) => a.id === attachment.id);
      if (existing) {
        setPendingRemove(existing);
      }
    };

    useImperativeHandle(ref, () => ({
      isDirty: () => filesToAdd.length > 0 || removedIds.size > 0,
      persist: async (enforcementActionId, fieldValues) => {
        const meta = buildEnforcementActionMeta(fieldValues, { investigationGuid, enforcementActionId });

        // Only this section's attachments, so its metadata sync, deletes and sequence matching never touch another section's files
        const current = (await fetchAttachmentsWithMetadata(investigationGuid, undefined, enforcementActionId)).filter(
          belongsToSection,
        );

        // Deletes
        const toDelete = current.filter((a) => a.id && removedIds.has(a.id));
        if (toDelete.length > 0) {
          await handlePersistAttachments({
            dispatch,
            attachmentsToAdd: null,
            attachmentsToDelete: toDelete,
            identifier: investigationGuid,
            subIdentifier: enforcementActionId,
            setAttachmentsToAdd: () => {},
            setAttachmentsToDelete: () => {},
            attachmentType: AttachmentEnum.ENFORCEMENT_ACTION_ATTACHMENT,
            isSynchronous: false,
          });
        }

        // Sync metadata onto retained attachments
        const toSync = current.filter((a): a is Attachment & { id: string } => !!a.id && !removedIds.has(a.id));
        if (toSync.length > 0) {
          await Promise.all(
            toSync.map((a) =>
              dispatch(
                updateAttachmentMetadata(
                  a.id,
                  { ...meta, ...buildUploadedByMeta(a.uploadedBy), "sequence-number": a.sequenceNumber ?? "" },
                  true,
                ),
              ),
            ),
          );
        }

        // Adds
        if (filesToAdd.length > 0) {
          const toastId = ToggleInformation("Upload in progress, do not close the NatSuite application.", {
            position: "top-right",
            autoClose: false,
            closeOnClick: false,
            closeButton: false,
            draggable: false,
          });

          let sequences: string[];

          try {
            sequences = await computeSequenceNumbers(investigationGuid, current, fieldValues.fileType, filesToAdd);
          } catch (error) {
            DismissToast(toastId);
            throw error;
          }

          await uploadAttachmentsWithProgress({
            dispatch,
            files: filesToAdd,
            identifier: investigationGuid,
            subIdentifier: enforcementActionId,
            attachmentType: AttachmentEnum.ENFORCEMENT_ACTION_ATTACHMENT,
            toastId,
            buildExtendedMeta: (_file, i) => ({
              ...meta,
              ...buildUploadedByMeta(currentAppUserGuid),
              "sequence-number": sequences[i],
            }),
          });
          DismissToast(toastId);
        }

        if (toDelete.length > 0 || toSync.length > 0 || filesToAdd.length > 0) {
          attachmentUploadComplete$.next(enforcementActionId);
        }
      },
    }));

    return (
      <fieldset className="mt-3">
        {/* Delete confirmation for an already-saved attachment */}
        {pendingRemove && (
          <Alert
            variant="danger"
            className="comp-complaint-details-alert mt-3"
          >
            <div className="d-flex align-items-start gap-2">
              <i className="bi bi-info-circle mt-2" />
              <span>
                <strong> Delete attachment</strong>
                <p className="mb-3">
                  Are you sure you want to delete "{getDisplayFilename(pendingRemove.name)}"? This action cannot be
                  undone.
                </p>
              </span>
            </div>
            <div className="d-flex justify-content-end gap-2">
              <Button
                variant="outline-primary"
                onClick={() => setPendingRemove(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  handleRemoveExisting(pendingRemove.id);
                  setPendingRemove(null);
                }}
              >
                <i className="bi bi-trash me-1" />
                <span>Confirm delete</span>
              </Button>
            </div>
          </Alert>
        )}

        {isBlocked && (
          <AttachmentDuplicateWarning
            fileNames={duplicateFileNames}
            onCancel={() => {
              reset();
              setFilesToAdd([]);
              setSlides([]);
            }}
            onConfirm={confirm}
          />
        )}

        {rejectedNames.length > 0 && (
          <Alert
            variant="warning"
            className="comp-complaint-details-alert mt-3"
          >
            <div className="d-flex align-items-start gap-2">
              <i className="bi bi-exclamation-triangle mt-1" />
              <span>
                <strong>File already attached</strong>
                <p>
                  <strong>{rejectedNames.join(", ")}</strong> {rejectedNames.length === 1 ? "is" : "are"} already
                  attached under {otherSectionLabel}. The same file can't be attached to both sections. Rename the file
                  if it is a different document.
                </p>
              </span>
            </div>
            <div className="d-flex justify-content-end gap-2 mt-2">
              <Button
                variant="outline-primary"
                onClick={() => setRejectedNames([])}
              >
                Dismiss
              </Button>
            </div>
          </Alert>
        )}

        <div className="comp-details-form-row">
          <label>{label}</label>
          <div className="comp-details-edit-input">
            <AttachmentCarousel
              slides={mergedSlides}
              showPreview={true}
              onFileSelect={handleFileSelect}
              onFileRemove={handleSlideRemove}
              allowUpload={true}
              allowDelete={true}
              variant="comp-carousel-modal"
              maxPreviews={MAX_ATTACHMENT_PREVIEWS}
            />
          </div>
        </div>
      </fieldset>
    );
  },
);

EnforcementActionAttachmentSection.displayName = "EnforcementActionAttachmentSection";

const NAMES_KEY_SEPARATOR = "\u0000";

// joins names into a single string so effects can depend on the names' content rather than array identity
function toNamesKey(names: string[]): string {
  return names.join(NAMES_KEY_SEPARATOR);
}

function fromNamesKey(key: string): string[] {
  return key ? key.split(NAMES_KEY_SEPARATOR) : [];
}

// default section filter: the section owns every attachment on the EA
function includeAllAttachments(): boolean {
  return true;
}

// merge new files into the list, replacing any already present by name
function mergeNewFiles(existing: File[], incoming: File[]): File[] {
  const incomingNames = new Set(incoming.map((f) => f.name));
  return [...existing.filter((f) => !incomingNames.has(f.name)), ...incoming];
}
