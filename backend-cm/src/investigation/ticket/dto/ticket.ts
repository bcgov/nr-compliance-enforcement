import { createMap, forMember, mapFrom, Mapper } from "@automapper/core";
import { ticket } from "../../../../prisma/investigation/generated/ticket";

export class Ticket {
  ticketIdentifier: string;
  enforcementActionIdentifier: string;
  ticketOutcomeCode: string;
  fineAmount: number;
  paidAmount?: number;
  ticketNumber: string;
  contraventionNumber: number;
  activeIndicator: boolean;
  paidDate?: Date;
  ticketTypeCode?: string;
  appealHearingDate?: Date;
  noticeOfCancellationNumber: string;
  importedPaidAmount?: number;
  importedPaidDate?: Date;
  investigationGuid?: string;
  investigationName?: string;
}

export const mapPrismaTicketToTicket = (mapper: Mapper) => {
  createMap<ticket, Ticket>(
    mapper,
    "ticket",
    "Ticket",
    forMember(
      (dest) => dest.ticketIdentifier,
      mapFrom((src) => src.ticket_guid),
    ),
    forMember(
      (dest) => dest.enforcementActionIdentifier,
      mapFrom((src) => src.enforcement_action_guid),
    ),
    forMember(
      (dest) => dest.ticketOutcomeCode,
      mapFrom((src) => src.ticket_outcome_code),
    ),
    forMember(
      (dest) => dest.paidAmount,
      mapFrom((src) => src.paid_amount),
    ),
    forMember(
      (dest) => dest.fineAmount,
      mapFrom((src) => src.fine_amount),
    ),
    forMember(
      (dest) => dest.ticketNumber,
      mapFrom((src) => src.ticket_number),
    ),
    forMember(
      (dest) => dest.contraventionNumber,
      mapFrom((src) => src.contravention_number),
    ),
    forMember(
      (dest) => dest.activeIndicator,
      mapFrom((src) => src.active_ind),
    ),
    forMember(
      (dest) => dest.paidDate,
      mapFrom((src) => src.paid_date),
    ),
    forMember(
      (dest) => dest.ticketTypeCode,
      mapFrom((src) => src.ticket_type_code),
    ),
    forMember(
      (dest) => dest.appealHearingDate,
      mapFrom((src) => src.appeal_hearing_date),
    ),
    forMember(
      (dest) => dest.noticeOfCancellationNumber,
      mapFrom((src) => src.notice_of_cancellation_number),
    ),
    forMember(
      (dest) => dest.importedPaidAmount,
      mapFrom((src) => src.imported_paid_amount),
    ),
    forMember(
      (dest) => dest.importedPaidDate,
      mapFrom((src) => src.imported_paid_date),
    ),
    forMember(
      (dest) => dest.investigationGuid,
      mapFrom(
        (src) => src.enforcement_action?.contravention_party_xref?.contravention?.investigation?.investigation_guid,
      ),
    ),
    forMember(
      (dest) => dest.investigationName,
      mapFrom((src) => src.enforcement_action?.contravention_party_xref?.contravention?.investigation?.name),
    ),
  );
};
