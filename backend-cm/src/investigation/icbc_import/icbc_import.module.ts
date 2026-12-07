import { Module } from "@nestjs/common";
import { UserModule } from "src/common/user.module";
import { IcbcImportResolver } from "src/investigation/icbc_import/icbc_import.resolver";
import { IcbcImportService } from "src/investigation/icbc_import/icbc_import.service";
import { PrismaModuleInvestigation } from "src/prisma/investigation/prisma.investigation.module";

@Module({
  imports: [PrismaModuleInvestigation, UserModule],
  providers: [IcbcImportResolver, IcbcImportService],
  exports: [IcbcImportService],
})
export class IcbcImportModule {}
