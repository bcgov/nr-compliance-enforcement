import { Exhibit, ExhibitFilters, Task } from "@/generated/graphql";
import { format } from "date-fns";
import { formatPhoneNumber } from "react-phone-number-input";
import { graphqlRequest } from "@/app/graphql/client";
import { getPropertyTypeLabel } from "@/app/types/app/investigation/exhibits";
import { SEARCH_EXHIBITS_BY_INVESTIGATION } from "@/app/components/containers/investigations/details/investigation-exhibits/exhibit-queries";
import { getSeizedFrom } from "@common/exhibit-party";
import { escapeCsvCell } from "@common/methods";
import { Attachment, getDisplayFilename, getExportFilename } from "@common/attachment-utils";
import { formatDateObjectAsString, parseUTCDateToLocal, parseUTCTimestampToLocal } from "@common/date-utils";
import { BaseCodeTable } from "@apptypes/app/code-tables/base-code-table";
import { AppUser } from "@apptypes/app/app_user/app_user";
import { FileWithPresignedUrl } from "@store/reducers/bulk-download";

export interface AttachmentsExport {
  attachments: Attachment[];
  ledgerFile: FileWithPresignedUrl;
}

// A code table entry mapped to a label/value pair, as returned by the code table selectors
export type CodeTableOption = { label: string; value: BaseCodeTable[string] };

// Joins folder names into a zip path, skipping any that are empty
const joinFolders = (...folders: Array<string | undefined>): string | undefined =>
  folders.filter(Boolean).join("/") || undefined;

// Builds the renamed attachments (in a folder per file type) and the CSV ledger for an investigation attachments export.
// The caller owns the ledger's object URL.
export const buildAttachmentsExport = (
  attachments: Attachment[],
  tasks: Task[],
  investigationName: string | null | undefined,
  investigationGuid: string,
  rootFolder?: string,
): AttachmentsExport => {
  const headers = [
    "File type",
    "ID",
    "Description",
    "Title",
    "Date",
    "Taken By",
    "Uploaded By",
    "Location",
    "Task",
    "File Name",
  ];

  const sorted = [...attachments].sort(
    (a, b) => (Number.parseInt(a.sequenceNumber ?? "0") || 0) - (Number.parseInt(b.sequenceNumber ?? "0") || 0),
  );

  const rows = sorted.map((a: Attachment) => {
    const task = a.taskId ? tasks.find((t) => t.taskIdentifier === a.taskId) : undefined;
    return [
      a.fileType,
      a.sequenceNumber,
      a.description,
      a.title,
      a.date ? formatDateObjectAsString(parseUTCDateToLocal(a.date), { format: "date" }) : "",
      a.takenByName ?? "",
      a.uploadedByName ?? "",
      a.location,
      task ? `Task ${task.taskNumber}` : "",
      getDisplayFilename(a.name),
    ]
      .map((v) => escapeCsvCell(v ?? ""))
      .join(",");
  });

  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const csvUrl = URL.createObjectURL(blob);
  // Local date, matching the other files in the export
  const today = format(new Date(), "yyyy-MM-dd");
  const ledgerFolder = joinFolders(rootFolder);
  const ledgerFile: FileWithPresignedUrl = {
    id: undefined,
    name: `Investigation ${investigationName || investigationGuid} ${today}.csv`,
    size: blob.size,
    url: csvUrl,
    ...(ledgerFolder ? { folder: ledgerFolder } : {}),
  };

  const attachmentsWithFolder = sorted.map((a) => ({
    ...a,
    name: getExportFilename(a),
    folder: joinFolders(rootFolder, a.fileType ? `${a.fileType}s` : undefined),
  }));

  return { attachments: attachmentsWithFolder, ledgerFile };
};

// Sorts tasks by task number for the tasks export, so the ledger and task PDFs are in the same order
export const sortTasksByNumber = (tasks: Task[]): Task[] =>
  [...tasks].sort((a, b) => (a.taskNumber ?? 0) - (b.taskNumber ?? 0));

// Builds the CSV ledger for an investigation tasks export
export const buildTasksLedgerCsv = (
  sortedTasks: Task[],
  taskCategories: CodeTableOption[],
  taskStatuses: CodeTableOption[],
  officers: AppUser[] | null,
): string => {
  const headers = ["Task #", "Category", "Subject", "Status", "Officer assigned", "Due date", "Last updated"];

  const rows = sortedTasks.map((t) => {
    const category = taskCategories.find((c) => c.value === t.taskCategoryTypeCode)?.label ?? "";
    const status = taskStatuses.find((s) => s.value === t.taskStatusCode)?.label ?? "";
    const officer = officers?.find((o) => o.app_user_guid === t.assignedUserIdentifier);
    const officerName = officer ? `${officer.last_name}, ${officer.first_name}` : "";

    return [
      `Task ${t.taskNumber ?? ""}`,
      category,
      t.subject ?? "",
      status,
      officerName,
      formatDateObjectAsString(parseUTCTimestampToLocal(t.dueDate ?? undefined), { format: "date" }),
      formatDateObjectAsString(parseUTCTimestampToLocal(t.updatedDate ?? t.createdDate ?? undefined), {
        format: "dateTime",
      }),
    ]
      .map((v) => escapeCsvCell(v ?? ""))
      .join(",");
  });

  return [headers.join(","), ...rows].join("\n");
};

// Fetches every exhibit matching the filters, a page at a time
export const fetchAllExhibits = async (filters: ExhibitFilters): Promise<Exhibit[]> => {
  const pageSize = 500;
  let page = 1;
  let totalPages = 1;
  const all: Exhibit[] = [];

  while (page <= totalPages) {
    const resp = await graphqlRequest(SEARCH_EXHIBITS_BY_INVESTIGATION, {
      page,
      pageSize,
      filters,
    });

    const result = resp?.searchExhibitsByInvestigation;
    const items: Exhibit[] = result?.items ?? [];
    const pageInfo = result?.pageInfo;
    totalPages = pageInfo?.totalPages ?? 1;
    all.push(...items);

    if (items.length === 0) break;
    page += 1;
  }

  return all;
};

// Builds the CSV ledger for an investigation exhibits export
export const buildExhibitsLedgerCsv = (exhibits: Exhibit[], tasks: Task[], officers: AppUser[] | null): string => {
  const headers = [
    "Exhibit number",
    "Property type",
    "Item description",
    "Quantity",
    "Officer",
    "Date of intake",
    "Time of intake",
    "Location of intake",
    "Property tag number",
    "Party",
    "Seized from first name",
    "Seized from last name",
    "Seized from address",
    "Seized from phone number",
    "Task",
  ];

  const getOfficerName = (officerGuid: string): string => {
    const officer = officers?.find((o) => o.app_user_guid === officerGuid);
    return officer ? `${officer.last_name}, ${officer.first_name}` : "";
  };

  const getTaskLabel = (taskGuid: string): string => {
    const taskNumber = tasks.find((t) => t.taskIdentifier === taskGuid)?.taskNumber;
    return taskNumber ? `Task ${taskNumber}` : "";
  };

  const rows = exhibits.map((exhibit) => {
    const seizedFrom = getSeizedFrom(exhibit);
    return [
      exhibit.exhibitDisplayNumber ?? "-",
      getPropertyTypeLabel(exhibit.propertyType),
      exhibit.description ?? "",
      exhibit.quantity == null ? "" : String(exhibit.quantity),
      getOfficerName(exhibit.collectedAppUserGuidRef ?? ""),
      formatDateObjectAsString(parseUTCDateToLocal(exhibit.intakeDate, exhibit.intakeTime), { format: "date" }) ?? "",
      formatDateObjectAsString(parseUTCDateToLocal(exhibit.intakeDate, exhibit.intakeTime), { format: "time" }) ?? "",
      exhibit.locationOfIntake ?? "",
      exhibit.propertyTagNumber ?? "",
      seizedFrom?.name ?? "",
      seizedFrom?.firstName ?? "",
      seizedFrom?.lastName ?? "",
      seizedFrom?.address ?? "",
      formatPhoneNumber(seizedFrom?.phoneNumber ?? ""),
      getTaskLabel(exhibit.taskGuid ?? ""),
    ]
      .map((v) => escapeCsvCell(v ?? ""))
      .join(",");
  });

  return [headers.join(","), ...rows].join("\n");
};
