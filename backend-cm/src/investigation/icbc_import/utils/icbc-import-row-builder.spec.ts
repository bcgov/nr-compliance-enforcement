import { toDate } from "../../../common/custom_scalars";
import { Ticket } from "../../ticket/dto/ticket";
import { ICBC_IMPORT_RESULTS, ICBC_IMPORT_WARNINGS } from "../icbc_import.constants";
import { parseIcbcFile } from "./icbc-file-parser";
import { buildIcbcImportRowChanges } from "./icbc-import-row-builder";

const icbcLine = ({
  ticketNumber = "AB12345678",
  contraventionNumber = "1",
  agencyCode = "MOE",
  statusCode = "GPY",
  fineAmount = " 0000345.00",
  outstandingAmount = " 0000000.00",
  paymentDate = "2026-09-15",
} = {}) =>
  parseIcbcFile(
    "2026-09-30\n" +
      ticketNumber +
      contraventionNumber +
      "X".repeat(94) +
      agencyCode +
      statusCode.padEnd(3) +
      fineAmount +
      outstandingAmount +
      "X".repeat(29) +
      paymentDate,
  ).lines[0];

const ticket = (overrides: Partial<Ticket> = {}): Ticket => ({
  ticketIdentifier: "ticket-1",
  enforcementActionIdentifier: "enforcement-action-1",
  ticketOutcomeCode: "INPR",
  fineAmount: 345,
  paidAmount: null,
  ticketNumber: "AB12345678",
  contraventionNumber: 1,
  activeIndicator: true,
  paidDate: null,
  noticeOfCancellationNumber: null,
  investigationGuid: "investigation-1",
  investigationName: "Investigation 1",
  ...overrides,
});

describe("buildIcbcImportRowChanges", () => {
  it("updates the matching ticket with the outcome, paid amount and paid date", () => {
    expect(buildIcbcImportRowChanges(icbcLine(), [ticket()])).toEqual({
      row: {
        lineNumber: 2,
        ticketNumber: "AB12345678",
        contraventionNumber: 1,
        statusCode: "GPY",
        result: ICBC_IMPORT_RESULTS.UPDATE,
      },
      warnings: [],
      ticketUpdate: {
        ticketGuid: "ticket-1",
        ticketOutcomeCode: "GBPA",
        paidAmount: 345,
        paidDate: toDate("2026-09-15"),
        fineAmount: 345,
        outstandingAmount: 0,
      },
    });
  });

  it("leaves a ticket that already matches unchanged", () => {
    const result = buildIcbcImportRowChanges(icbcLine(), [
      ticket({ ticketOutcomeCode: "GBPA", paidAmount: 345, paidDate: toDate("2026-09-15") }),
    ]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.UNCHANGED);
    expect(result.ticketUpdate).toBeUndefined();
  });

  it("matches on the number of contravention", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ contraventionNumber: "2" }), [
      ticket(),
      ticket({ ticketIdentifier: "ticket-2", contraventionNumber: 2 }),
    ]);

    expect(result.ticketUpdate.ticketGuid).toBe("ticket-2");
  });

  it("sets no paid amount or paid date when the record has no payment date", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ statusCode: "DIS", paymentDate: "" }), [ticket()]);

    expect(result.ticketUpdate).toEqual({
      ticketGuid: "ticket-1",
      ticketOutcomeCode: "INDI",
      paidAmount: null,
      paidDate: null,
      fineAmount: 345,
      outstandingAmount: 0,
    });
    expect(result.warnings).toEqual([]);
  });

  it("skips a row that could not be read", () => {
    expect(buildIcbcImportRowChanges({ lineNumber: 5, record: null, detail: 'Status "G1Y"' }, [ticket()])).toEqual({
      row: { lineNumber: 5, result: ICBC_IMPORT_RESULTS.SKIPPED },
      warnings: [{ lineNumber: 5, message: ICBC_IMPORT_WARNINGS.ROW_UNREADABLE, detail: 'Status "G1Y"' }],
    });
  });

  it("skips a row from another agency without a warning", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ agencyCode: "RCM" }), [ticket()]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.SKIPPED);
    expect(result.warnings).toEqual([]);
  });

  it("skips a row with a status that is not recognized", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ statusCode: "APP" }), [ticket()]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.SKIPPED);
    expect(result.warnings).toEqual([
      {
        lineNumber: 2,
        ticketNumber: "AB12345678",
        contraventionNumber: 1,
        message: ICBC_IMPORT_WARNINGS.STATUS_NOT_RECOGNIZED,
        detail: "APP",
        investigationGuid: "investigation-1",
        investigationName: "Investigation 1",
      },
    ]);
  });

  it("skips a row with a status that is not recognized for a ticket that is not in NatSuite", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ ticketNumber: "ZZ00000001", statusCode: "APP" }), [ticket()]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.SKIPPED);
    expect(
      result.warnings.map((warning) => [warning.message, warning.investigationGuid, warning.investigationName]),
    ).toEqual([[ICBC_IMPORT_WARNINGS.STATUS_NOT_RECOGNIZED, undefined, undefined]]);
  });

  it("reports a ticket that is not found without a warning", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ ticketNumber: "ZZ00000001" }), [ticket()]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.NOT_FOUND);
    expect(result.warnings).toEqual([]);
  });

  it("warns when the ticket number exists without that number of contravention", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ contraventionNumber: "3" }), [ticket()]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.NOT_FOUND);
    expect(
      result.warnings.map((warning) => [warning.message, warning.investigationGuid, warning.investigationName]),
    ).toEqual([[ICBC_IMPORT_WARNINGS.CONTRAVENTION_NUMBER_NOT_FOUND, "investigation-1", "Investigation 1"]]);
  });

  it("warns when the fine amount differs and leaves the fine unchanged", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ fineAmount: " 0001495.00" }), [ticket()]);

    expect(result.warnings).toEqual([
      {
        lineNumber: 2,
        ticketNumber: "AB12345678",
        contraventionNumber: 1,
        message: ICBC_IMPORT_WARNINGS.FINE_AMOUNT_DIFFERS,
        detail: "ICBC 1495.00, NatSuite 345.00",
        investigationGuid: "investigation-1",
        investigationName: "Investigation 1",
      },
    ]);
    expect(result.ticketUpdate.paidAmount).toBe(1495);
  });

  it("warns when a negative outstanding amount makes the paid amount more than the fine", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ outstandingAmount: "-0000575.00" }), [ticket()]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.UPDATE);
    expect(result.ticketUpdate.paidAmount).toBe(920);
    expect(result.warnings.map((warning) => [warning.message, warning.detail])).toEqual([
      [ICBC_IMPORT_WARNINGS.PAID_AMOUNT_MORE_THAN_FINE, "Paid 920.00, fine 345.00"],
    ]);
  });

  it("does not warn of a partial payment", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ outstandingAmount: " 0000145.00" }), [ticket()]);

    expect(result.ticketUpdate.paidAmount).toBe(200);
    expect(result.warnings).toEqual([]);
  });

  it("does not warn that the paid amount is more than the fine on a ticket that is unchanged", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ outstandingAmount: "-0000575.00" }), [
      ticket({
        ticketOutcomeCode: "GBPA",
        paidAmount: 920,
        paidDate: toDate("2026-09-15"),
        importedPaidAmount: 920,
        importedPaidDate: toDate("2026-09-15"),
      }),
    ]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.UNCHANGED);
    expect(result.warnings).toEqual([]);
  });

  it("clears a payment from an earlier import without a warning", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ statusCode: "IP", paymentDate: "" }), [
      ticket({
        ticketOutcomeCode: "GBPA",
        paidAmount: 345,
        paidDate: toDate("2026-08-01"),
        importedPaidAmount: 345,
        importedPaidDate: toDate("2026-08-01"),
      }),
    ]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.UPDATE);
    expect(result.ticketUpdate.paidAmount).toBeNull();
    expect(result.ticketUpdate.paidDate).toBeNull();
    expect(result.warnings).toEqual([]);
  });

  it("updates a payment from an earlier import without a warning", () => {
    const result = buildIcbcImportRowChanges(icbcLine(), [
      ticket({
        ticketOutcomeCode: "GBPA",
        paidAmount: 100,
        paidDate: toDate("2026-08-01"),
        importedPaidAmount: 100,
        importedPaidDate: toDate("2026-08-01"),
      }),
    ]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.UPDATE);
    expect(result.warnings).toEqual([]);
  });

  it("warns when an officer-entered payment will be replaced", () => {
    const result = buildIcbcImportRowChanges(icbcLine(), [
      ticket({ ticketOutcomeCode: "GBPA", paidAmount: 300, paidDate: toDate("2026-08-01") }),
    ]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.UPDATE);
    expect(result.warnings.map((warning) => [warning.message, warning.detail])).toEqual([
      [ICBC_IMPORT_WARNINGS.OFFICER_PAYMENT_OVERWRITTEN, "NatSuite paid amount 300.00, paid date 2026-08-01"],
    ]);
  });

  it("warns when an officer-entered payment will be cleared", () => {
    const result = buildIcbcImportRowChanges(icbcLine({ statusCode: "IP", paymentDate: "" }), [
      ticket({ ticketOutcomeCode: "GBPA", paidAmount: 345, paidDate: toDate("2026-08-01") }),
    ]);

    expect(result.row.result).toBe(ICBC_IMPORT_RESULTS.UPDATE);
    expect(result.warnings.map((warning) => [warning.message, warning.detail])).toEqual([
      [ICBC_IMPORT_WARNINGS.OFFICER_PAYMENT_OVERWRITTEN, "NatSuite paid amount 345.00, paid date 2026-08-01"],
    ]);
  });
});
