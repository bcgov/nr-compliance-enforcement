import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { SharedPrismaService } from "../../prisma/shared/prisma.shared.service";
import { InvestigationPrismaService } from "../../prisma/investigation/prisma.investigation.service";
import { UserService } from "src/common/user.service";
import { ActivityTypeToEventEntity } from "src/common/nats_constants";
import { withRlsTransaction } from "../../pg-session-extension/with-rls-transaction";

@Injectable()
export class SubscriptionService {
  constructor(
    private readonly prisma: SharedPrismaService,
    private readonly user: UserService,
    private readonly investigationPrisma: InvestigationPrismaService,
  ) {}

  private readonly logger = new Logger(SubscriptionService.name);

  async create(targetEntityTypeCode: string, targetId: string, appUserGuids: string[], tx?: any): Promise<void> {
    const client = tx ?? this.prisma;
    try {
      const subscribed = await client.subscription.findMany({
        where: {
          target_entity_type_code: targetEntityTypeCode,
          target_id: targetId,
          app_user_guid: { in: appUserGuids },
          active_ind: true,
        },
        select: { app_user_guid: true },
      });
      const current = new Set(subscribed.map((row) => row.app_user_guid));

      const toAdd = [...new Set(appUserGuids)].filter((appUserGuid) => !current.has(appUserGuid));
      if (toAdd.length === 0) {
        return;
      }

      await client.subscription.createMany({
        data: toAdd.map((appUserGuid) => ({
          app_user_guid: appUserGuid,
          target_entity_type_code: targetEntityTypeCode,
          target_id: targetId,
          active_ind: true,
          create_user_id: this.user.getIdirUsername(),
          create_utc_timestamp: new Date(),
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        })),
        skipDuplicates: true,
      });
    } catch (error) {
      this.logger.error("Error creating subscription:", error);
      throw error;
    }
  }

  async update(targetEntityTypeCode: string, targetId: string, activeIndicator: boolean): Promise<boolean> {
    // Check if the user has access to the target entity before allowing the subscription
    if (targetEntityTypeCode === "INVESTIGATION") {
      const investigation = await withRlsTransaction(this.investigationPrisma, (db) =>
        db.investigation.findUnique({ where: { investigation_guid: targetId }, select: { investigation_guid: true } }),
      );
      if (!investigation) {
        throw new NotFoundException();
      }
    } else {
      throw new Error(`Cannot subscribe to ${targetEntityTypeCode}.`);
    }

    try {
      const appUser = await this.prisma.app_user.findUnique({
        where: { auth_user_guid: this.user.getUserGuid() },
        select: { app_user_guid: true },
      });

      if (!appUser) {
        throw new Error("User not found.");
      }

      if (activeIndicator) {
        await this.create(targetEntityTypeCode, targetId, [appUser.app_user_guid]);
        return activeIndicator;
      }

      await this.prisma.subscription.updateMany({
        where: {
          target_entity_type_code: targetEntityTypeCode,
          target_id: targetId,
          app_user_guid: appUser.app_user_guid,
          active_ind: true,
        },
        data: {
          active_ind: false,
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        },
      });
      return activeIndicator;
    } catch (error) {
      this.logger.error("Error updating subscription:", error);
      throw error;
    }
  }

  async isSubscribed(targetEntityTypeCode: string, targetId: string): Promise<boolean> {
    const userGuid = this.user.getUserGuid();
    const subscription = await this.prisma.subscription.findFirst({
      where: {
        target_entity_type_code: targetEntityTypeCode,
        target_id: targetId,
        active_ind: true,
        app_user: { auth_user_guid: userGuid },
      },
      select: { subscription_guid: true },
    });
    return subscription !== null;
  }

  // If a user no longer has permission to a target entity, deactivate any subscription to that target.
  async deactivateIfLostAccess(activityType: string, activityIdentifier: string, agencyCode: string): Promise<void> {
    try {
      await this.prisma.subscription.updateMany({
        where: {
          target_entity_type_code: ActivityTypeToEventEntity[activityType],
          target_id: activityIdentifier,
          active_ind: true,
          app_user: {
            agency_code_ref: { not: agencyCode },
            app_user_activity_xref: {
              none: {
                activity_type: activityType,
                activity_identifier_ref: activityIdentifier,
                active_ind: true,
              },
            },
          },
        },
        data: {
          active_ind: false,
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        },
      });
    } catch (error) {
      this.logger.error("Error deactivating subscriptions:", error);
      throw error;
    }
  }
}
