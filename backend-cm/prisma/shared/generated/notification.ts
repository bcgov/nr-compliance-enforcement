import { app_user } from "./app_user";
import { event } from "./event";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class notification {
  @ApiProperty({ type: String })
  notification_guid: string;

  @ApiProperty({ type: String })
  app_user_guid: string;

  @ApiProperty({ type: String })
  event_guid: string;

  @ApiProperty({ type: Boolean })
  unread_ind: boolean = true;

  @ApiProperty({ type: Boolean })
  saved_ind: boolean;

  @ApiProperty({ type: Boolean })
  hidden_ind: boolean;

  @ApiProperty({ type: String })
  create_user_id: string;

  @ApiProperty({ type: Date })
  create_utc_timestamp: Date;

  @ApiPropertyOptional({ type: String })
  update_user_id?: string;

  @ApiPropertyOptional({ type: Date })
  update_utc_timestamp?: Date;

  @ApiProperty({ type: () => app_user })
  app_user: app_user;

  @ApiProperty({ type: () => event })
  event: event;
}
