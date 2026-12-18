// Every enforcement action code that has its own decision-detail table, and the table it maps
// to. The "No enforcement action" decisions (comment only) and Violation Ticket (the pre-existing ticket table,
// handled separately) are intentionally excluded here.
export const DECISION_DETAIL_TABLES = [
  "warning",
  "administrative_sanction",
  "enforcement_order",
  "restorative_justice",
  "court_prosecution",
  "administrative_penalty",
] as const;

export type DecisionDetailTable = (typeof DECISION_DETAIL_TABLES)[number];

const activeDetailInclude = { where: { active_ind: true } };

export const DECISION_DETAIL_INCLUDE = {
  warning: activeDetailInclude,
  administrative_sanction: activeDetailInclude,
  enforcement_order: activeDetailInclude,
  restorative_justice: activeDetailInclude,
  court_prosecution: activeDetailInclude,
  administrative_penalty: activeDetailInclude,
};

export const TICKET_NUMBER_FORMAT = /^[A-Z]{2}\d{8}$/;

export const TICKET_NUMBER_FORMAT_MESSAGE = "Ticket number must be 2 letters followed by 8 digits";
export const TICKET_CONTRAVENTION_NUMBER_MESSAGE = "Number of contravention must be 1, 2 or 3";
export const TICKET_DUPLICATE_MESSAGE =
  "This ticket number and number of contravention already exist on another violation ticket";
