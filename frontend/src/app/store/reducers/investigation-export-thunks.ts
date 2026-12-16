//-- helpers for exportEntireInvestigation

import {
  Attachment,
  fetchAttachmentsWithMetadata,
  prepareInvestigationAttachments,
} from "@/app/common/attachment-utils";
import {
  describeError,
  downloadPdf,
  getUniqueFileName,
  mapWithLimit,
  requestPdf,
  requestPdfZipFile,
  toCsvBlob,
  toErrorNoteZipFile,
  toErrorPlaceholderZipFile,
  toFileNamePart,
  toZipFile,
} from "@/app/common/export-utils";
import {
  buildAttachmentsExport,
  buildExhibitsLedgerCsv,
  buildTasksLedgerCsv,
  CodeTableOption,
  fetchAllExhibits,
  sortTasksByNumber,
} from "@/app/common/investigation-export-utils";
import { getPartyName } from "@/app/common/party-name";
import { ToggleError } from "@/app/common/toast";
import AttachmentEnum from "@/app/constants/attachment-enum";
import { SORT_TYPES } from "@/app/constants/sort-direction";
import {
  bulkDownload,
  BulkDownloadProgressCallback,
  FileWithPresignedUrl,
  resetBulkDownload,
  selectIsBulkDownloadInProgress,
  setBulkDownloadInProgress,
} from "@/app/store/reducers/bulk-download";
import { selectTaskCategory, selectTaskStatus } from "@/app/store/reducers/code-table-selectors";
import { selectOfficers } from "@/app/store/reducers/officer";
import { AppThunk, RootState } from "@/app/store/store";
import { ExportTaskInput } from "@/app/types/api-params/export-task-input";
import { AppUser } from "@/app/types/app/app_user/app_user";
import { COMSObject } from "@/app/types/coms/object";
import { InvestigationExportSection } from "@/app/types/exports/investigation-export-section";
import { InvestigationReportSection } from "@/app/types/exports/investigation-report-section";
import { InvestigationParty, Task } from "@/generated/graphql";
import { Action, ThunkAction } from "@reduxjs/toolkit";
import { format } from "date-fns";

// How many PDFs are requested at once, so a large investigation doesn't flood the document service
const PDF_REQUEST_CONCURRENCY = 4;

// Fetches the investigation's attachments for the export. A failure is returned rather than thrown, so the
// sections that use attachments can carry on with a note saying what's missing
const fetchExportAttachments = async (
  investigationGuid: string,
): Promise<{ allAttachments: Attachment[]; attachmentsUnavailableReason: string | null }> => {
  try {
    const allAttachments = await fetchAttachmentsWithMetadata(investigationGuid);
    return { allAttachments, attachmentsUnavailableReason: null };
  } catch (error) {
    console.error("Failed to fetch investigation attachments for export:", error);
    return { allAttachments: [], attachmentsUnavailableReason: describeError(error) };
  }
};

// Note zipped into a section's folder when attachment storage couldn't be reached during the export
const toAttachmentsUnavailableNote = (
  name: string,
  folder: string,
  explanation: string,
  reason: string,
  objectUrlsToRevoke: string[],
): FileWithPresignedUrl =>
  toErrorNoteZipFile(
    name,
    folder,
    `${explanation}\n\nError: ${reason}\nTimestamp: ${new Date().toISOString()}\n`,
    objectUrlsToRevoke,
  );

// Number of documents the export generates before zipping, for the progress toast
const countDocumentsToGenerate = (
  sections: InvestigationExportSection[],
  partyCount: number,
  taskCount: number,
): number => {
  let count = 0;
  if (sections.includes("contraventionsAndParties")) {
    count += 2;
  }
  if (sections.includes("partyProfiles")) {
    count += partyCount;
  }
  if (sections.includes("tasks")) {
    count += taskCount;
  }
  if (sections.includes("continuationReport")) {
    count += 1;
  }
  if (sections.includes("exhibits")) {
    count += 1;
  }
  return count;
};

// Requests one of the export's PDFs and reports it to the progress toast once it's done or replaced by a placeholder
const generateExportPdf = async (
  context: InvestigationExportContext,
  path: string,
  params: object,
  fileName: string,
  folder: string | undefined,
): Promise<FileWithPresignedUrl> => {
  const file = await requestPdfZipFile(path, params, fileName, folder, context.objectUrlsToRevoke);
  context.onDocumentGenerated();
  return file;
};

interface InvestigationExportContext {
  investigationGuid: string;
  investigationName: string | null | undefined;
  tasks: Task[];
  parties: InvestigationParty[];
  allAttachments: Attachment[];
  // Set when attachment storage couldn't be reached, so the sections that use attachments can say what's missing
  attachmentsUnavailableReason: string | null;
  officers: AppUser[] | null;
  taskCategories: CodeTableOption[];
  taskStatuses: CodeTableOption[];
  objectUrlsToRevoke: string[];
  // Called as each document finishes generating, for the progress toast
  onDocumentGenerated: () => void;
}

const buildAttachmentFiles = (
  context: InvestigationExportContext,
): { attachments: Attachment[]; files: FileWithPresignedUrl[] } => {
  const {
    investigationGuid,
    investigationName,
    tasks,
    parties,
    allAttachments,
    attachmentsUnavailableReason,
    officers,
    objectUrlsToRevoke,
  } = context;
  const folder = "Attachments";

  if (attachmentsUnavailableReason !== null) {
    const note = toAttachmentsUnavailableNote(
      "Attachments unavailable",
      folder,
      "Attachment storage couldn't be reached during this export, so no attachments or attachments ledger are included.",
      attachmentsUnavailableReason,
      objectUrlsToRevoke,
    );
    return { attachments: [], files: [note] };
  }

  const prepared = prepareInvestigationAttachments(allAttachments, tasks, parties, officers);
  const result = buildAttachmentsExport(prepared, tasks, investigationName, investigationGuid, folder);
  objectUrlsToRevoke.push(result.ledgerFile.url);

  return { attachments: result.attachments, files: [result.ledgerFile] };
};

const buildContraventionsAndPartiesFiles = async (
  context: InvestigationExportContext,
): Promise<FileWithPresignedUrl[]> => {
  const { investigationGuid, investigationName } = context;
  const folder = "Contraventions and Parties";

  // Exported separately rather than as one report with both sections
  const reports: Array<{ sections: InvestigationReportSection[]; reportName: string }> = [
    { sections: ["contraventions"], reportName: "Contraventions" },
    { sections: ["parties"], reportName: "Parties" },
  ];

  return Promise.all(
    reports.map(async ({ sections, reportName }) => {
      const params = generateExportInvestigationParams(
        investigationGuid,
        investigationName ?? "",
        sections,
        reportName,
      );
      return generateExportPdf(context, "export-investigation", params, params.fileName, folder);
    }),
  );
};

const buildPartyProfileFiles = async (context: InvestigationExportContext): Promise<FileWithPresignedUrl[]> => {
  const { investigationGuid, parties } = context;
  const folder = "Party Profiles";

  // Names are settled before the requests run so duplicates are numbered in party order
  const usedNames = new Set<string>();
  const requests = parties.map((party) => {
    const params = generateExportPartyParams(party.partyIdentifier, getPartyName(party), investigationGuid);
    return { params, fileName: getUniqueFileName(params.fileName, usedNames) };
  });

  return mapWithLimit(requests, PDF_REQUEST_CONCURRENCY, ({ params, fileName }) =>
    generateExportPdf(context, "export-party", params, fileName, folder),
  );
};

const buildTaskFiles = async (context: InvestigationExportContext): Promise<FileWithPresignedUrl[]> => {
  const {
    investigationGuid,
    investigationName,
    tasks,
    allAttachments,
    officers,
    taskCategories,
    taskStatuses,
    objectUrlsToRevoke,
    attachmentsUnavailableReason,
  } = context;
  const folder = "Tasks";

  const sortedTasks = sortTasksByNumber(tasks);

  const pdfFiles = await mapWithLimit(sortedTasks, PDF_REQUEST_CONCURRENCY, async (task) => {
    const attachments = getTaskAttachments(allAttachments, task.taskIdentifier);
    const exportTaskInput = generateExportTaskInputParams(
      investigationGuid,
      task.taskIdentifier,
      task.taskNumber ?? 0,
      attachments,
    );
    return generateExportPdf(context, "export-task", exportTaskInput, exportTaskInput.fileName, folder);
  });

  const csv = buildTasksLedgerCsv(sortedTasks, taskCategories, taskStatuses, officers);
  const today = format(new Date(), "yyyy-MM-dd");
  const csvFile = toZipFile(
    toCsvBlob(csv),
    `Investigation ${investigationName || investigationGuid} Tasks ${today}.csv`,
    folder,
    objectUrlsToRevoke,
  );

  // Without attachments the task PDFs can't list them, so say so alongside them
  const noteFiles =
    attachmentsUnavailableReason === null
      ? []
      : [
          toAttachmentsUnavailableNote(
            "Task attachments unavailable",
            folder,
            "Attachment storage couldn't be reached during this export, so the task PDFs in this folder don't list their attachments.",
            attachmentsUnavailableReason,
            objectUrlsToRevoke,
          ),
        ];

  return [csvFile, ...noteFiles, ...pdfFiles];
};

const buildContinuationReportFile = async (context: InvestigationExportContext): Promise<FileWithPresignedUrl> => {
  const params = generateExportContinuationReportParams(context.investigationGuid);

  return generateExportPdf(context, "export-continuation-report", params, params.fileName, undefined);
};

const buildExhibitsLedgerFile = async (context: InvestigationExportContext): Promise<FileWithPresignedUrl> => {
  const { investigationGuid, investigationName, tasks, officers, objectUrlsToRevoke, onDocumentGenerated } = context;

  // Local date, matching the other files in the export
  const today = format(new Date(), "yyyy-MM-dd");
  const fileName = `Investigation ${investigationName || investigationGuid} Exhibits ${today}.csv`;

  try {
    // Every exhibit, in the exhibits tab's default order
    const exhibits = await fetchAllExhibits({ investigationGuid, sortBy: "exhibitNumber", sortOrder: SORT_TYPES.ASC });
    const csv = buildExhibitsLedgerCsv(exhibits, tasks, officers);

    return toZipFile(toCsvBlob(csv), fileName, undefined, objectUrlsToRevoke);
  } catch (error) {
    // A placeholder rather than a thrown error, so the files already generated are still exported
    console.error(`Failed to generate ${fileName}:`, error);
    return toErrorPlaceholderZipFile(fileName, undefined, error, objectUrlsToRevoke);
  } finally {
    onDocumentGenerated();
  }
};

//--
//-- exports the selected sections of an investigation as a single zip
//--
export const exportEntireInvestigation =
  (
    investigationGuid: string,
    investigationName: string | null | undefined,
    tasks: Task[],
    parties: InvestigationParty[],
    sections: InvestigationExportSection[],
    onProgress?: BulkDownloadProgressCallback,
  ): AppThunk<Promise<void>> =>
  async (dispatch, getState) => {
    // Checked before generating any PDFs, matching bulkDownload's check, so the work isn't done only to be rejected
    if (selectIsBulkDownloadInProgress(getState())) {
      ToggleError("A download is already in progress. Please wait.");
      return;
    }

    // Reserved for the whole export, not only the zip, so no other download can start while the PDFs generate,
    // even if the user leaves the investigation and comes back
    dispatch(setBulkDownloadInProgress({ isInProgress: true, downloadId: investigationGuid }));

    const objectUrlsToRevoke: string[] = [];

    try {
      const state = getState();
      const includeAttachments = sections.includes("attachments");
      const includeTasks = sections.includes("tasks");

      // Attachments are fetched once and shared by the attachments and tasks sections
      const { allAttachments, attachmentsUnavailableReason } =
        includeAttachments || includeTasks
          ? await fetchExportAttachments(investigationGuid)
          : { allAttachments: [], attachmentsUnavailableReason: null };

      // Reports each generated document, so the toast shows progress before the zip starts
      const documentCount = countDocumentsToGenerate(sections, parties.length, tasks.length);
      let documentsGenerated = 0;
      const onDocumentGenerated = () => {
        documentsGenerated++;
        onProgress?.({
          fileIndex: documentsGenerated - 1,
          fileCount: documentCount,
          overallPercent: 0,
          fileName: "",
          phase: "generating",
        });
      };

      const context: InvestigationExportContext = {
        investigationGuid,
        investigationName,
        tasks,
        parties,
        allAttachments,
        attachmentsUnavailableReason,
        officers: selectOfficers(state),
        taskCategories: selectTaskCategory(state),
        taskStatuses: selectTaskStatus(state),
        objectUrlsToRevoke,
        onDocumentGenerated,
      };

      const attachmentsToZip: Attachment[] = [];
      const files: FileWithPresignedUrl[] = [];

      if (includeAttachments) {
        const { attachments, files: attachmentFiles } = buildAttachmentFiles(context);
        attachmentsToZip.push(...attachments);
        files.push(...attachmentFiles);
      }
      if (sections.includes("contraventionsAndParties")) {
        files.push(...(await buildContraventionsAndPartiesFiles(context)));
      }
      if (sections.includes("partyProfiles")) {
        files.push(...(await buildPartyProfileFiles(context)));
      }
      if (includeTasks) {
        files.push(...(await buildTaskFiles(context)));
      }
      if (sections.includes("continuationReport")) {
        files.push(await buildContinuationReportFile(context));
      }
      if (sections.includes("exhibits")) {
        files.push(await buildExhibitsLedgerFile(context));
      }

      const zipFilename = `Investigation ${investigationName || investigationGuid}.zip`;

      await dispatch(
        bulkDownload(
          investigationGuid,
          attachmentsToZip,
          zipFilename,
          files,
          onProgress,
          AttachmentEnum.TASK_ATTACHMENT,
          true,
        ),
      );
    } finally {
      objectUrlsToRevoke.forEach((url) => URL.revokeObjectURL(url));
      // bulkDownload also clears this when the zip finishes; this covers a failure before the zip starts
      dispatch(resetBulkDownload());
    }
  };

export const generateExportTaskInputParams = (
  investigationGuid: string,
  taskId: string,
  taskNumber: number,
  attachments?: COMSObject[],
) => {
  const fileName = `T${taskNumber}_Task_Report_${format(new Date(), "yyMMdd")}.pdf`;
  const tz: string = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return { investigationGuid, taskId, fileName, tz, attachments } as ExportTaskInput;
};

export const generateExportContinuationReportParams = (investigationGuid: string) => {
  const fileName = `Continuation_Report_${format(new Date(), "yyMMdd")}.pdf`;
  const tz: string = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return { investigationGuid, fileName, tz };
};

export const generateExportPartyParams = (partyIdentifier: string, partyName: string, investigationGuid?: string) => {
  const fileName = `NatSuite_Party_${toFileNamePart(partyName)}_${format(new Date(), "yyMMdd")}.pdf`;
  const tz: string = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return { partyIdentifier, ...(investigationGuid ? { investigationGuid } : {}), fileName, tz };
};

export const generateExportInvestigationParams = (
  investigationGuid: string,
  investigationName: string,
  sections: InvestigationReportSection[],
  reportName: string,
) => {
  const fileName = `NatSuite_Investigation_${reportName}_${toFileNamePart(investigationName)}_${format(new Date(), "yyMMdd")}.pdf`;
  const tz: string = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return { investigationGuid, sections, fileName, tz };
};

// Attachments for a single task, newest first, as shown in the task export
const getTaskAttachments = (allAttachments: Attachment[], taskId: string): Attachment[] =>
  allAttachments
    .filter((a) => a.taskId === taskId)
    .sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime());

//--
//-- exports a task as a pdf document
//--
export const exportTask =
  (
    investigationId: string,
    taskId: string,
    taskNumber: number,
  ): ThunkAction<Promise<string | undefined>, RootState, unknown, Action<string>> =>
  async () => {
    try {
      const allAttachments = await fetchAttachmentsWithMetadata(investigationId);
      const attachments = getTaskAttachments(allAttachments, taskId);

      const exportTaskInput = generateExportTaskInputParams(investigationId, taskId, taskNumber, attachments);

      const data = await requestPdf("export-task", exportTaskInput);

      downloadPdf(data, exportTaskInput.fileName, "hidden-details-screen-export-task");

      return "success";
    } catch (error) {
      console.error("Error exporting task:", error);
      return "error";
    }
  };

export const exportParty =
  (
    partyIdentifier: string,
    partyName: string,
    investigationGuid?: string,
  ): ThunkAction<Promise<string | undefined>, RootState, unknown, Action<string>> =>
  async () => {
    try {
      const params = generateExportPartyParams(partyIdentifier, partyName, investigationGuid);

      const data = await requestPdf("export-party", params);

      downloadPdf(data, params.fileName, "hidden-export-party");

      return "success";
    } catch (error) {
      console.error("Error exporting party:", error);
      ToggleError("Unable to export party");
      return "error";
    }
  };
