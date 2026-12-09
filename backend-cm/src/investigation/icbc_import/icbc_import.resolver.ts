import { Resolver, Query, Mutation, Args } from "@nestjs/graphql";
import { Logger, UseGuards } from "@nestjs/common";
import { GraphQLError } from "graphql";
import { JwtRoleGuard } from "../../auth/jwtrole.guard";
import { Role } from "../../enum/role.enum";
import { Roles } from "../../auth/decorators/roles.decorator";
import { IcbcImportService } from "src/investigation/icbc_import/icbc_import.service";
import { IcbcImportInput } from "src/investigation/icbc_import/dto/icbc_import";

@UseGuards(JwtRoleGuard)
@Resolver("IcbcImport")
export class IcbcImportResolver {
  constructor(private readonly icbcImportService: IcbcImportService) {}
  private readonly logger = new Logger(IcbcImportResolver.name);

  @Query("icbcImports")
  @Roles(Role.GLOBAL_ADMINISTRATOR)
  async findMany() {
    try {
      return await this.icbcImportService.findMany();
    } catch (error) {
      this.logger.error("Error fetching ICBC imports:", error?.message ?? error);
      throw new GraphQLError("Error fetching ICBC imports", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }
  }

  @Query("icbcImportValidation")
  @Roles(Role.GLOBAL_ADMINISTRATOR)
  async validate(@Args("input") input: IcbcImportInput) {
    try {
      return await this.icbcImportService.validate(input);
    } catch (error) {
      this.logger.error("Validate ICBC import error:", error?.message ?? error);
      throw new GraphQLError("Error validating ICBC import", {
        extensions: { code: "INTERNAL_SERVER_ERROR", originalError: error.message },
      });
    }
  }

  @Mutation("createIcbcImport")
  @Roles(Role.GLOBAL_ADMINISTRATOR)
  async create(@Args("input") input: IcbcImportInput) {
    try {
      return await this.icbcImportService.create(input);
    } catch (error) {
      this.logger.error("Create ICBC import error:", error?.message ?? error);
      throw new GraphQLError("Error creating ICBC import", {
        extensions: { code: "INTERNAL_SERVER_ERROR", originalError: error.message },
      });
    }
  }
}
