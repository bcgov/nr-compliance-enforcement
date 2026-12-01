import { Body, Controller, Logger, Post, Res, UseGuards } from "@nestjs/common";
import { Response } from "express";
import { DocumentService } from "./document.service";
import { JwtRoleGuard } from "../../auth/jwtrole.guard";
import { ApiTags } from "@nestjs/swagger";
import { coreRoles, Role } from "../../enum/role.enum";
import { Roles } from "../../auth/decorators/roles.decorator";
import { Token } from "../../auth/decorators/token.decorator";
import { ExportComplaintParameters } from "../../types/models/reports/export-complaint-parameters";
import { ExportTaskParameters } from "src/types/models/reports/export-task-parameters";
import { ExportContinuationReportParameters } from "src/types/models/reports/export-continuation-report";
import { ExportPartyParameters } from "src/types/reports/export-party-parameters";
import { ExportInvestigationParameters } from "src/types/models/reports/export-investigation-parameters";

@UseGuards(JwtRoleGuard)
@ApiTags("document")
@Controller({ path: "document", version: "1" })
export class DocumentController {
  private readonly logger = new Logger(DocumentController.name);

  constructor(private readonly service: DocumentService) {}

  // POST due to the fact that we are passing attachment information from the frontend rather than querying it from the backend
  @Post("/export-complaint")
  @Roles(coreRoles)
  async exportComplaint(
    @Body() model: ExportComplaintParameters,
    @Token() token: string,
    @Res() res: Response,
  ): Promise<void> {
    const id: string = model?.id ?? "unknown";
    const { type, fileName, tz, attachments } = model;
    try {
      const response = await this.service.exportComplaint(id, type, fileName, tz, attachments, token);

      if (!response?.data) {
        throw new Error(`exception: unable to export document for complaint: ${id}`);
      }

      const buffer = Buffer.from(response.data, "binary");

      res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=${model.fileName}`,
        "Content-Length": buffer.length,
      });

      res.end(buffer);
    } catch (error) {
      this.logger.error(`exception: unable to export document for complaint: ${id} - error: ${error}`);
      res.status(500).send(`exception: unable to export document for complaint: ${encodeURIComponent(id)}`);
    }
  }

  // POST due to the fact that we are passing attachment information from the frontend rather than querying it from the backend
  @Post("/export-task")
  @Roles(coreRoles)
  async exportTask(@Body() model: ExportTaskParameters, @Token() token: string, @Res() res: Response): Promise<void> {
    const { investigationGuid, taskId, fileName, tz, attachments } = model;
    try {
      const response = await this.service.exportTask(investigationGuid, taskId, fileName, tz, token, attachments);

      if (!response?.data) {
        throw new Error(`exception: unable to generate task document: ${taskId}`);
      }

      const buffer = Buffer.from(response.data, "binary");

      res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=${fileName}`,
        "Content-Length": buffer.length,
      });

      res.end(buffer);
    } catch (error) {
      this.logger.error(`exception: unable to generate task document: ${taskId} - error: ${error}`);
      res.status(500).send(`exception: unable to generate task document: ${encodeURIComponent(taskId)}`);
    }
  }

  @Post("/export-continuation-report")
  @Roles(coreRoles)
  async exportContinuationReport(
    @Body() model: ExportContinuationReportParameters,
    @Token() token: string,
    @Res() res: Response,
  ): Promise<void> {
    const { investigationGuid, fileName, tz } = model;
    try {
      const response = await this.service.exportContinuationReport(investigationGuid, fileName, tz, token);

      if (!response?.data) {
        throw new Error(`exception: unable to generate task document: ${investigationGuid}`);
      }

      const buffer = Buffer.from(response.data, "binary");

      res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=${fileName}`,
        "Content-Length": buffer.length,
      });

      res.end(buffer);
    } catch (error) {
      this.logger.error(`exception: unable to generate task document: ${investigationGuid} - error: ${error}`);
      res.status(500).send(`exception: unable to generate task document: ${encodeURIComponent(investigationGuid)}`);
    }
  }

  @Post("/export-party")
  @Roles(coreRoles, Role.PARTY_ACCESS)
  async exportParty(@Body() model: ExportPartyParameters, @Token() token: string, @Res() res: Response): Promise<void> {
    const { partyIdentifier, investigationGuid, fileName, tz } = model;
    try {
      const response = await this.service.exportParty(partyIdentifier, investigationGuid, fileName, tz, token);

      if (!response?.data) {
        throw new Error(`exception: unable to generate party document: ${partyIdentifier}`);
      }

      const buffer = Buffer.from(response.data, "binary");

      res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=${fileName}`,
        "Content-Length": buffer.length,
      });

      res.end(buffer);
    } catch (error) {
      this.logger.error(`exception: unable to generate party document: ${partyIdentifier} - error: ${error}`);
      res.status(500).send(`exception: unable to generate party document: ${encodeURIComponent(partyIdentifier)}`);
    }
  }

  @Post("/export-investigation")
  @Roles(coreRoles)
  async exportInvestigation(
    @Body() model: ExportInvestigationParameters,
    @Token() token: string,
    @Res() res: Response,
  ): Promise<void> {
    const { investigationGuid, sections, fileName, tz } = model;
    try {
      const response = await this.service.exportInvestigation(investigationGuid, sections, fileName, tz, token);

      if (!response?.data) {
        throw new Error(`exception: unable to generate investigation document: ${investigationGuid}`);
      }

      const buffer = Buffer.from(response.data, "binary");

      res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=${fileName}`,
        "Content-Length": buffer.length,
      });

      res.end(buffer);
    } catch (error) {
      this.logger.error(`exception: unable to generate investigation document: ${investigationGuid} - error: ${error}`);
      res
        .status(500)
        .send(`exception: unable to generate investigation document: ${encodeURIComponent(investigationGuid)}`);
    }
  }
}
