import { icbc_import } from "./icbc_import";
import { ticket } from "./ticket";
import { ticket_outcome_code } from "./ticket_outcome_code";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class ticket_payment {
  @ApiProperty({ type: String })
  ticket_payment_guid: string;

  @ApiProperty({ type: String })
  ticket_guid: string;

  @ApiProperty({ type: String })
  icbc_import_guid: string;

  @ApiProperty({ type: String })
  ticket_outcome_code: string;

  @ApiPropertyOptional({ type: Number })
  paid_amount?: number;

  @ApiPropertyOptional({ type: Date })
  paid_date?: Date;

  @ApiProperty({ type: Number })
  fine_amount: number;

  @ApiProperty({ type: Number })
  outstanding_amount: number;

  @ApiProperty({ type: String })
  create_user_id: string;

  @ApiProperty({ type: Date })
  create_utc_timestamp: Date;

  @ApiPropertyOptional({ type: String })
  update_user_id?: string;

  @ApiPropertyOptional({ type: Date })
  update_utc_timestamp?: Date;

  @ApiProperty({ type: () => icbc_import })
  icbc_import: icbc_import;

  @ApiProperty({ type: () => ticket })
  ticket: ticket;

  @ApiProperty({ type: () => ticket_outcome_code })
  ticket_outcome_code_ticket_payment_ticket_outcome_codeToticket_outcome_code: ticket_outcome_code;
}
