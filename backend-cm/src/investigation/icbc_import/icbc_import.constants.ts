export const ICBC_FILE_INVALID_MESSAGE = "This is not an ICBC ticket file";

export const ICBC_SUPPORTED_AGENCIES = ["MOE"];

export const ICBC_STATUS_TO_TICKET_MAPPING: Record<string, string> = {
  GPY: "GBPA",
  GEX: "GBEX",
  GJU: "GBJU",
  DIS: "INDI",
  IP: "INPR",
  CAN: "CNOF",
  CAS: "CNIC",
  AQU: "ACQT",
  NGU: "NOTG",
  SOP: "STAY",
  WDL: "WTHD",
};

export const ICBC_IMPORT_RESULTS = {
  UPDATE: "UPDATE",
  UNCHANGED: "UNCHANGED",
  NOT_FOUND: "NOT_FOUND",
  SKIPPED: "SKIPPED",
};

export const ICBC_IMPORT_WARNINGS = {
  ROW_UNREADABLE: "Report row could not be read",
  STATUS_NOT_RECOGNIZED: "Invalid status in the report",
  CONTRAVENTION_NUMBER_NOT_FOUND:
    "Number of contraventions in report does not match the number of contraventions in NatSuite for this ticket",
  FINE_AMOUNT_DIFFERS: "Fine amount differs",
  PAID_AMOUNT_MORE_THAN_FINE: "Paid amount is more than the fine",
  OFFICER_PAYMENT_OVERWRITTEN: "Officer entered payment will be overwritten",
};
