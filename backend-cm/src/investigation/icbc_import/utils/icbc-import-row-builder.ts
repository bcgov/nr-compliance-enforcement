import { toDate, toDateString } from "../../../common/custom_scalars";
import { Ticket } from "../../ticket/dto/ticket";
import { IcbcImportRow, IcbcImportWarning } from "../dto/icbc_import";
import {
  ICBC_IMPORT_RESULTS,
  ICBC_IMPORT_WARNINGS,
  ICBC_SUPPORTED_AGENCIES,
  ICBC_STATUS_TO_TICKET_MAPPING,
} from "../icbc_import.constants";
import { IcbcLine, IcbcRecord } from "./icbc-file-parser";

export interface IcbcTicketUpdate {
  ticketGuid: string;
  ticketOutcomeCode: string;
  paidAmount: number | null;
  paidDate: Date | null;
  fineAmount: number;
  outstandingAmount: number;
}

export interface IcbcImportRowChanges {
  row: IcbcImportRow;
  warnings: IcbcImportWarning[];
  ticketUpdate?: IcbcTicketUpdate;
}

const compareIcbcPayment = (record: IcbcRecord, ticket: Ticket) => {
  const icbcPaidDate = record.paymentDate;
  const icbcPaidAmount =
    icbcPaidDate === null ? null : Number((record.fineAmount - record.outstandingAmount).toFixed(2));
  const ticketPaidAmount = ticket.paidAmount == null ? null : Number(ticket.paidAmount);
  const ticketPaidDate = toDateString(ticket.paidDate);
  const importedPaidAmount = ticket.importedPaidAmount == null ? null : Number(ticket.importedPaidAmount);
  const importedPaidDate = toDateString(ticket.importedPaidDate);
  return {
    icbcPaidAmount,
    icbcPaidDate,
    ticketPaidAmount,
    ticketPaidDate,
    isOfficerEnteredPayment: ticketPaidAmount !== importedPaidAmount || ticketPaidDate !== importedPaidDate,
    isPaymentChanged: icbcPaidAmount !== ticketPaidAmount || icbcPaidDate !== ticketPaidDate,
  };
};

export const buildIcbcImportRowChanges = (
  { lineNumber, record, detail }: IcbcLine,
  tickets: Ticket[],
): IcbcImportRowChanges => {
  if (!record) {
    return {
      row: { lineNumber, result: ICBC_IMPORT_RESULTS.SKIPPED },
      warnings: [{ lineNumber, message: ICBC_IMPORT_WARNINGS.ROW_UNREADABLE, detail }],
    };
  }

  const { ticketNumber, contraventionNumber, statusCode } = record;
  const ticketsWithNumber = tickets.filter((ticket) => ticket.ticketNumber === ticketNumber);
  const ticket = ticketsWithNumber.find((ticket) => ticket.contraventionNumber === contraventionNumber);
  const investigationTicket = ticket ?? ticketsWithNumber[0];
  const warning = (message: string, detail?: string): IcbcImportWarning => ({
    lineNumber,
    ticketNumber,
    contraventionNumber,
    message,
    detail,
    investigationGuid: investigationTicket?.investigationGuid,
    investigationName: investigationTicket?.investigationName,
  });
  const row = (result: string): IcbcImportRow => ({
    lineNumber,
    ticketNumber,
    contraventionNumber,
    statusCode,
    result,
  });

  if (!ICBC_SUPPORTED_AGENCIES.includes(record.agencyCode)) {
    return { row: row(ICBC_IMPORT_RESULTS.SKIPPED), warnings: [] };
  }

  const ticketOutcomeCode = ICBC_STATUS_TO_TICKET_MAPPING[statusCode];
  if (!ticketOutcomeCode) {
    return {
      row: row(ICBC_IMPORT_RESULTS.SKIPPED),
      warnings: [warning(ICBC_IMPORT_WARNINGS.STATUS_NOT_RECOGNIZED, statusCode)],
    };
  }

  if (!ticket) {
    return {
      row: row(ICBC_IMPORT_RESULTS.NOT_FOUND),
      warnings: ticketsWithNumber.length > 0 ? [warning(ICBC_IMPORT_WARNINGS.CONTRAVENTION_NUMBER_NOT_FOUND)] : [],
    };
  }

  const icbcFine = record.fineAmount;
  const ticketFine = Number(ticket.fineAmount);
  const { icbcPaidAmount, icbcPaidDate, ticketPaidAmount, ticketPaidDate, isOfficerEnteredPayment, isPaymentChanged } =
    compareIcbcPayment(record, ticket);

  const warnings: IcbcImportWarning[] = [];
  if (icbcFine !== ticketFine) {
    warnings.push(
      warning(
        ICBC_IMPORT_WARNINGS.FINE_AMOUNT_DIFFERS,
        `ICBC ${icbcFine.toFixed(2)}, NatSuite ${ticketFine.toFixed(2)}`,
      ),
    );
  }
  if (isOfficerEnteredPayment && isPaymentChanged) {
    warnings.push(
      warning(
        ICBC_IMPORT_WARNINGS.OFFICER_PAYMENT_OVERWRITTEN,
        `NatSuite paid amount ${ticketPaidAmount?.toFixed(2) ?? "none"}, paid date ${ticketPaidDate ?? "none"}`,
      ),
    );
  }

  if (ticketOutcomeCode === ticket.ticketOutcomeCode && !isPaymentChanged) {
    return { row: row(ICBC_IMPORT_RESULTS.UNCHANGED), warnings };
  }

  if (icbcPaidAmount !== null && icbcPaidAmount > icbcFine) {
    warnings.push(
      warning(
        ICBC_IMPORT_WARNINGS.PAID_AMOUNT_MORE_THAN_FINE,
        `Paid ${icbcPaidAmount.toFixed(2)}, fine ${icbcFine.toFixed(2)}`,
      ),
    );
  }

  return {
    row: row(ICBC_IMPORT_RESULTS.UPDATE),
    warnings,
    ticketUpdate: {
      ticketGuid: ticket.ticketIdentifier,
      ticketOutcomeCode,
      paidAmount: icbcPaidAmount,
      paidDate: icbcPaidDate === null ? null : toDate(icbcPaidDate),
      fineAmount: icbcFine,
      outstandingAmount: record.outstandingAmount,
    },
  };
};
