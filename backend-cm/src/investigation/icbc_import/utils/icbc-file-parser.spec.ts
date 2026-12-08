import { ICBC_FILE_INVALID_MESSAGE } from "../icbc_import.constants";
import { parseIcbcFile } from "./icbc-file-parser";

const HEADER = "2026-09-30 MONTHLY TICKET REPORT";

const icbcLine = ({
  ticketNumber = "AB12345678",
  contraventionNumber = "1",
  agencyCode = "MOE",
  statusCode = "GPY",
  fineAmount = " 0000345.00",
  outstandingAmount = " 0000000.00",
  paymentDate = "",
} = {}) =>
  ticketNumber +
  contraventionNumber +
  "X".repeat(94) +
  agencyCode +
  statusCode.padEnd(3) +
  fineAmount +
  outstandingAmount +
  "X".repeat(29) +
  paymentDate;

describe("parseIcbcFile", () => {
  it("reads a record without a payment date", () => {
    const line = icbcLine();
    expect(line).toHaveLength(162);

    expect(parseIcbcFile(`${HEADER}\r\n${line}`)).toEqual({
      reportDate: "2026-09-30",
      lines: [
        {
          lineNumber: 2,
          record: {
            ticketNumber: "AB12345678",
            contraventionNumber: 1,
            agencyCode: "MOE",
            statusCode: "GPY",
            fineAmount: 345,
            outstandingAmount: 0,
            paymentDate: null,
          },
        },
      ],
    });
  });

  it("reads a record with a payment date", () => {
    const line = icbcLine({ paymentDate: "2026-09-15" });
    expect(line).toHaveLength(172);

    expect(parseIcbcFile(`${HEADER}\n${line}`).lines[0].record.paymentDate).toBe("2026-09-15");
  });

  it("reads a negative outstanding amount and a space padded status", () => {
    const { record } = parseIcbcFile(`${HEADER}\n${icbcLine({ statusCode: "IP", outstandingAmount: "-0000575.00" })}`)
      .lines[0];

    expect(record.statusCode).toBe("IP");
    expect(record.outstandingAmount).toBe(-575);
  });

  it("numbers lines from the file and ignores blank trailing lines", () => {
    const { lines } = parseIcbcFile(`${HEADER}\r\n${icbcLine()}\r\n${icbcLine({ contraventionNumber: "2" })}\r\n\r\n`);

    expect(lines.map((line) => line.lineNumber)).toEqual([2, 3]);
  });

  it.each([
    ["the line length is wrong", `${icbcLine()} `, "Row is 163 characters, expected 162 or 172"],
    [
      "the ticket number is not 2 letters and 8 digits",
      icbcLine({ ticketNumber: "A123456789" }),
      'Ticket number "A123456789"',
    ],
    [
      "the number of contravention is not 1 to 3",
      icbcLine({ contraventionNumber: "4" }),
      'Number of contravention "4"',
    ],
    ["the status is not letters", icbcLine({ statusCode: "G1Y" }), 'Status "G1Y"'],
    ["an amount has no decimal point", icbcLine({ fineAmount: " 000034500 " }), 'Fine amount " 000034500 "'],
    ["the payment date is not a date", icbcLine({ paymentDate: "2026-02-30" }), 'Payment date "2026-02-30"'],
    [
      "more than one field is wrong",
      icbcLine({ contraventionNumber: "4", statusCode: "G1Y" }),
      'Number of contravention "4", Status "G1Y"',
    ],
  ])("marks a record unreadable when %s", (_, line, detail) => {
    expect(parseIcbcFile(`${HEADER}\n${line}`).lines).toEqual([{ lineNumber: 2, record: null, detail }]);
  });

  it.each([
    ["the header does not start with a date", `MONTHLY TICKET REPORT\n${icbcLine()}`],
    ["the header date is not a real date", `2026-13-01\n${icbcLine()}`],
    ["there are no records", `${HEADER}\r\n\r\n`],
  ])("rejects the file when %s", (_, fileContent) => {
    expect(() => parseIcbcFile(fileContent)).toThrow(ICBC_FILE_INVALID_MESSAGE);
  });
});
