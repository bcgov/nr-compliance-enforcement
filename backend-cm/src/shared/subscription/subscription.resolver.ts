import { Logger, NotFoundException, UseGuards } from "@nestjs/common";
import { JwtRoleGuard } from "../../auth/jwtrole.guard";
import { Args, Query, Mutation, Resolver } from "@nestjs/graphql";
import { Roles } from "../../auth/decorators/roles.decorator";
import { coreRoles } from "../../enum/role.enum";
import { GraphQLError } from "graphql";
import { SubscriptionService } from "./subscription.service";

// Not named Subscription because it's a reserved GraphQL word, annoyingly :/
@Resolver()
export class SubscriptionResolver {
  constructor(private readonly subscriptionService: SubscriptionService) {}
  private readonly logger = new Logger(SubscriptionResolver.name);

  @Query("isSubscribed")
  @UseGuards(JwtRoleGuard)
  @Roles(coreRoles)
  async isSubscribed(@Args("targetEntityTypeCode") targetEntityTypeCode: string, @Args("targetId") targetId: string) {
    try {
      return await this.subscriptionService.isSubscribed(targetEntityTypeCode, targetId);
    } catch (error) {
      this.logger.error(error);
      throw new GraphQLError("Error checking subscription", {
        extensions: {
          code: "INTERNAL_SERVER_ERROR",
        },
      });
    }
  }

  @Mutation("updateSubscription")
  @UseGuards(JwtRoleGuard)
  @Roles(coreRoles)
  async update(
    @Args("targetEntityTypeCode") targetEntityTypeCode: string,
    @Args("targetId") targetId: string,
    @Args("activeIndicator") activeIndicator: boolean,
  ) {
    try {
      return await this.subscriptionService.update(targetEntityTypeCode, targetId, activeIndicator);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new GraphQLError(error.message, { extensions: { code: "NOT_FOUND" } });
      }
      this.logger.error(error);
      throw new GraphQLError("Error updating subscription", {
        extensions: {
          code: "INTERNAL_SERVER_ERROR",
        },
      });
    }
  }
}
