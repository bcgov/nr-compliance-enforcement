//-- helpers for exportEntireInvestigation

import {
  Attachment,
  fetchAttachmentsWithMetadata,
  prepareInvestigationAttachments,
} from "@/app/common/attachment-utils";
import {
  downloadPdf,
  getUniqueFileName,
  mapWithLimit,
  requestPdf,
  requestPdfZipFile,
  toCsvBlob,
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
  selectIsBulkDownloadInProgress,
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

interface InvestigationExportContext {
  investigationGuid: string;
  investigationName: string | null | undefined;
  tasks: Task[];
  parties: InvestigationParty[];
  allAttachments: Attachment[];
  officers: AppUser[] | null;
  taskCategories: CodeTableOption[];
  taskStatuses: CodeTableOption[];
  objectUrlsToRevoke: string[];
}

const buildAttachmentFiles = (
  context: InvestigationExportContext,
): { attachments: Attachment[]; ledgerFile: FileWithPresignedUrl } => {
  const { investigationGuid, investigationName, tasks, parties, allAttachments, officers, objectUrlsToRevoke } =
    context;

  const prepared = prepareInvestigationAttachments(allAttachments, tasks, parties, officers);
  const result = buildAttachmentsExport(prepared, tasks, investigationName, investigationGuid, "Attachments");
  objectUrlsToRevoke.push(result.ledgerFile.url);

  return result;
};

const buildContraventionsAndPartiesFiles = async (
  context: InvestigationExportContext,
): Promise<FileWithPresignedUrl[]> => {
  const { investigationGuid, investigationName, objectUrlsToRevoke } = context;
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
      return requestPdfZipFile("export-investigation", params, params.fileName, folder, objectUrlsToRevoke);
    }),
  );
};

const buildPartyProfileFiles = async (context: InvestigationExportContext): Promise<FileWithPresignedUrl[]> => {
  const { investigationGuid, parties, objectUrlsToRevoke } = context;
  const folder = "Party Profiles";

  // Names are settled before the requests run so duplicates are numbered in party order
  const usedNames = new Set<string>();
  const requests = parties.map((party) => {
    const params = generateExportPartyParams(party.partyIdentifier, getPartyName(party), investigationGuid);
    return { params, fileName: getUniqueFileName(params.fileName, usedNames) };
  });

  return mapWithLimit(requests, PDF_REQUEST_CONCURRENCY, ({ params, fileName }) =>
    requestPdfZipFile("export-party", params, fileName, folder, objectUrlsToRevoke),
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
    return requestPdfZipFile("export-task", exportTaskInput, exportTaskInput.fileName, folder, objectUrlsToRevoke);
  });

  const csv = buildTasksLedgerCsv(sortedTasks, taskCategories, taskStatuses, officers);
  const today = format(new Date(), "yyyy-MM-dd");
  const csvFile = toZipFile(
    toCsvBlob(csv),
    `Investigation ${investigationName || investigationGuid} Tasks ${today}.csv`,
    folder,
    objectUrlsToRevoke,
  );

  return [csvFile, ...pdfFiles];
};

const buildContinuationReportFile = async (context: InvestigationExportContext): Promise<FileWithPresignedUrl> => {
  const { investigationGuid, objectUrlsToRevoke } = context;

  const params = generateExportContinuationReportParams(investigationGuid);
  return requestPdfZipFile("export-continuation-report", params, params.fileName, undefined, objectUrlsToRevoke);
};

const buildExhibitsLedgerFile = async (context: InvestigationExportContext): Promise<FileWithPresignedUrl> => {
  const { investigationGuid, investigationName, tasks, officers, objectUrlsToRevoke } = context;

  // Every exhibit, in the exhibits tab's default order
  const exhibits = await fetchAllExhibits({ investigationGuid, sortBy: "exhibitNumber", sortOrder: SORT_TYPES.ASC });
  const csv = buildExhibitsLedgerCsv(exhibits, tasks, officers);
  // Local date, matching the other files in the export
  const today = format(new Date(), "yyyy-MM-dd");

  return toZipFile(
    toCsvBlob(csv),
    `Investigation ${investigationName || investigationGuid} Exhibits ${today}.csv`,
    undefined,
    objectUrlsToRevoke,
  );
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

    const objectUrlsToRevoke: string[] = [];

    try {
      const state = getState();
      const includeAttachments = sections.includes("attachments");
      const includeTasks = sections.includes("tasks");

      // Attachments are fetched once and shared by the attachments and tasks sections
      const allAttachments =
        includeAttachments || includeTasks ? await fetchAttachmentsWithMetadata(investigationGuid) : [];

      const context: InvestigationExportContext = {
        investigationGuid,
        investigationName,
        tasks,
        parties,
        allAttachments,
        officers: selectOfficers(state),
        taskCategories: selectTaskCategory(state),
        taskStatuses: selectTaskStatus(state),
        objectUrlsToRevoke,
      };

      const attachmentsToZip: Attachment[] = [];
      const files: FileWithPresignedUrl[] = [];

      if (includeAttachments) {
        const { attachments, ledgerFile } = buildAttachmentFiles(context);
        attachmentsToZip.push(...attachments);
        files.push(ledgerFile);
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
        ),
      );
    } finally {
      objectUrlsToRevoke.forEach((url) => URL.revokeObjectURL(url));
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
