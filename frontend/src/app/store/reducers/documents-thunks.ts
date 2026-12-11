import { Action, ThunkAction } from "@reduxjs/toolkit";
import { AppThunk, RootState } from "@store/store";
import config from "@/config";
import { format } from "date-fns";
import axios, { AxiosRequestConfig } from "axios";
import { AUTH_TOKEN, getUserAgency } from "@service/user-service";
import { AgencyType } from "@apptypes/app/agency-types";
import { COMSObject } from "@/app/types/coms/object";
import AttachmentEnum from "@/app/constants/attachment-enum";
import { getAttachments } from "@/app/store/reducers/attachments";
import { ExportTaskInput } from "@/app/types/api-params/export-task-input";
import { bulkDownload, BulkDownloadProgressCallback, FileWithPresignedUrl } from "@/app/store/reducers/bulk-download";
import {
  Attachment,
  fetchAttachmentsWithMetadata,
  prepareInvestigationAttachments,
} from "@/app/common/attachment-utils";
import { InvestigationParty, Task } from "@/generated/graphql";
import { AppUser } from "@apptypes/app/app_user/app_user";
import { selectOfficers } from "@/app/store/reducers/officer";
import { selectTaskCategory, selectTaskStatus } from "@/app/store/reducers/code-table-selectors";
import { getPartyName } from "@/app/common/party-name";
import { SORT_TYPES } from "@constants/sort-direction";
import { InvestigationExportSection } from "@/app/types/exports/investigation-export-section";
import {
  buildAttachmentsExport,
  buildExhibitsLedgerCsv,
  buildTasksLedgerCsv,
  CodeTableOption,
  fetchAllExhibits,
  sortTasksByNumber,
} from "@/app/common/investigation-export-utils";
import { ToggleError } from "@/app/common/toast";
import { InvestigationReportSection } from "@/app/types/exports/investigation-report-section";

export const generateExportComplaintInputParams = (
  id: string,
  type: string,
  dateLogged: Date,
  agency: string,
  complaintAttachments: COMSObject[],
  outcomeAttachments?: COMSObject[],
) => {
  let fileName = "";

  if (agency) {
    switch (agency) {
      case AgencyType.CEEB:
      case AgencyType.NROS:
      case AgencyType.MINES: {
        fileName = `${format(dateLogged, "yyyy-MM-dd")} Complaint ${id}.pdf`;
        break;
      }
      case AgencyType.COS:
      default: {
        let typeName = type;
        if (type === "ERS") {
          typeName = "EC";
        } else if (type === "HWCR") {
          typeName = "HWC";
        }
        fileName = `${typeName}_${id}_${format(dateLogged, "yyMMdd")}.pdf`;
        break;
      }
    }
  } else {
    // Can't find any agency information - use previous standard
    fileName = `Complaint-${id}-${type}-${format(dateLogged, "yyyy-MM-dd")}.pdf`;
  }

  const attachments = { complaintsAttachments: complaintAttachments, outcomeAttachments: outcomeAttachments };
  const tz: string = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const exportComplaintInput = { id, type, fileName, tz, attachments };
  return exportComplaintInput;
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

// Keeps a party name safe for a file name and the Content-Disposition header: no accents, and anything other
// than letters, digits and "-" becomes "_"
const toFileNamePart = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9-]+/g, "_")
    .replace(/^_|_$/g, "");

//-- this is a janky solution, but as of 2024 it is still the widly
//-- accepted solution to download a file from a service
const downloadPdf = (data: ArrayBuffer, fileName: string, elementId: string) => {
  const file = new Blob([data], { type: "application/pdf" });
  const fileURL = URL.createObjectURL(file);
  let link = document.createElement("a");
  link.id = elementId;
  link.href = fileURL;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
};

// Requests a PDF export from the document API and returns the PDF data
const requestPdf = async (path: string, params: object): Promise<ArrayBuffer> => {
  axios.defaults.headers.common["Authorization"] = `Bearer ${localStorage.getItem(AUTH_TOKEN)}`;

  const url = `${config.API_BASE_URL}/v1/document/${path}`;
  const response = await axios.post(url, params, { responseType: "arraybuffer" });

  return response.data;
};

// Attachments for a single task, newest first, as shown in the task export
const getTaskAttachments = (allAttachments: Attachment[], taskId: string): Attachment[] =>
  allAttachments
    .filter((a) => a.taskId === taskId)
    .sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime());

interface ComplaintPdfResult {
  data: ArrayBuffer;
  fileName: string;
}

const generateComplaintPdf = async (
  type: string,
  id: string,
  dateLogged: Date,
  agency: string,
  complainantAttachments: COMSObject[],
  outcomeAttachments: COMSObject[],
): Promise<ComplaintPdfResult> => {
  const axiosConfig: AxiosRequestConfig = {
    responseType: "arraybuffer",
  };

  axios.defaults.headers.common["Authorization"] = `Bearer ${localStorage.getItem(AUTH_TOKEN)}`;

  const exportComplaintInput = generateExportComplaintInputParams(
    id,
    type,
    dateLogged,
    agency,
    complainantAttachments,
    outcomeAttachments,
  );

  const url = `${config.API_BASE_URL}/v1/document/export-complaint`;
  const response = await axios.post(url, exportComplaintInput, axiosConfig);

  return {
    data: response.data,
    fileName: exportComplaintInput.fileName,
  };
};

//--
//-- exports a complaint as a pdf document
//--
export const exportComplaint =
  (
    type: string,
    id: string,
    dateLogged: Date,
    forAgency?: string,
  ): ThunkAction<Promise<string | undefined>, RootState, unknown, Action<string>> =>
  async (dispatch) => {
    const complainantAttachments = await dispatch(
      getAttachments(id, undefined, AttachmentEnum.COMPLAINT_ATTACHMENT, false),
    );
    const outcomeAttachments = await dispatch(getAttachments(id, undefined, AttachmentEnum.OUTCOME_ATTACHMENT, false));
    try {
      const agency = forAgency ?? getUserAgency();

      const { data, fileName } = await generateComplaintPdf(
        type,
        id,
        dateLogged,
        agency,
        complainantAttachments,
        outcomeAttachments,
      );

      downloadPdf(data, fileName, "hidden-details-screen-export-complaint");

      return "success";
    } catch (error) {
      console.error("Error exporting complaint:", error);
      return "error";
    }
  };

export const exportComplaintWithAttachments =
  (
    type: string,
    id: string,
    dateLogged: Date,
    complainantAttachments: COMSObject[],
    outcomeAttachments: COMSObject[],
    forAgency?: string,
    onProgress?: BulkDownloadProgressCallback,
  ): AppThunk<Promise<void>> =>
  async (dispatch) => {
    let pdfObjectUrl: string | undefined;

    try {
      const agency = forAgency ?? getUserAgency();

      const { data, fileName } = await generateComplaintPdf(
        type,
        id,
        dateLogged,
        agency,
        complainantAttachments,
        outcomeAttachments,
      );

      const pdfBlob = new Blob([data], { type: "application/pdf" });
      pdfObjectUrl = URL.createObjectURL(pdfBlob);

      const taggedComplainantAttachments: COMSObject[] = complainantAttachments.map((attachment) => ({
        ...attachment,
        folder: "Complainant attachments",
      }));

      const taggedOutcomeAttachments: COMSObject[] = outcomeAttachments.map((attachment) => ({
        ...attachment,
        folder: "Outcome attachments",
      }));

      const pdfFile: FileWithPresignedUrl = {
        id: undefined,
        name: fileName,
        size: pdfBlob.size,
        url: pdfObjectUrl,
      };

      const downloadId = id;
      const zipFilename = `Complaint_${id}.zip`;

      await dispatch(
        bulkDownload(
          downloadId,
          [...taggedComplainantAttachments, ...taggedOutcomeAttachments],
          zipFilename,
          [pdfFile],
          onProgress,
          AttachmentEnum.COMPLAINT_ATTACHMENT,
        ),
      );
    } catch (error) {
      console.error("Error exporting complaint with attachments:", error);
    } finally {
      if (pdfObjectUrl) {
        URL.revokeObjectURL(pdfObjectUrl);
      }
    }
  };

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

//--
//-- exports the list of tasks for an investigation as a zip containing a CSV
//-- of the task details and a folder with pdf exports of each task
//--
export const exportTasksList =
  (
    investigationGuid: string,
    investigationName: string | null | undefined,
    tasks: Array<{ taskIdentifier: string; taskNumber: number }>,
    csvContent: string,
    onProgress?: BulkDownloadProgressCallback,
  ): AppThunk<Promise<void>> =>
  async (dispatch) => {
    const objectUrlsToRevoke: string[] = [];

    try {
      const allAttachments = await fetchAttachmentsWithMetadata(investigationGuid);

      axios.defaults.headers.common["Authorization"] = `Bearer ${localStorage.getItem(AUTH_TOKEN)}`;

      const exportTaskUrl = `${config.API_BASE_URL}/v1/document/export-task`;

      const pdfFiles: FileWithPresignedUrl[] = await Promise.all(
        tasks.map(async ({ taskIdentifier, taskNumber }) => {
          const attachments = allAttachments
            .filter((a) => a.taskId === taskIdentifier)
            .sort((a, b) => new Date(b.date ?? 0).getTime() - new Date(a.date ?? 0).getTime());

          const exportTaskInput = generateExportTaskInputParams(
            investigationGuid,
            taskIdentifier,
            taskNumber,
            attachments,
          );
          const response = await axios.post(exportTaskUrl, exportTaskInput, { responseType: "arraybuffer" });

          const pdfBlob = new Blob([response.data], { type: "application/pdf" });
          const pdfUrl = URL.createObjectURL(pdfBlob);
          objectUrlsToRevoke.push(pdfUrl);

          return {
            id: undefined,
            name: exportTaskInput.fileName,
            size: pdfBlob.size,
            url: pdfUrl,
            folder: "Tasks",
          };
        }),
      );

      const csvBlob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const csvUrl = URL.createObjectURL(csvBlob);
      objectUrlsToRevoke.push(csvUrl);
      const today = format(new Date(), "yyyy-MM-dd");
      const safeName = investigationName || investigationGuid;
      const csvFile: FileWithPresignedUrl = {
        id: undefined,
        name: `Investigation ${safeName} Tasks ${today}.csv`,
        size: csvBlob.size,
        url: csvUrl,
      };

      const zipFilename = `Investigation_${safeName}_Tasks.zip`;

      await dispatch(bulkDownload(investigationGuid, [], zipFilename, [csvFile, ...pdfFiles], onProgress));
    } finally {
      objectUrlsToRevoke.forEach((url) => URL.revokeObjectURL(url));
    }
  };

//--
//-- exports a continuation report as a pdf document
//--
export const exportContinuationReport =
  (investigationGuid: string): ThunkAction<Promise<string | undefined>, RootState, unknown, Action<string>> =>
  async () => {
    try {
      const axiosConfig: AxiosRequestConfig = {
        responseType: "arraybuffer",
      };

      axios.defaults.headers.common["Authorization"] = `Bearer ${localStorage.getItem(AUTH_TOKEN)}`;

      const params = generateExportContinuationReportParams(investigationGuid);

      const url = `${config.API_BASE_URL}/v1/document/export-continuation-report`;

      const response = await axios.post(url, params, axiosConfig);

      downloadPdf(response.data, params.fileName, "hidden-export-continuation-report");

      return "success";
    } catch (error) {
      console.error("Error exporting continuation report:", error);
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

export const exportInvestigation =
  (
    investigationGuid: string,
    investigationName: string,
    sections: InvestigationReportSection[],
    reportName: string,
  ): ThunkAction<Promise<string | undefined>, RootState, unknown, Action<string>> =>
  async () => {
    try {
      const axiosConfig: AxiosRequestConfig = {
        responseType: "arraybuffer",
      };

      axios.defaults.headers.common["Authorization"] = `Bearer ${localStorage.getItem(AUTH_TOKEN)}`;

      const params = generateExportInvestigationParams(investigationGuid, investigationName, sections, reportName);

      const url = `${config.API_BASE_URL}/v1/document/export-investigation`;

      const response = await axios.post(url, params, axiosConfig);

      downloadPdf(response.data, params.fileName, "hidden-export-investigation");

      return "success";
    } catch (error) {
      console.error("Error exporting investigation:", error);
      ToggleError("Unable to export investigation");
      return "error";
    }
  };

//-- helpers for exportEntireInvestigation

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

const toPdfBlob = (data: ArrayBuffer): Blob => new Blob([data], { type: "application/pdf" });

const toCsvBlob = (csv: string): Blob => new Blob([csv], { type: "text/csv;charset=utf-8;" });

// Wraps generated content as a file for bulkDownload. Its object URL is added to objectUrlsToRevoke so the caller
// can revoke it once the zip is done
const toZipFile = (
  blob: Blob,
  name: string,
  folder: string | undefined,
  objectUrlsToRevoke: string[],
): FileWithPresignedUrl => {
  const url = URL.createObjectURL(blob);
  objectUrlsToRevoke.push(url);
  return { id: undefined, name, size: blob.size, url, ...(folder ? { folder } : {}) };
};

// Adds a number before the extension when a file name is already used, so files don't collide in the zip
const getUniqueFileName = (fileName: string, usedNames: Set<string>): string => {
  const extensionIndex = fileName.lastIndexOf(".");
  const baseName = extensionIndex > 0 ? fileName.slice(0, extensionIndex) : fileName;
  const extension = extensionIndex > 0 ? fileName.slice(extensionIndex) : "";

  let uniqueName = fileName;
  let copy = 2;
  while (usedNames.has(uniqueName)) {
    uniqueName = `${baseName} (${copy})${extension}`;
    copy++;
  }

  usedNames.add(uniqueName);
  return uniqueName;
};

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
      const data = await requestPdf("export-investigation", params);
      return toZipFile(toPdfBlob(data), params.fileName, folder, objectUrlsToRevoke);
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

  return Promise.all(
    requests.map(async ({ params, fileName }) => {
      const data = await requestPdf("export-party", params);
      return toZipFile(toPdfBlob(data), fileName, folder, objectUrlsToRevoke);
    }),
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

  const pdfFiles = await Promise.all(
    sortedTasks.map(async (task) => {
      const attachments = getTaskAttachments(allAttachments, task.taskIdentifier);
      const exportTaskInput = generateExportTaskInputParams(
        investigationGuid,
        task.taskIdentifier,
        task.taskNumber ?? 0,
        attachments,
      );
      const data = await requestPdf("export-task", exportTaskInput);
      return toZipFile(toPdfBlob(data), exportTaskInput.fileName, folder, objectUrlsToRevoke);
    }),
  );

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
  const data = await requestPdf("export-continuation-report", params);

  return toZipFile(toPdfBlob(data), params.fileName, undefined, objectUrlsToRevoke);
};

const buildExhibitsLedgerFile = async (context: InvestigationExportContext): Promise<FileWithPresignedUrl> => {
  const { investigationGuid, investigationName, tasks, officers, objectUrlsToRevoke } = context;

  // Every exhibit, in the exhibits tab's default order
  const exhibits = await fetchAllExhibits({ investigationGuid, sortBy: "exhibitNumber", sortOrder: SORT_TYPES.ASC });
  const csv = buildExhibitsLedgerCsv(exhibits, tasks, officers);
  const today = new Date().toISOString().split("T")[0];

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
