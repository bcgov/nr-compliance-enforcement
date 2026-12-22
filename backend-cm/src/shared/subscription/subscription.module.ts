import { Module } from "@nestjs/common";
import { PrismaModuleShared } from "../../prisma/shared/prisma.shared.module";
import { PrismaModuleInvestigation } from "../../prisma/investigation/prisma.investigation.module";
import { UserModule } from "../../common/user.module";
import { SubscriptionService } from "./subscription.service";
import { SubscriptionResolver } from "./subscription.resolver";

@Module({
  imports: [PrismaModuleShared, PrismaModuleInvestigation, UserModule],
  providers: [SubscriptionService, SubscriptionResolver],
  exports: [SubscriptionService],
})
export class SubscriptionModule {}
