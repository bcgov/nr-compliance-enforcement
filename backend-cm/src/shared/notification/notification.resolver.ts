import { Logger, UseGuards } from "@nestjs/common";
import { JwtRoleGuard } from "../../auth/jwtrole.guard";
import { JwtOrApiKeyGuard } from "../../auth/jwt-or-apikey.guard";
import { Args, Query, Mutation, Resolver } from "@nestjs/graphql";
import { Roles } from "../../auth/decorators/roles.decorator";
import { coreRoles } from "../../enum/role.enum";
import { GraphQLError } from "graphql";
import { NotificationService } from "./notification.service";
import { NotificationFilters, UpdateNotificationInput } from "./dto/notification";

@Resolver("Notification")
export class NotificationResolver {
  constructor(private readonly notificationService: NotificationService) {}
  private readonly logger = new Logger(NotificationResolver.name);

  @Query("searchNotifications")
  @UseGuards(JwtRoleGuard)
  @Roles(coreRoles)
  async search(
    @Args("page") page?: number,
    @Args("pageSize") pageSize?: number,
    @Args("filters") filters?: NotificationFilters,
  ) {
    try {
      return await this.notificationService.search(page, pageSize, filters);
    } catch (error) {
      this.logger.error(error);
      throw new GraphQLError("Error searching notifications", {
        extensions: {
          code: "INTERNAL_SERVER_ERROR",
        },
      });
    }
  }

  @Query("unreadNotificationCount")
  @UseGuards(JwtRoleGuard)
  @Roles(coreRoles)
  async countUnread(@Args("filters") filters?: NotificationFilters) {
    try {
      return await this.notificationService.countUnread(filters);
    } catch (error) {
      this.logger.error(error);
      throw new GraphQLError("Error counting unread notifications", {
        extensions: {
          code: "INTERNAL_SERVER_ERROR",
        },
      });
    }
  }

  @Mutation("updateNotificationsViewed")
  @UseGuards(JwtRoleGuard)
  @Roles(coreRoles)
  async updateViewed(@Args("notificationGuids") notificationGuids: string[]) {
    try {
      return await this.notificationService.updateViewed(notificationGuids);
    } catch (error) {
      this.logger.error(error);
      throw new GraphQLError("Error updating notifications viewed", {
        extensions: {
          code: "INTERNAL_SERVER_ERROR",
        },
      });
    }
  }

  @Mutation("updateNotification")
  @UseGuards(JwtRoleGuard)
  @Roles(coreRoles)
  async update(@Args("input") input: UpdateNotificationInput) {
    try {
      return await this.notificationService.update(input);
    } catch (error) {
      this.logger.error(error);
      throw new GraphQLError("Error updating notification", {
        extensions: {
          code: "INTERNAL_SERVER_ERROR",
        },
      });
    }
  }

  // This currently has no roles check since it is called by the event
  // worker using an api key (rather than a user token) which means
  // it has no roles to check against.
  @Mutation("generateNotifications")
  @UseGuards(JwtOrApiKeyGuard)
  async generate() {
    try {
      return await this.notificationService.generate();
    } catch (error) {
      this.logger.error(error);
      throw new GraphQLError("Error generating notifications", {
        extensions: {
          code: "INTERNAL_SERVER_ERROR",
        },
      });
    }
  }

  // This currently has no roles check since it is called by the event
  // worker using an api key (rather than a user token) which means
  // it has no roles to check against.
  @Mutation("deleteNotifications")
  @UseGuards(JwtOrApiKeyGuard)
  async delete() {
    try {
      return await this.notificationService.delete();
    } catch (error) {
      this.logger.error(error);
      throw new GraphQLError("Error deleting notifications", {
        extensions: {
          code: "INTERNAL_SERVER_ERROR",
        },
      });
    }
  }
}
