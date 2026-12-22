import { Injectable, Logger } from "@nestjs/common";
import { InjectMapper } from "@automapper/nestjs";
import { Mapper } from "@automapper/core";
import { isUUID } from "class-validator";
import { SharedPrismaService } from "../../prisma/shared/prisma.shared.service";
import { Notification, NotificationFilters, NotificationResult, UpdateNotificationInput } from "./dto/notification";
import { PageInfo } from "../case_file/dto/case_file";
import { notification } from "../../../prisma/shared/generated/notification";
import { PaginationUtility } from "../../common/pagination.utility";
import { UserService } from "../../common/user.service";

@Injectable()
export class NotificationService {
  constructor(
    private readonly user: UserService,
    private readonly prisma: SharedPrismaService,
    @InjectMapper() private readonly mapper: Mapper,
    private readonly paginationUtility: PaginationUtility,
  ) {}
  private readonly logger = new Logger(NotificationService.name);

  async search(page: number = 1, pageSize: number = 25, filters?: NotificationFilters): Promise<NotificationResult> {
    try {
      const result = await this.paginationUtility.paginate<notification, Notification>(
        { page, pageSize },
        {
          prismaService: this.prisma,
          modelName: "notification",
          sourceTypeName: "notification",
          destinationTypeName: "Notification",
          mapper: this.mapper,
          whereClause: {
            app_user: { auth_user_guid: this.user.getUserGuid() },
            hidden_ind: false,
            saved_ind: filters?.savedIndicator ?? undefined,
            event: { target_entity_type_code: filters?.targetEntityTypeCode ?? undefined },
          },
          includeClause: {
            event: {
              include: {
                event_verb_type_code_event_event_verb_type_codeToevent_verb_type_code: true,
                event_entity_type_code_event_actor_entity_type_codeToevent_entity_type_code: true,
                event_entity_type_code_event_target_entity_type_codeToevent_entity_type_code: true,
                event_entity_type_code_event_source_entity_type_codeToevent_entity_type_code: true,
              },
            },
          },
          orderByClause: { create_utc_timestamp: "desc" },
        },
      );

      return {
        items: result.items,
        pageInfo: result.pageInfo as PageInfo,
      };
    } catch (error) {
      this.logger.error(`Error searching notifications: ${error.message}`, error.stack);
      throw error;
    }
  }

  async countUnread(filters?: NotificationFilters): Promise<number> {
    try {
      return await this.prisma.notification.count({
        where: {
          app_user: { auth_user_guid: this.user.getUserGuid() },
          hidden_ind: false,
          unread_ind: true,
          saved_ind: filters?.savedIndicator ?? undefined,
          event: { target_entity_type_code: filters?.targetEntityTypeCode ?? undefined },
        },
      });
    } catch (error) {
      this.logger.error(`Error counting unread notifications: ${error.message}`, error.stack);
      throw error;
    }
  }

  // If we have a use-case in the future for updating multiple notifications at once,
  // consider refactoring this to allow other fields to be updated and renaming
  async updateViewed(notificationGuids: string[]): Promise<number> {
    try {
      const { count } = await this.prisma.notification.updateMany({
        where: {
          notification_guid: { in: notificationGuids },
          app_user: { auth_user_guid: this.user.getUserGuid() },
          unread_ind: true,
        },
        data: {
          unread_ind: false,
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        },
      });
      return count;
    } catch (error) {
      this.logger.error(`Error updating notifications viewed: ${error.message}`, error.stack);
      throw error;
    }
  }

  async update(input: UpdateNotificationInput): Promise<Notification> {
    try {
      const updatedNotification = await this.prisma.notification.update({
        where: {
          notification_guid: input.notificationGuid,
          app_user: { auth_user_guid: this.user.getUserGuid() },
        },
        data: {
          unread_ind: input.unreadIndicator,
          saved_ind: input.savedIndicator,
          hidden_ind: input.hiddenIndicator,
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        },
        include: {
          event: {
            include: {
              event_verb_type_code_event_event_verb_type_codeToevent_verb_type_code: true,
              event_entity_type_code_event_actor_entity_type_codeToevent_entity_type_code: true,
              event_entity_type_code_event_target_entity_type_codeToevent_entity_type_code: true,
              event_entity_type_code_event_source_entity_type_codeToevent_entity_type_code: true,
            },
          },
        },
      });

      return this.mapper.map(updatedNotification, "notification", "Notification");
    } catch (error) {
      this.logger.error(`Error updating notification: ${error.message}`, error.stack);
      throw error;
    }
  }

  async generate(): Promise<number> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // If processing the events runs longer than 1 minute or there's some reason that the service is run twice,
        // there's a risk of a deadlock. This explicitely checks for a lock and if locked returns. The lock is released
        // when the transaction ends or errors. The next run will then be able to acquire the lock and process the next
        // batch of unprocessed events. Same pattern was used for party placeholder names.
        const [lock] = await tx.$queryRaw<
          Array<{ locked: boolean }>
        >`SELECT pg_try_advisory_xact_lock(hashtext('notification')) AS locked`;
        if (!lock.locked) {
          return 0;
        }

        const events = await tx.event.findMany({
          where: { notified_utc_timestamp: null },
          orderBy: { create_utc_timestamp: "asc" },
          take: 1000,
        });
        if (events.length === 0) {
          return 0;
        }

        const userAddedEvents = events.filter(
          (event) =>
            event.target_entity_type_code === "INVESTIGATION" &&
            event.source_entity_type_code === "USER" &&
            event.event_verb_type_code === "ADDED",
        );

        const subscriptions = await tx.subscription.findMany({
          where: {
            active_ind: true,
            target_entity_type_code: "INVESTIGATION",
            target_id: { in: userAddedEvents.map((event) => event.target_id) },
          },
          select: { app_user_guid: true, target_id: true },
        });

        const appUsers = await tx.app_user.findMany({
          where: {
            OR: [
              {
                app_user_guid: {
                  in: userAddedEvents.map((event) => event.source_id).filter((sourceId) => isUUID(sourceId)),
                },
              },
              {
                auth_user_guid: {
                  in: userAddedEvents
                    .filter(
                      (event) => event.actor_entity_type_code === "USER" && /^[0-9a-f]{32}$/i.test(event.actor_id),
                    )
                    .map((event) => event.actor_id),
                },
              },
            ],
          },
          select: { app_user_guid: true, auth_user_guid: true },
        });

        const notifications = [];
        for (const event of userAddedEvents) {
          const recipients = new Set(
            subscriptions
              .filter((subscription) => subscription.target_id === event.target_id)
              .map((subscription) => subscription.app_user_guid),
          );

          const namedUser = appUsers.find((appUser) => appUser.app_user_guid === event.source_id);
          if (namedUser) {
            recipients.add(namedUser.app_user_guid);
          } else {
            this.logger.warn(`Event ${event.event_guid} names a user that does not exist: ${event.source_id}`);
          }

          const actor = appUsers.find(
            (appUser) => appUser.auth_user_guid?.replaceAll("-", "").toUpperCase() === event.actor_id,
          );
          if (actor) {
            recipients.delete(actor.app_user_guid);
          }

          for (const recipient of recipients) {
            notifications.push({
              app_user_guid: recipient,
              event_guid: event.event_guid,
              create_user_id: this.user.getIdirUsername(),
            });
          }
        }

        const { count } = await tx.notification.createMany({ data: notifications, skipDuplicates: true });

        const notifiedTimestamp = new Date();
        await tx.event.updateMany({
          where: { event_guid: { in: events.map((event) => event.event_guid) } },
          data: {
            notified_utc_timestamp: notifiedTimestamp,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: notifiedTimestamp,
          },
        });

        return count;
      });
    } catch (error) {
      this.logger.error(`Error generating notifications: ${error.message}`, error.stack);
      throw error;
    }
  }

  async delete(): Promise<number> {
    try {
      // Notifications are deleted after 30 days unless saved
      const { count } = await this.prisma.notification.deleteMany({
        where: {
          create_utc_timestamp: { lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          OR: [{ saved_ind: false }, { hidden_ind: true }], // Not sure if we want to actually allow this but a saved notification could be hidden and then never deleted. This deletes it after 30 days.
        },
      });

      return count;
    } catch (error) {
      this.logger.error(`Error deleting notifications: ${error.message}`, error.stack);
      throw error;
    }
  }
}
