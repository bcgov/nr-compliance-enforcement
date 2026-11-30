import { Injectable, Logger } from "@nestjs/common";
import { CdogsService } from "../../external_api/cdogs/cdogs.service";
import { ComplaintService } from "../complaint/complaint.service";
import { Attachment, AttachmentType } from "../../types/models/general/attachment";
import { COMPLAINT_TYPE } from "src/types/models/complaints/complaint-type";
import { REPORT_TYPE } from "src/types/models/reports/report-type";
import { getTask, getContinuationReportActivities } from "src/external_api/investigation/investigation_data";
import { getInvestigationPartyReportData, getPartyReportData } from "src/external_api/party/party_report_data";
import { InvestigationReportSection } from "src/types/models/reports/export-investigation-parameters";
import { getInvestigationReportData } from "src/external_api/investigation/investigation_report_data";

@Injectable()
export class DocumentService {
  private readonly logger = new Logger(DocumentService.name);

  constructor(
    private readonly cdogs: CdogsService,
    private readonly ceds: ComplaintService,
  ) {}

  exportComplaint = async (id: string, type: COMPLAINT_TYPE, fileName: string, tz, attachments, token) => {
    const complaintsAttachments = attachments?.complaintsAttachments ?? [];
    const outcomeAttachments = attachments?.outcomeAttachments ?? [];

    const combinedAttachments: Attachment[] = [
      ...complaintsAttachments.map((item, index) => {
        return {
          type: AttachmentType.COMPLAINT_ATTACHMENT,
          user: item.createdBy,
          name: decodeURIComponent(item.name),
          date: item.createdAt,
          sequenceId: index,
        } as Attachment;
      }),
      ...outcomeAttachments.map((item, index) => {
        return {
          type: AttachmentType.OUTCOME_ATTACHMENT,
          date: item.createdAt,
          name: decodeURIComponent(item.name),
          user: item.createdBy,
          sequenceId: index,
        } as Attachment;
      }),
    ];

    try {
      //-- get the complaint from the system, but do not include anything other
      const data = await this.ceds.getReportData(id, type, tz, token, combinedAttachments);

      //--
      return await this.cdogs.generate(fileName, data, type as REPORT_TYPE);
    } catch (error) {
      this.logger.error(`exception: unable to export document for complaint: ${id} - error: ${error}`);
      throw new Error(`exception: unable to export document for complaint: ${id} - error: ${error}`);
    }
  };

  exportTask = async (
    investigationGuid: string,
    taskId: string,
    fileName: string,
    tz: string,
    token: string,
    attachments: Attachment[],
  ) => {
    try {
      const data = await getTask(token, taskId, investigationGuid, tz, attachments);
      return await this.cdogs.generate(fileName, data, REPORT_TYPE.TASK_DEFINITION);
    } catch (error) {
      this.logger.error(
        `exception: unable to generate ${REPORT_TYPE.TASK_DEFINITION} document: ${taskId} - error: ${error}`,
      );
      throw new Error(
        `exception: unable to generate ${REPORT_TYPE.TASK_DEFINITION} document: ${taskId} - error: ${error}`,
      );
    }
  };

  exportContinuationReport = async (investigationGuid: string, fileName: string, tz: string, token: string) => {
    try {
      const data = await getContinuationReportActivities(token, investigationGuid, tz);
      return await this.cdogs.generate(fileName, data, REPORT_TYPE.CONTINUATION);
    } catch (error) {
      this.logger.error(
        `exception: unable to generate ${REPORT_TYPE.CONTINUATION} document: ${investigationGuid} - error: ${error}`,
      );
      throw new Error(
        `exception: unable to generate ${REPORT_TYPE.CONTINUATION} document: ${investigationGuid} - error: ${error}`,
      );
    }
  };

  exportParty = async (
    partyIdentifier: string,
    investigationGuid: string | undefined,
    fileName: string,
    tz: string,
    token: string,
  ) => {
    try {
      const data = investigationGuid
        ? await getInvestigationPartyReportData(token, investigationGuid, partyIdentifier, tz)
        : await getPartyReportData(token, partyIdentifier, tz);
      return await this.cdogs.generate(fileName, data, REPORT_TYPE.PARTY);
    } catch (error) {
      this.logger.error(
        `exception: unable to generate ${REPORT_TYPE.PARTY} document: ${partyIdentifier} - error: ${error}`,
      );
      throw new Error(
        `exception: unable to generate ${REPORT_TYPE.PARTY} document: ${partyIdentifier} - error: ${error}`,
      );
    }
  };

  exportInvestigation = async (
    investigationGuid: string,
    sections: InvestigationReportSection[],
    fileName: string,
    tz: string,
    token: string,
  ) => {
    try {
      const data = await getInvestigationReportData(token, investigationGuid, sections, tz);
      return await this.cdogs.generate(fileName, data, REPORT_TYPE.INVESTIGATION);
    } catch (error) {
      this.logger.error(
        `exception: unable to generate ${REPORT_TYPE.INVESTIGATION} document: ${investigationGuid} - error: ${error}`,
      );
      throw new Error(
        `exception: unable to generate ${REPORT_TYPE.INVESTIGATION} document: ${investigationGuid} - error: ${error}`,
      );
    }
  };
}
