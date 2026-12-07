import { createMap, forMember, mapFrom, Mapper } from "@automapper/core";
import { Field, InputType } from "@nestjs/graphql";
import { icbc_import } from "prisma/investigation/generated/icbc_import";

export class IcbcImportWarning {
  lineNumber?: number;
  ticketNumber?: string;
  contraventionNumber?: number;
  message: string;
  detail?: string;
  investigationGuid?: string;
  investigationName?: string;
}

export class IcbcImportRow {
  lineNumber: number;
  ticketNumber?: string;
  contraventionNumber?: number;
  statusCode?: string;
  result: string;
}

export class IcbcImport {
  icbcImportGuid?: string;
  fileName: string;
  fileHash: string;
  reportDate: Date;
  rowCount: number;
  updateCount: number;
  unchangedCount: number;
  notFoundCount: number;
  otherAgencyCount: number;
  isAlreadyImported?: boolean;
  lastReportDate?: Date;
  warnings: IcbcImportWarning[];
  createUserId?: string;
  createUtcTimestamp?: Date;
}

@InputType()
export class IcbcImportInput {
  @Field(() => String)
  fileName: string;

  @Field(() => String)
  fileContent: string;
}

export const mapPrismaIcbcImportToIcbcImport = (mapper: Mapper) => {
  createMap<icbc_import, IcbcImport>(
    mapper,
    "icbc_import",
    "IcbcImport",
    forMember(
      (dest) => dest.icbcImportGuid,
      mapFrom((src) => src.icbc_import_guid),
    ),
    forMember(
      (dest) => dest.fileName,
      mapFrom((src) => src.filename),
    ),
    forMember(
      (dest) => dest.fileHash,
      mapFrom((src) => src.file_hash),
    ),
    forMember(
      (dest) => dest.reportDate,
      mapFrom((src) => src.report_date),
    ),
    forMember(
      (dest) => dest.rowCount,
      mapFrom((src) => src.row_count),
    ),
    forMember(
      (dest) => dest.updateCount,
      mapFrom((src) => src.update_count),
    ),
    forMember(
      (dest) => dest.unchangedCount,
      mapFrom((src) => src.unchanged_count),
    ),
    forMember(
      (dest) => dest.notFoundCount,
      mapFrom((src) => src.not_found_count),
    ),
    forMember(
      (dest) => dest.otherAgencyCount,
      mapFrom((src) => src.other_agency_count),
    ),
    forMember(
      (dest) => dest.warnings,
      mapFrom((src) => src.warnings_json as IcbcImportWarning[]),
    ),
    forMember(
      (dest) => dest.createUserId,
      mapFrom((src) => src.create_user_id),
    ),
    forMember(
      (dest) => dest.createUtcTimestamp,
      mapFrom((src) => src.create_utc_timestamp),
    ),
  );
};
