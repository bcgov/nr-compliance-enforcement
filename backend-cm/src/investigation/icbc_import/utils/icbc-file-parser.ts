import { GraphQLError } from "graphql";
import { toDate, toDateString } from "../../../common/custom_scalars";
import { TICKET_NUMBER_FORMAT } from "../../enforcement_action/enforcement_action.constants";
import { ICBC_FILE_INVALID_MESSAGE } from "../icbc_import.constants";

export interface IcbcRecord {
  ticketNumber: string;
  contraventionNumber: number;
  agencyCode: string;
  statusCode: string;
  fineAmount: number;
  outstandingAmount: number;
  paymentDate: string | null;
}

export interface IcbcLine {
  lineNumber: number;
  record: IcbcRecord | null;
}

export interface ParsedIcbcFile {
  reportDate: string;
  lines: IcbcLine[];
}

const RECORD_LENGTH = 162;
const RECORD_WITH_PAYMENT_DATE_LENGTH = 172;
const CONTRAVENTION_NUMBER_FORMAT = /^[1-3]$/;
const STATUS_CODE_FORMAT = /^[A-Z]{2}[A-Z ]$/;
const AMOUNT_FORMAT = /^[ -]\d{7}\.\d{2}$/;

const isDate = (value: string): boolean => {
  const date = toDate(value);
  return !Number.isNaN(date.getTime()) && toDateString(date) === value;
};

const parseRecord = (line: string): IcbcRecord | null => {
  if (line.length !== RECORD_LENGTH && line.length !== RECORD_WITH_PAYMENT_DATE_LENGTH) {
    return null;
  }

  const ticketNumber = line.slice(0, 10);
  const contraventionNumber = line.slice(10, 11);
  const statusCode = line.slice(108, 111);
  const fineAmount = line.slice(111, 122);
  const outstandingAmount = line.slice(122, 133);
  const paymentDate = line.length === RECORD_WITH_PAYMENT_DATE_LENGTH ? line.slice(162, 172) : null;

  if (
    !TICKET_NUMBER_FORMAT.test(ticketNumber) ||
    !CONTRAVENTION_NUMBER_FORMAT.test(contraventionNumber) ||
    !STATUS_CODE_FORMAT.test(statusCode) ||
    !AMOUNT_FORMAT.test(fineAmount) ||
    !AMOUNT_FORMAT.test(outstandingAmount) ||
    (paymentDate !== null && !isDate(paymentDate))
  ) {
    return null;
  }

  return {
    ticketNumber,
    contraventionNumber: Number(contraventionNumber),
    agencyCode: line.slice(105, 108),
    statusCode: statusCode.trimEnd(),
    fineAmount: Number(fineAmount),
    outstandingAmount: Number(outstandingAmount),
    paymentDate,
  };
};

export const parseIcbcFile = (fileContent: string): ParsedIcbcFile => {
  const fileLines = fileContent.split(/\r?\n/);
  while (fileLines.length > 0 && fileLines.at(-1).trim() === "") {
    fileLines.pop();
  }

  const reportDate = (fileLines[0] ?? "").slice(0, 10);
  if (!isDate(reportDate) || fileLines.length < 2) {
    throw new GraphQLError(ICBC_FILE_INVALID_MESSAGE, {});
  }

  return {
    reportDate,
    lines: fileLines.slice(1).map((line, index) => ({ lineNumber: index + 2, record: parseRecord(line) })),
  };
};
