import { EmailReference } from "../email_reference/entities/email_reference.entity";
import { NewComplaintEmailDetail } from "../../email_templates/new_chefs_complaint";

export interface NewComplaintNotification {
  complaintId: string;
  complaintType: string;
  agencyCode: string;
  communityCode?: string;
  parkGuid?: string;
  submission: Record<string, any>;
}

export const COMPLAINT_TYPE_DESCRIPTIONS: Record<string, string> = {
  HWCR: "Human wildlife conflict",
  ERS: "Enforcement",
  GIR: "General incident",
};

// Picks who gets a new complaint notification from the agency's email references:
// the agency-wide addresses plus the ones for the complaint's zone.
export const selectNewComplaintRecipients = (emailReferences: EmailReference[], zoneCode?: string): string[] => {
  const references = emailReferences.filter(
    (ref) => !ref.geo_organization_unit_code || ref.geo_organization_unit_code === zoneCode,
  );

  const addresses = references.map((ref) => ref.email_address?.trim()).filter(Boolean);
  return Array.from(new Set(addresses));
};

const toDisplayValue = (value: unknown): string => {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  if (typeof value === "string") {
    return value.trim();
  }
  if (typeof value === "number" || typeof value === "bigint") {
    return value.toString();
  }
  // e.g. a multi-select field: list the selected values
  if (Array.isArray(value)) {
    return value.map(toDisplayValue).filter(Boolean).join(", ");
  }
  return JSON.stringify(value);
};

// Builds the labelled details listed in the email, skipping anything that wasn't filled in.
export const buildNewComplaintDetails = (
  notification: NewComplaintNotification,
  communityName?: string,
  parkName?: string,
): NewComplaintEmailDetail[] => {
  const { submission, complaintType } = notification;

  const coordinates =
    submission.address_coordinates_lat && submission.address_coordinates_long
      ? `${submission.address_coordinates_lat}, ${submission.address_coordinates_long}`
      : "";

  const details: [string, unknown][] = [
    ["Complaint type", COMPLAINT_TYPE_DESCRIPTIONS[complaintType] ?? complaintType],
    ["Violation type", submission.violation_type],
    ["Nature of complaint", submission.nature_of_complaint],
    ["Species", submission.species],
    ["General incident type", submission.call_type_gir],
    ["Violation in progress", submission.violation_in_progress],
    ["Violation observed", submission.observe_violation],
    ["Incident date/time", submission.incident_datetime],
    ["Date/time reported", submission.created_by_datetime],
    ["Community", communityName || submission.cos_area_community],
    ["Park", parkName],
    ["Address", submission.address],
    ["Location description", submission.cos_location_description],
    ["Coordinates (lat, long)", coordinates],
    ["Call details", submission.cos_call_details],
    ["Suspect and witness details", submission.suspect_details],
    ["Caller name", submission.cos_caller_name],
    ["Caller email", submission.cos_caller_email],
    ["Caller primary phone", submission.cos_primary_phone],
    ["Caller alternate phone", submission.cos_alt_phone],
    ["Caller address", submission.caller_address],
  ];

  return details.map(([label, value]) => ({ label, value: toDisplayValue(value) })).filter((detail) => detail.value);
};

// Link to the complaint in NatSuite, when the frontend URL is configured.
export const buildComplaintUrl = (complaintType: string, complaintId: string): string | undefined => {
  let baseUrl = process.env.NATSUITE_URL ?? "";
  while (baseUrl.endsWith("/")) {
    baseUrl = baseUrl.slice(0, -1);
  }
  return baseUrl ? `${baseUrl}/complaint/${complaintType}/${complaintId}` : undefined;
};

// A file attached to the CHEFS submission
export interface NewComplaintAttachment {
  id: string;
  name: string;
  size: number;
}

const DEFAULT_ATTACHMENT_LIMIT_MB = 25;

export const getAttachmentLimitBytes = (): number => {
  const configured = Number(process.env.CHEFS_EMAIL_ATTACHMENT_LIMIT_MB);
  const limitMb = Number.isFinite(configured) && configured >= 0 ? configured : DEFAULT_ATTACHMENT_LIMIT_MB;
  return limitMb * 1024 * 1024;
};

export const planAttachments = (
  attachments: NewComplaintAttachment[],
  limitBytes: number,
): { toAttach: NewComplaintAttachment[]; tooLarge: NewComplaintAttachment[] } => {
  const toAttach: NewComplaintAttachment[] = [];
  const tooLarge: NewComplaintAttachment[] = [];
  let totalBytes = 0;

  for (const attachment of attachments) {
    const size = Number(attachment.size) || 0;
    if (totalBytes + size <= limitBytes) {
      toAttach.push(attachment);
      totalBytes += size;
    } else {
      tooLarge.push(attachment);
    }
  }

  return { toAttach, tooLarge };
};

export const formatFileSize = (bytes: number): string => {
  if (!bytes) {
    return "0 KB";
  }
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const AGENCIES_RECEIVING_ATTACHMENTS = new Set(["NROS"]);

export const shouldEmailAttachments = (agencyCode: string): boolean => AGENCIES_RECEIVING_ATTACHMENTS.has(agencyCode);

// NROS forward these emails to FrontCounter BC, who don't use NatSuite, so the complaint isn't linked.
const AGENCIES_WITHOUT_COMPLAINT_LINK = new Set(["NROS"]);

export const shouldLinkToComplaint = (agencyCode: string): boolean => !AGENCIES_WITHOUT_COMPLAINT_LINK.has(agencyCode);

// Human wildlife conflict reports from the online form go to the ECC instead of NatSuite.
// ECC_EMAIL can list several addresses, separated by commas.
export const getEccRecipients = (): string[] => {
  const addresses = (process.env.ECC_EMAIL ?? "").split(",").map((address) => address.trim());
  return Array.from(new Set(addresses.filter(Boolean)));
};
