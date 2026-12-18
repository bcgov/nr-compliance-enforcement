import { Module } from "@nestjs/common";
import { PrismaModuleInvestigation } from "../../prisma/investigation/prisma.investigation.module";
import { AutomapperModule } from "@automapper/nestjs";
import { UserModule } from "../../common/user.module";
import { EnforcementActionResolver } from "../../investigation/enforcement_action/enforcement_action.resolver";
import { EnforcementActionService } from "../../investigation/enforcement_action/enforcement_action.service";
import { ContraventionService } from "../../investigation/contravention/contravention.service";
import { InvestigationService } from "../investigation/investigation.service";
import { SharedPrismaService } from "src/prisma/shared/prisma.shared.service";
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
    AutomapperModule,
    UserModule,
    CosGeoOrgUnitModule,
    AppUserActivityXrefModule,
    LegislationModule,
    SubscriptionModule,
  ],
  providers: [
    EnforcementActionResolver,
    EnforcementActionService,
    ContraventionService,
    InvestigationService,
    SharedPrismaService,
    PaginationUtility,
    CaseFileService,
    EventPublisherService,
    CaseActivityService,
  ],
  exports: [EnforcementActionService],
})
export class EnforcementActionModule {}
