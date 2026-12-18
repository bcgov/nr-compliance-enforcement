import { Module } from "@nestjs/common";
import { DiaryDateService } from "./diary_date.service";
import { DiaryDateResolver } from "./diary_date.resolver";
import { PrismaModuleInvestigation } from "src/prisma/investigation/prisma.investigation.module";
import { PrismaModuleShared } from "../../prisma/shared/prisma.shared.module";
import { AutomapperModule } from "@automapper/nestjs";
import { UserModule } from "src/common/user.module";
import { InvestigationService } from "../investigation/investigation.service";
import { TaskService } from "../task/task.service";
import { CaseActivityService } from "src/shared/case_activity/case_activity.service";
import { EventPublisherService } from "src/event_publisher/event_publisher.service";
import { CaseFileService } from "src/shared/case_file/case_file.service";
import { PaginationUtility } from "src/common/pagination.utility";
import { SharedPrismaService } from "src/prisma/shared/prisma.shared.service";
import { CosGeoOrgUnitModule } from "src/shared/cos_geo_org_unit/cos_geo_org_unit.module";
import { AppUserActivityXrefModule } from "src/shared/app_user_activity_xref/app_user_activity_xref.module";
import { LegislationModule } from "src/shared/legislation/legislation.module";
import { SubscriptionModule } from "src/shared/subscription/subscription.module";

@Module({
  imports: [
    PrismaModuleInvestigation,
    PrismaModuleShared,
    AutomapperModule,
    UserModule,
    CosGeoOrgUnitModule,
    AppUserActivityXrefModule,
    LegislationModule,
    SubscriptionModule,
  ],
  providers: [
    DiaryDateResolver,
    DiaryDateService,
    TaskService,
    InvestigationService,
    SharedPrismaService,
    PaginationUtility,
    CaseFileService,
    EventPublisherService,
    CaseActivityService,
  ],
  exports: [DiaryDateService],
})
export class DiaryDateModule {}
