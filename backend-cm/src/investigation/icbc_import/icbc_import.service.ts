import { Mapper } from "@automapper/core";
import { InjectMapper } from "@automapper/nestjs";
import { Injectable } from "@nestjs/common";
import { createHash } from "node:crypto";
import { toDate } from "src/common/custom_scalars";
import { UserService } from "src/common/user.service";
import { IcbcImport, IcbcImportInput } from "src/investigation/icbc_import/dto/icbc_import";
import { ICBC_IMPORT_RESULTS, ICBC_SUPPORTED_AGENCIES } from "src/investigation/icbc_import/icbc_import.constants";
import { parseIcbcFile } from "src/investigation/icbc_import/utils/icbc-file-parser";
import {
  buildIcbcImportRowChanges,
  IcbcTicketUpdate,
} from "src/investigation/icbc_import/utils/icbc-import-row-builder";
import { Ticket } from "src/investigation/ticket/dto/ticket";
import { withRlsTransaction } from "src/pg-session-extension/with-rls-transaction";
import { InvestigationPrismaService } from "src/prisma/investigation/prisma.investigation.service";

@Injectable()
export class IcbcImportService {
  constructor(
    private readonly prisma: InvestigationPrismaService,
    private readonly user: UserService,
    @InjectMapper() private readonly mapper: Mapper,
  ) {}

  private async buildIcbcImport(
    db: any,
    input: IcbcImportInput,
  ): Promise<{ icbcImport: IcbcImport; ticketUpdates: IcbcTicketUpdate[] }> {
    const { reportDate, lines } = parseIcbcFile(input.fileContent);
    const fileHash = createHash("sha256").update(input.fileContent).digest("hex");

    const prismaTickets = await db.ticket.findMany({
      where: {
        ticket_number: { in: lines.filter((line) => line.record).map((line) => line.record.ticketNumber) },
        active_ind: true,
      },
      include: {
        enforcement_action: {
          include: {
            contravention_party_xref: {
              include: {
                contravention: {
                  include: {
                    investigation: {
                      select: {
                        investigation_guid: true,
                        name: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
    const tickets: Ticket[] = this.mapper.mapArray(prismaTickets, "ticket", "Ticket");

    const importedFile = await db.icbc_import.findFirst({ where: { file_hash: fileHash } });
    const lastImport = await db.icbc_import.findFirst({ orderBy: { report_date: "desc" } });

    const rowChanges = lines.map((line) => buildIcbcImportRowChanges(line, tickets));
    const rows = rowChanges.map((rowChange) => rowChange.row);
    const countRows = (result: string) => rows.filter((row) => row.result === result).length;

    return {
      icbcImport: {
        fileName: input.fileName,
        fileHash,
        reportDate: toDate(reportDate),
        rowCount: lines.length,
        updateCount: countRows(ICBC_IMPORT_RESULTS.UPDATE),
        unchangedCount: countRows(ICBC_IMPORT_RESULTS.UNCHANGED),
        notFoundCount: countRows(ICBC_IMPORT_RESULTS.NOT_FOUND),
        otherAgencyCount: lines.filter(
          (line) => line.record && !ICBC_SUPPORTED_AGENCIES.includes(line.record.agencyCode),
        ).length,
        isAlreadyImported: !!importedFile,
        lastReportDate: lastImport?.report_date,
        warnings: rowChanges.flatMap((rowChange) => rowChange.warnings),
      },
      ticketUpdates: rowChanges.map((rowChange) => rowChange.ticketUpdate).filter(Boolean),
    };
  }

  async findMany(): Promise<IcbcImport[]> {
    const icbcImports = await this.prisma.icbc_import.findMany({
      orderBy: { create_utc_timestamp: "desc" },
    });

    return this.mapper.mapArray(icbcImports, "icbc_import", "IcbcImport");
  }

  async validate(input: IcbcImportInput): Promise<IcbcImport> {
    const { icbcImport } = await this.buildIcbcImport(this.prisma, input);
    return icbcImport;
  }

  async create(input: IcbcImportInput): Promise<IcbcImport> {
    return await withRlsTransaction(this.prisma, async (db) => {
      const { icbcImport, ticketUpdates } = await this.buildIcbcImport(db, input);

      await Promise.all(
        ticketUpdates.map((ticketUpdate) =>
          db.ticket.update({
            where: { ticket_guid: ticketUpdate.ticketGuid },
            data: {
              ticket_outcome_code: ticketUpdate.ticketOutcomeCode,
              paid_amount: ticketUpdate.paidAmount,
              paid_date: ticketUpdate.paidDate,
              imported_paid_amount: ticketUpdate.paidAmount,
              imported_paid_date: ticketUpdate.paidDate,
              update_user_id: this.user.getIdirUsername(),
              update_utc_timestamp: new Date(),
            },
          }),
        ),
      );

      const createdImport = await db.icbc_import.create({
        data: {
          filename: icbcImport.fileName,
          file_hash: icbcImport.fileHash,
          report_date: icbcImport.reportDate,
          row_count: icbcImport.rowCount,
          update_count: icbcImport.updateCount,
          unchanged_count: icbcImport.unchangedCount,
          not_found_count: icbcImport.notFoundCount,
          other_agency_count: icbcImport.otherAgencyCount,
          warnings_json: icbcImport.warnings,
          create_user_id: this.user.getIdirUsername(),
          create_utc_timestamp: new Date(),
        },
      });

      await db.ticket_payment.createMany({
        data: ticketUpdates.map((ticketUpdate) => ({
          ticket_guid: ticketUpdate.ticketGuid,
          icbc_import_guid: createdImport.icbc_import_guid,
          ticket_outcome_code: ticketUpdate.ticketOutcomeCode,
          paid_amount: ticketUpdate.paidAmount,
          paid_date: ticketUpdate.paidDate,
          fine_amount: ticketUpdate.fineAmount,
          outstanding_amount: ticketUpdate.outstandingAmount,
          create_user_id: this.user.getIdirUsername(),
          create_utc_timestamp: new Date(),
        })),
      });

      return await this.mapper.map(createdImport, "icbc_import", "IcbcImport");
    });
  }
}
