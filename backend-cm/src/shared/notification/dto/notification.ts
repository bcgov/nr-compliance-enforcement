import { createMap, forMember, mapFrom, Mapper, mapWithArguments } from "@automapper/core";
import { Field, InputType, ObjectType } from "@nestjs/graphql";
import { IsOptional } from "class-validator";
import { notification } from "../../../../prisma/shared/generated/notification";
import { PaginatedResult } from "../../../common/pagination.utility";
import { Event } from "../../event/dto/event";
import { PageInfo } from "../../case_file/dto/case_file";

export class Notification {
  notificationGuid: string;
  event: Event;
  isUnread: boolean;
  isSaved: boolean;
}

@ObjectType()
export class NotificationResult implements PaginatedResult<Notification> {
  @Field(() => [Notification])
  items: Notification[];

  @Field(() => PageInfo)
  pageInfo: PageInfo;
}

@InputType()
export class NotificationFilters {
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  savedIndicator?: boolean;

  @Field(() => String, { nullable: true })
  @IsOptional()
  targetEntityTypeCode?: string;
}

@InputType()
export class UpdateNotificationInput {
  @Field(() => String)
  notificationGuid: string;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  unreadIndicator?: boolean;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  savedIndicator?: boolean;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  hiddenIndicator?: boolean;
}

export const mapPrismaNotificationToNotification = (mapper: Mapper) => {
  createMap<notification, Notification>(
    mapper,
    "notification",
    "Notification",
    forMember(
      (dest) => dest.notificationGuid,
      mapFrom((src) => src.notification_guid),
    ),
    forMember(
      (dest) => dest.event,
      mapWithArguments((src) => mapper.map(src.event, "event", "Event")),
    ),
    forMember(
      (dest) => dest.isUnread,
      mapFrom((src) => src.unread_ind),
    ),
    forMember(
      (dest) => dest.isSaved,
      mapFrom((src) => src.saved_ind),
    ),
  );
};
