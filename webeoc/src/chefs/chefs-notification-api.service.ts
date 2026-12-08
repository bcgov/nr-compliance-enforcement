import { Injectable, Logger } from "@nestjs/common";
import axios from "axios";
import { CHEFS_NOTIFICATION_APIS } from "src/common/constants";
import { Complaint } from "src/types/complaint-type";

@Injectable()
export class ChefsNotificationApiService {
  private readonly logger = new Logger(ChefsNotificationApiService.name);
  private readonly _apiConfig = {
    headers: {
      "x-api-key": process.env.COMPLAINTS_API_KEY,
    },
  };

  // Asks the NatSuite backend to email a human wildlife conflict report to the ECC.
  async sendHumanWildlifeConflictReport(submission: Complaint, submissionId: string): Promise<void> {
    const apiUrl = `${process.env.COMPLAINTS_MANAGEMENT_API_URL}/${CHEFS_NOTIFICATION_APIS.HWC_COMPLAINT}`;
    this.logger.debug(`Sending human wildlife conflict report for CHEFS submission ${submissionId} to the ECC`);
    try {
      await axios.post(apiUrl, submission, this._apiConfig);
    } catch (error) {
      this.logger.error(`CHEFS_INTAKE_ERROR Submission ${submissionId}: Error sending report to the ECC:`, error);
      throw error;
    }
  }
}
