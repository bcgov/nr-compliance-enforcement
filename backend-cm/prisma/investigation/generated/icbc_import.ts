import { ticket_payment } from "./ticket_payment";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class icbc_import {
  @ApiProperty({ type: String })
  icbc_import_guid: string;

  @ApiProperty({ type: String })
  filename: string;

  @ApiProperty({ type: String })
  file_hash: string;

  @ApiProperty({ type: Date })
  report_date: Date;

  @ApiProperty({ type: Number })
  row_count: number;

  @ApiProperty({ type: Number })
  update_count: number;

  @ApiProperty({ type: Number })
  unchanged_count: number;

  @ApiProperty({ type: Number })
  not_found_count: number;

  @ApiProperty({ type: Number })
  other_agency_count: number;

  @ApiProperty({ type: Object })
  warnings_json: object;

  @ApiProperty({ type: String })
  create_user_id: string;

  @ApiProperty({ type: Date })
  create_utc_timestamp: Date;

  @ApiPropertyOptional({ type: String })
  update_user_id?: string;

  @ApiPropertyOptional({ type: Date })
  update_utc_timestamp?: Date;

  @ApiProperty({ isArray: true, type: () => ticket_payment })
  ticket_payment: ticket_payment[];
}
