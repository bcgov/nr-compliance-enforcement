import { Module } from "@nestjs/common";
import { PrismaModuleInvestigation } from "../../prisma/investigation/prisma.investigation.module";
import { UserModule } from "../../common/user.module";
import { InvestigationPartyService } from "../investigation_party/investigation_party_service";
import { InvestigationPartyResolver } from "../investigation_party/investigation_party.resolver";
import { InvestigationModule } from "../investigation/investigation.module";
import { PrismaModuleShared } from "src/prisma/shared/prisma.shared.module";
import { PartyModule } from "src/shared/party/party.module";

@Module({
  imports: [PrismaModuleInvestigation, PrismaModuleShared, UserModule, InvestigationModule, PartyModule],
  providers: [InvestigationPartyResolver, InvestigationPartyService],
  exports: [InvestigationPartyService],
})
export class InvestigationPartyModule {}
