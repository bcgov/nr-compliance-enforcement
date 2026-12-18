import { app_user } from "./app_user";
import { event_entity_type_code } from "./event_entity_type_code";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class subscription {
  @ApiProperty({ type: String })
  subscription_guid: string;

  @ApiProperty({ type: String })
  app_user_guid: string;

  @ApiProperty({ type: String })
  target_entity_type_code: string;

  @ApiProperty({ type: String })
  target_id: string;

  @ApiProperty({ type: Boolean })
  active_ind: boolean = true;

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

  @ApiProperty({ type: () => event_entity_type_code })
  event_entity_type_code: event_entity_type_code;
}
