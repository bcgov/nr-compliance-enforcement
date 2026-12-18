import { Module } from "@nestjs/common";
import { TaskService } from "./task.service";
import { TaskResolver } from "./task.resolver";
import { PrismaModuleInvestigation } from "../../prisma/investigation/prisma.investigation.module";
import { UserModule } from "../../common/user.module";
import { InvestigationService } from "../investigation/investigation.service";
import { PrismaModuleShared } from "src/prisma/shared/prisma.shared.module";
import { PaginationUtility } from "src/common/pagination.utility";
import { CaseFileService } from "src/shared/case_file/case_file.service";
import { EventPublisherService } from "src/event_publisher/event_publisher.service";
import { CaseActivityService } from "src/shared/case_activity/case_activity.service";
import { CosGeoOrgUnitModule } from "src/shared/cos_geo_org_unit/cos_geo_org_unit.module";
import { AppUserActivityXrefModule } from "src/shared/app_user_activity_xref/app_user_activity_xref.module";
import { LegislationModule } from "src/shared/legislation/legislation.module";
import { SubscriptionModule } from "src/shared/subscription/subscription.module";

@Module({
  imports: [
    PrismaModuleInvestigation,
    PrismaModuleShared,
    UserModule,
    CosGeoOrgUnitModule,
    AppUserActivityXrefModule,
    LegislationModule,
    SubscriptionModule,
  ],
  providers: [
    TaskResolver,
    TaskService,
    InvestigationService,
    PaginationUtility,
    CaseFileService,
    EventPublisherService,
    CaseActivityService,
  ],
  exports: [TaskService],
})
export class TaskModule {}
