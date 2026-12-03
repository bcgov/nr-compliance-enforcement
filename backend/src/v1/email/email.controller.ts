import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { EmailService } from "./email.service";
import { coreRoles } from "../../enum/role.enum";
import { Roles } from "../../auth/decorators/roles.decorator";
import { JwtRoleGuard } from "../../auth/jwtrole.guard";
import { Token } from "../../auth/decorators/token.decorator";
import { User } from "../../auth/decorators/user.decorator";
import { SendInvestigationCollaboratorEmailDto } from "./dto/send_investigation_collaborator_email.dto";
import { Public } from "../../auth/decorators/public.decorator";
import { ApiKeyGuard } from "../../auth/apikey.guard";

@UseGuards(JwtRoleGuard)
@ApiTags("email")
@Controller({
  path: "email",
  version: "1",
})
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Post("/investigation-collaborator")
  @Roles(coreRoles)
  async sendInvestigationCollaboratorEmail(
    @Body() sendInvestigationCollaboratorEmailDto: SendInvestigationCollaboratorEmailDto,
    @User() user,
    @Token() token,
  ) {
    return await this.emailService.sendInvestigationCollaboratorEmail(
      sendInvestigationCollaboratorEmailDto,
      user,
      token,
    );
  }

  // Called by the webeoc CHEFS hwc complaints, which are emailed to the ECC
  // instead of being added to NatSuite.
  @Post("/chefs-hwc-complaint")
  @Public()
  @UseGuards(ApiKeyGuard)
  async sendChefsHwcComplaintEmail(@Body() submission: Record<string, any>) {
    await this.emailService.sendChefsHwcNotification(submission);
  }
}
