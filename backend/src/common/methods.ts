import { formatPhoneNumber } from "react-phone-number-input/input";
import { Role, adminRoles } from "../enum/role.enum";
import { UUID } from "node:crypto";
import { toDate, toZonedTime, format } from "date-fns-tz";
import { logger } from "./logger.config";

export const formatDate = (input: string | undefined): string => {
  if (!input) {
    return "";
  }

  try {
    const parsedDate = Date.parse(input);

    if (isNaN(parsedDate)) {
      throw new Error("Invalid date format");
    }

    return format(parsedDate, "yyyy-MM-dd");
  } catch (error) {
    logger.error("Error formatting date", error instanceof Error ? error.stack : error);
    return "";
  }
};

export const formatTime = (input: string | undefined, tz?: string): string => {
  if (!input) {
    return "";
  }

  const parsedDate = new Date(input);

  if (tz) {
    const utcDate = toDate(parsedDate, { timeZone: "UTC" });
    const zonedDate = toZonedTime(utcDate, tz);
    return format(zonedDate, "HH:mm", { timeZone: tz });
  }

  return format(parsedDate, "HH:mm");
};

export const formatDateTime = (input: string | undefined): string => {
  if (!input) {
    return "";
  }

  return format(Date.parse(input), "yyyy-MM-dd HH:mm:ss");
};

export const formatDateInTimeZone = (input: string | undefined, tz: string): string => {
  if (!input) {
    return "";
  }

  const parsedDate = new Date(input);
  const utcDate = toDate(parsedDate, { timeZone: "UTC" });
  const zonedDate = toZonedTime(utcDate, tz);
  return format(zonedDate, "yyyy-MM-dd", { timeZone: tz });
};

//--
//-- attempt to format a phone number using the 10 digit NA format
//-- if the number can't be formatted return the value provided
//--
export const formatPhonenumber = (input: string): string => {
  //Exit early if nothing passed in
  if (!input) {
    return;
  }
  //-- check the incoming phone number to see if its been formatted
  //-- correctly. Expecting input to be formatted as: +12505551234
  //-- if this is correct format the number and return it
  if (input.match(/\+1\d{7,10}/g)) {
    return formatPhoneNumber(input);
  }

  //-- if the number isn't in the correct format try and fix the formatting
  //-- by sanitizing the number and adding the +1 prefix
  const sanitized = input.replace(/\D/g, "");
  if (sanitized.length <= 10) {
    const padded = `+1${sanitized.padStart(10, "0")}`;

    return formatPhoneNumber(padded);
  }

  //-- we can't format the input into the format needed
  //-- return the phone number as its stored
  return input;
};

//--
//-- format a Canadian postal code as A1A 1A1: uppercase, drop anything
//-- that isn't a letter or digit, and insert the space after the third character
//-- matches formatPostalCode on the frontend (frontend/src/app/common/postal-code.ts)
//--
export const formatPostalCode = (input?: string | null): string => {
  const compact = (input ?? "").replaceAll(/[^a-z0-9]/gi, "").toUpperCase();
  return compact.length > 3 ? `${compact.slice(0, 3)} ${compact.slice(3)}` : compact;
};

export const getFileType = (input: string): string => {
  const extension = getFileExtension(input);
  return mapExtensiontoFileType(extension);
};

export const getFileExtension = (input: string): string => {
  return input
    .substring(input.lastIndexOf(".") + 1)
    .toLowerCase()
    .trim();
};

export const mapExtensiontoFileType = (input: string): string => {
  if (["bmp", "gif", "heif", "heic", "jpg", "jpeg", "png", "psd", "svg", "tif", "tiff"].includes(input)) {
    return "Image";
  }
  if (["doc", "docx", "md", "odt", "pdf", "ppt", "rtf", "txt", "xls", "xlsx"].includes(input)) {
    return "Document";
  }
  if (["flac", "mp3", "aac", "ogg", "wma", "wav", "wave"].includes(input)) {
    return "Audio";
  }
  if (["avi", "flv", "mov", "mp4"].includes(input)) {
    return "Video";
  }
  if (["7z", "jar", "rar", "zip"].includes(input)) {
    return "Archive";
  }
  if (["eml", "msg", "ost", "pst"].includes(input)) {
    return "Email";
  }
  return "Unknown";
};

export const getAgenciesFromRoles = (roles: string[]): string[] => {
  const roleToAgencyMap = {
    [Role.COS]: "COS",
    [Role.CEEB]: "EPO",
    [Role.NROS]: "NROS",
    [Role.MINES]: "MINES",
    [Role.PARKS]: "PARKS",
    [Role.SECTOR]: "NRS",
    [Role.FCBC]: "FCBC",
    [Role.WEB]: "WEB",
    [Role.BCCEA]: "BCCEA",
    [Role.ECCC]: "ECCC",
    [Role.DFO]: "DFO",
    [Role.POL]: "POL",
  };

  return Object.keys(roleToAgencyMap)
    .filter((role) => roles.includes(role))
    .map((role) => roleToAgencyMap[role]);
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: unknown): value is UUID => typeof value === "string" && UUID_PATTERN.test(value);

// strip provider suffix (eg @idir)
export const normalizeGuid = (guid: string): string => {
  return guid
    ?.replace(/@.{0,255}$/, "")
    .replaceAll("-", "")
    .toUpperCase();
};

export const hasAgencyAccess = (roles: string[], agencyCodes: string[]): boolean => {
  if (roles.includes(Role.GLOBAL_ADMINISTRATOR)) {
    return true;
  }
  const allowedAgencies = new Set([...getAgenciesFromRoles(roles), "NRS"]);
  return agencyCodes.every((agencyCode) => allowedAgencies.has(agencyCode));
};

export const hasAssignableRoles = (roles: Array<{ name: string }>, agencyCode: string): boolean => {
  const roleNames = roles.map((role) => role.name);
  const agencies = getAgenciesFromRoles(roleNames);
  return (
    !adminRoles.some((role) => roleNames.includes(role)) &&
    agencies.length <= 1 &&
    agencies.every((agency) => agency === agencyCode)
  );
};

export function asUUID(value: string): UUID {
  return value as UUID;
}
