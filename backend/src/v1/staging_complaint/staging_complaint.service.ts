import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Brackets, Repository, SelectQueryBuilder } from "typeorm";
import { StagingStatusCodeEnum } from "../../enum/staging_status_code.enum";
import { StagingStatusCode } from "../staging_status_code/entities/staging_status_code.entity";
import { StagingActivityCodeEnum } from "../../enum/staging_activity_code.enum";
import { StagingActivityCode } from "../staging_activity_code/entities/staging_activity_code.entity";
import { WebEOCComplaint } from "../../types/webeoc-complaint";
import { StagingComplaint } from "./entities/staging_complaint.entity";
import { ACTION_TAKEN_ACTION_TYPES, ACTION_TAKEN_TYPES, WEBEOC_REPORT_TYPE } from "../../types/constants";
import { WebEOCComplaintUpdate } from "../../types/webeoc-complaint-update";
import { isEqual, omit } from "lodash";
import { Complaint } from "../complaint/entities/complaint.entity";
import { ComplaintUpdate } from "../complaint_updates/entities/complaint_updates.entity";
import { format } from "date-fns-tz";
import { EmailService } from "../email/email.service";
import { BcGeoCoderService } from "src/external_api/bc_geo_coder/bc_geo_coder.service";

@Injectable()
export class StagingComplaintService {
  private readonly WEBEOC_USER = "WebEOC";

  private readonly logger = new Logger(StagingComplaintService.name);

  constructor(
    @InjectRepository(StagingComplaint)
    private repository: Repository<StagingComplaint>,

    @InjectRepository(Complaint)
    private complaintRepository: Repository<Complaint>,

    @InjectRepository(ComplaintUpdate)
    private complaintUpdateRepository: Repository<ComplaintUpdate>,

    private readonly emailService: EmailService,
    private readonly bcGeoCoderService: BcGeoCoderService,
  ) {}

  // Creates a new Complaint record in the staging table based on data retrieved from WebEOC.  The new complaint is created based off of the data in the staging table
  async stageNewComplaint(stagingComplaint: WebEOCComplaint): Promise<StagingComplaint> {
    // CHEFS complaints arrive without an incident number. If this submission was already staged (a redelivered
    // message), reuse that staged complaint instead of generating a second incident number.
    if (!stagingComplaint.incident_number) {
      const existingChefsComplaint = await this._findStagedChefsComplaint(stagingComplaint.chefs_submission_id);
      if (existingChefsComplaint) {
        return existingChefsComplaint;
      }
      stagingComplaint.incident_number = await this._generateChefsComplaintIdentifier();
    }

    // find the most recent staged complaint (if there is one).  We use this information to determine if the incoming
    // webeoc complaint is new, an edit, or something that already exists.  We get the most recently updated
    // one because there may be multiple edits, and we want to compare the incoming complaint against the most recent
    // edited complaint
    const existingStagingComplaint = await this.repository
      .createQueryBuilder("stagingComplaint")
      .leftJoinAndSelect("stagingComplaint.stagingActivityCode", "stagingActivityCode")
      .where("stagingComplaint.complaintIdentifer = :complaintIdentifier", {
        complaintIdentifier: stagingComplaint.incident_number,
      })
      .andWhere("stagingActivityCode.stagingActivityCode IN (:...activityCodes)", {
        activityCodes: ["INSERT", "EDIT"],
      })
      .orderBy("stagingComplaint.update_utc_timestamp", "DESC")
      .getOne();

    // the incoming complaint may be an edit, let's check for that.  If it is an edit, we need to create this as an edit record in the staging table
    const existingComplaintJson = existingStagingComplaint?.complaintJsonb as WebEOCComplaint;

    // ignore non HWCR/ERS/GIR complaints
    if (
      stagingComplaint.report_type !== WEBEOC_REPORT_TYPE.HWCR &&
      stagingComplaint.report_type !== WEBEOC_REPORT_TYPE.ERS &&
      stagingComplaint.report_type !== WEBEOC_REPORT_TYPE.GIR
    ) {
      return;
    }

    // Populate missing coordinates before the edit comparison, so an unchanged resend matches the previously staged
    // complaint and an edit never clears coordinates that were populated earlier
    await this._populateMissingCoordinates(stagingComplaint, existingComplaintJson);

    // The complaint doesn't exist in staging, so create it
    if (!existingComplaintJson) {
      return await this._createNewComplaintInStaging(stagingComplaint, StagingActivityCodeEnum.INSERT);
    }

    // see if the incoming complaint is different than the most recent complaint in staging
    const editIndicator = !this._compareWebEOCComplaints(stagingComplaint, existingComplaintJson);

    // if the incoming webeoc record is an edit, then create this in the staging table as an edit
    if (editIndicator) {
      return await this._createNewComplaintInStaging(stagingComplaint, StagingActivityCodeEnum.EDIT);
    } else {
      // if it's not an edit, that means the complaints are the same, so don't recreate in staging
      return;
    }
  }

  // Finds the complaint already staged for a CHEFS submission, so a redelivered submission isn't staged twice.
  private _findStagedChefsComplaint(chefsSubmissionId: string): Promise<StagingComplaint | null> {
    if (!chefsSubmissionId) {
      return Promise.resolve(null);
    }

    return this.repository
      .createQueryBuilder("stagingComplaint")
      .where(`stagingComplaint.complaint_jsonb ->> 'chefs_submission_id' = :chefsSubmissionId`, { chefsSubmissionId })
      .getOne();
  }

  // Generates a CHEFS complaint identifier (yy-8xxxxx) from the CHEFS complaint sequence.
  private async _generateChefsComplaintIdentifier(): Promise<string> {
    const [{ nextval }] = await this.repository.manager.query("SELECT nextval('complaint.chefs_complaint_sequence')");
    const prefix = format(new Date(), "yy");
    return `${prefix}-${nextval}`;
  }

  // WebEOC and CHEFS complaints may arrive with an address but no coordinates.  When that happens and the address and
  // community match the previously staged complaint, reuse its coordinates.  Otherwise try to populate the coordinates
  // from the BC Geocoder.  Coordinates that were provided are never changed, and if geocoding doesn't return a
  // confident match the complaint is staged without coordinates.
  private async _populateMissingCoordinates(
    stagingComplaint: WebEOCComplaint,
    existingComplaintJson?: WebEOCComplaint,
  ): Promise<void> {
    if (stagingComplaint.address_coordinates_lat?.trim() && stagingComplaint.address_coordinates_long?.trim()) {
      return;
    }

    const isSameLocation =
      existingComplaintJson?.address === stagingComplaint.address &&
      existingComplaintJson?.cos_area_community === stagingComplaint.cos_area_community;

    if (isSameLocation) {
      stagingComplaint.address_coordinates_lat = existingComplaintJson.address_coordinates_lat;
      stagingComplaint.address_coordinates_long = existingComplaintJson.address_coordinates_long;
      return;
    }

    const coordinates = await this.bcGeoCoderService.findConfidentCoordinates(
      stagingComplaint.cos_area_community,
      stagingComplaint.address,
    );

    if (coordinates) {
      const [longitude, latitude] = coordinates;
      stagingComplaint.address_coordinates_lat = String(latitude);
      stagingComplaint.address_coordinates_long = String(longitude);
    }
  }

  // create a new staged record, using a staging activity code
  async _createNewComplaintInStaging(
    stagingComplaint: WebEOCComplaint,
    stagingActivityCode: StagingActivityCodeEnum,
  ): Promise<StagingComplaint> {
    const newStagingComplaint = this.repository.create();
    const currentDate = new Date();
    newStagingComplaint.stagingStatusCode = { stagingStatusCode: StagingStatusCodeEnum.PENDING } as StagingStatusCode;
    newStagingComplaint.stagingActivityCode = {
      stagingActivityCode: stagingActivityCode,
    } as StagingActivityCode;
    newStagingComplaint.complaintIdentifer = stagingComplaint.incident_number;
    newStagingComplaint.complaintJsonb = stagingComplaint;
    newStagingComplaint.createUserId = this.WEBEOC_USER;
    newStagingComplaint.createUtcTimestamp = currentDate;
    newStagingComplaint.updateUserId = this.WEBEOC_USER;
    newStagingComplaint.updateUtcTimestamp = currentDate;

    await this.repository.save(newStagingComplaint);
    return newStagingComplaint;
  }

  // Given two WebEOCComplaint objects, compare them and return true if they're the same.  This function
  // ignores some attributes (specifically the back_number_of* attributes)
  _compareWebEOCComplaints = (complaint1: WebEOCComplaint, complaint2: WebEOCComplaint): boolean => {
    // Attributes to ignore, if these are changed we don't consider it an edit
    const attributesToIgnore = [
      "back_number_of_days",
      "back_number_of_hours",
      "back_number_of_minutes",
      "status",
      "entrydate", // WebEOC will update the following 3 fields when entering an action taken
      "positionname",
      "username",
    ];

    // Omit the attributes to ignore
    const complaint1Filtered = omit(complaint1, attributesToIgnore);
    const complaint2Filtered = omit(complaint2, attributesToIgnore);

    // If both are null or undefined, return true
    if (!complaint1 && !complaint2) {
      return true;
    }

    // If one is null or undefined, return false
    if (!complaint1 || !complaint2) {
      return false;
    }

    // Perform deep comparison
    return isEqual(complaint1Filtered, complaint2Filtered);
  };

  // Given two StagingComplaint objects, compare them and return true if they're the same.  This function
  // ignores some attributes (specifically the back_number_of* attributes)
  _compareWebEOCComplaintUpdates = (complaint1: WebEOCComplaintUpdate, complaint2: WebEOCComplaintUpdate): boolean => {
    // Attributes to ignore
    const attributesToIgnore = ["back_number_of_days", "back_number_of_hours", "back_number_of_minutes"];

    // Omit the attributes to ignore
    const complaint1Filtered = omit(complaint1, attributesToIgnore);
    const complaint2Filtered = omit(complaint2, attributesToIgnore);

    // If both are null or undefined, return true
    if (!complaint1 && !complaint2) {
      return true;
    }

    // If one is null or undefined, return false
    if (!complaint1 || !complaint2) {
      return false;
    }

    // Perform deep comparison
    return isEqual(complaint1Filtered, complaint2Filtered);
  };

  // Creates a Complaint Update in the staging table.  Used when WebEOC creates a complaint update.
  async stageUpdateComplaint(stagingComplaint: WebEOCComplaintUpdate): Promise<StagingComplaint> {
    const currentDate = new Date();
    // ignore existing updates of the same incident number and update number, they already exist in the staging table
    const previousUpdate = await this.repository
      .createQueryBuilder("stagingComplaint")
      .leftJoinAndSelect("stagingComplaint.stagingActivityCode", "stagingActivityCode")
      .where("stagingComplaint.complaintIdentifer = :complaintIdentifier", {
        complaintIdentifier: stagingComplaint.parent_incident_number,
      })
      .andWhere("stagingActivityCode.stagingActivityCode = :activityCode", { activityCode: "UPDATE" })
      .andWhere(
        new Brackets((qb) => {
          qb.where("stagingComplaint.complaint_jsonb @> :updateNumber", {
            updateNumber: { update_number: stagingComplaint.update_number },
          }).orWhere("stagingComplaint.complaint_jsonb IS NULL");
        }),
      )
      .orderBy("stagingComplaint.update_utc_timestamp", "DESC")
      .getOne();

    const previousUpdateJSON = previousUpdate?.complaintJsonb as WebEOCComplaintUpdate;

    // ignore duplicates
    if (this._compareWebEOCComplaintUpdates(previousUpdateJSON, stagingComplaint)) {
      return;
    }

    const newStagingComplaint = this.repository.create();
    newStagingComplaint.stagingStatusCode = { stagingStatusCode: StagingStatusCodeEnum.PENDING } as StagingStatusCode;
    newStagingComplaint.stagingActivityCode = {
      stagingActivityCode: StagingActivityCodeEnum.UPDATE,
    } as StagingActivityCode;
    newStagingComplaint.complaintIdentifer = stagingComplaint.parent_incident_number;
    newStagingComplaint.complaintJsonb = stagingComplaint;
    newStagingComplaint.createUserId = this.WEBEOC_USER;
    newStagingComplaint.createUtcTimestamp = currentDate;
    newStagingComplaint.updateUserId = this.WEBEOC_USER;
    newStagingComplaint.updateUtcTimestamp = currentDate;

    await this.repository.save(newStagingComplaint);
    return newStagingComplaint;
  }

  async processWebEOCComplaint(complaintIdentifier: string): Promise<any> {
    // Look this up before processing, while the staged insert is still pending, so a complaint is only notified once.
    const pendingChefsSubmission = await this._findPendingChefsSubmission(complaintIdentifier);

    await this.repository.manager.query('SELECT "complaint".insert_complaint_from_staging($1)', [complaintIdentifier]);
    await this.repository.manager.query('SELECT "complaint".edit_complaint_using_webeoc_complaint($1)', [
      complaintIdentifier,
    ]);

    if (pendingChefsSubmission) {
      // Don't make ingestion wait on, or fail because of, the email.
      this._notifyNewChefsComplaint(complaintIdentifier, pendingChefsSubmission).catch((error) =>
        this.logger.error(`Failed to send new complaint notification for ${complaintIdentifier}: ${error}`),
      );
    }
  }

  // Returns the staged submission if this is a CHEFS complaint that hasn't been moved to the complaint tables yet.
  private async _findPendingChefsSubmission(complaintIdentifier: string): Promise<WebEOCComplaint | undefined> {
    const pendingInsert = await this.repository
      .createQueryBuilder("stagingComplaint")
      .leftJoin("stagingComplaint.stagingActivityCode", "stagingActivityCode")
      .leftJoin("stagingComplaint.stagingStatusCode", "stagingStatusCode")
      .where("stagingComplaint.complaintIdentifer = :complaintIdentifier", { complaintIdentifier })
      .andWhere("stagingActivityCode.stagingActivityCode = :activityCode", {
        activityCode: StagingActivityCodeEnum.INSERT,
      })
      .andWhere("stagingStatusCode.stagingStatusCode = :statusCode", { statusCode: StagingStatusCodeEnum.PENDING })
      .getOne();

    const submission = pendingInsert?.complaintJsonb as WebEOCComplaint & { chefs_confirmation_id?: string };
    // Only CHEFS submissions carry a CHEFS confirmation id.
    return submission?.chefs_confirmation_id ? submission : undefined;
  }

  private async _notifyNewChefsComplaint(complaintIdentifier: string, submission: WebEOCComplaint): Promise<void> {
    const complaint = await this.complaintRepository
      .createQueryBuilder("complaint")
      .select([
        "complaint.complaint_identifier",
        "complaint.owned_by_agency_code_ref",
        "complaint.geo_organization_unit_code",
        "complaint.park_guid",
      ])
      .where("complaint.complaint_identifier = :complaintIdentifier", { complaintIdentifier })
      .getOne();

    // The staging function records failures on the staging row instead of throwing, so check the complaint exists.
    if (!complaint) {
      this.logger.warn(`Complaint ${complaintIdentifier} was not created, so no new complaint notification was sent`);
      return;
    }

    await this.emailService.sendNewComplaintNotification({
      complaintId: complaint.complaint_identifier,
      complaintType: submission.report_type,
      agencyCode: complaint.owned_by_agency_code_ref,
      communityCode: complaint.geo_organization_unit_code,
      parkGuid: complaint.park_guid,
      submission,
    });
  }

  async processWebEOCComplaintUpdate(complaintIdentifier: string, updateNumber: number): Promise<any> {
    await this.repository.manager.query('SELECT "complaint".insert_complaint_update_from_staging($1, $2)', [
      complaintIdentifier,
      updateNumber,
    ]);
  }

  private _findComplaintIdByWebeocId = async (webeocId: string): Promise<string> => {
    try {
      const result = (await this.complaintRepository
        .createQueryBuilder("complaint")
        .where("complaint.webeoc_identifier = :webeocId", { webeocId })
        .select("complaint.complaint_identifier")
        .orderBy("complaint.update_utc_timestamp", "DESC")
        .getOne()) as Complaint;

      return result?.complaint_identifier;
    } catch (error) {
      this.logger.error(`Unable to find parent complaint for action-taken webeocId: ${webeocId}: error: ${error}`);
      throw Error(`Unable to find parent complaint for action-taken webeocId: ${webeocId}`);
    }
  };

  private _findComplaintUpdateIdByWebeocId = async (webeocId: string): Promise<string> => {
    try {
      const result = (await this.complaintUpdateRepository
        .createQueryBuilder("update")
        .where("update.webeoc_identifier = :webeocId", { webeocId })
        .orderBy("update.update_utc_timestamp", "DESC")
        .getOne()) as ComplaintUpdate;

      return result?.complaintId;
    } catch (error) {
      this.logger.error(
        `Unable to find parent complaint update for action-taken-update webeocId: ${webeocId}: error: ${error}`,
      );
      throw Error(`Unable to find parent complaint update for action-taken-update webeocId: ${webeocId}`);
    }
  };

  private _findActionTakenStagingIdByWebeocId = async (webeocId: string, dataid: number): Promise<string> => {
    try {
      let builder: SelectQueryBuilder<StagingComplaint> = this.repository
        .createQueryBuilder("stg")
        .where(`stg.complaint_jsonb ->> 'webeocId' = :webeocId`, { webeocId });

      if (dataid) {
        builder.andWhere(`stg.complaint_jsonb ->> 'dataid' = :dataid`, { dataid });
      }

      const result = await builder.getOne();

      return result.stagingComplaintGuid;
    } catch (error) {}
  };

  //-- staging and processing functionality
  //-- add any type of object to the staging table so that it can be processed and added to the correct type
  stageObject = async (type: string, entity: any) => {
    const _hasExistingActionTaken = async (complaintId: string, dataId: number, type: string): Promise<boolean> => {
      try {
        const result: StagingComplaint = await this.repository
          .createQueryBuilder("staging")
          .where("staging.complaint_identifier = :complaintId", { complaintId })
          .andWhere("staging.staging_activity_code = :status", { status: type })
          .andWhere(`staging.complaint_jsonb ->> 'dataid' = :dataId`, { dataId })
          .getOne();

        if (result === null) {
          return false;
        } else {
          return true;
        }
      } catch (error) {
        this.logger.error(`Unable to find an action-taken for complaint: ${complaintId}: error: ${error}`);
        throw Error(`Unable to find an action-taken for complaint: ${complaintId}`);
      }
    };

    const _stageActionTaken = async (entity: any, activityCode: string): Promise<StagingComplaint> => {
      const current = new Date();
      const { complaintId: complaintIdentifer } = entity;

      try {
        let item = this.repository.create();

        item = {
          ...item,
          stagingStatusCode: { stagingStatusCode: StagingStatusCodeEnum.PENDING } as StagingStatusCode,
          stagingActivityCode: { stagingActivityCode: activityCode } as StagingActivityCode,
          complaintIdentifer,
          complaintJsonb: entity,
          createUserId: this.WEBEOC_USER,
          updateUserId: this.WEBEOC_USER,
          createUtcTimestamp: current,
          updateUtcTimestamp: current,
        };

        await this.repository.save(item);
        return item;
      } catch (error) {
        this.logger.error(
          `Unable to add ${activityCode} - ${complaintIdentifer} object to the staging table: error: ${error}`,
        );
      }
    };

    const _findComplaintUpdateGuidByWebeocId = async (webeocId: string): Promise<string> => {
      try {
        const result = (await this.complaintUpdateRepository
          .createQueryBuilder("update")
          .where("update.webeoc_identifier = :webeocId", { webeocId })
          .orderBy("update.update_utc_timestamp", "DESC")
          .getOne()) as ComplaintUpdate;

        return result?.complaintUpdateGuid;
      } catch (error) {
        this.logger.error(
          `Unable to find parent complaint update for action-taken-update webeocId: ${webeocId}: error: ${error}`,
        );
        throw Error(`Unable to find parent complaint update for action-taken-update webeocId: ${webeocId}`);
      }
    };

    try {
      const { dataid } = entity;

      if (type === ACTION_TAKEN_TYPES.ACTION_TAKEN) {
        //-- check to see if there is a duplicate action-taken
        const complaintId = await this._findComplaintIdByWebeocId(entity["webeocId"]);
        this.logger.log("webeocId: ", entity["webeocId"]);

        if (complaintId !== undefined) {
          const hasExisting = await _hasExistingActionTaken(
            complaintId,
            dataid,
            ACTION_TAKEN_ACTION_TYPES.CREATE_ACTION_TAKEN,
          );

          //-- I'm not sure this is right the original story CE-618 isn't
          //-- exactly clear on how to handle an edit
          if (hasExisting) {
            //-- do we update the existing action taken?
          } else {
            const actionTaken = { ...entity, complaintId };
            const result = await _stageActionTaken(actionTaken, ACTION_TAKEN_ACTION_TYPES.CREATE_ACTION_TAKEN);
            if (result) {
              //-- when an action is staged a message should be sent back to the webeoc project
              //-- to fire off the next task, to promote the action-taken from staging table to
              //-- action-taken table
            }
          }
        }
      } else if (type === ACTION_TAKEN_TYPES.ACTION_TAKEN_UPDATE) {
        const complaintId = await this._findComplaintUpdateIdByWebeocId(entity["webeocId"]);
        const complaintUpdateGuid = await _findComplaintUpdateGuidByWebeocId(entity["webeocId"]);

        if (complaintId !== undefined) {
          const hasExisting = await _hasExistingActionTaken(
            complaintId,
            dataid,
            ACTION_TAKEN_ACTION_TYPES.UPDATE_ACTION_TAKEN,
          );

          //-- I'm not sure this is right the original story CE-618 isn't
          //-- exactly clear on how to handle an edit
          if (hasExisting) {
            //-- do we update the existing action taken?
          } else {
            const actionTaken = { ...entity, complaintId, complaintUpdateGuid };
            const result = await _stageActionTaken(actionTaken, ACTION_TAKEN_ACTION_TYPES.UPDATE_ACTION_TAKEN);
            if (result) {
              //-- when an action is staged a message should be sent back to the webeoc project
              //-- to fire off the next task, to promote the action-taken-update from staging table to
              //-- action-taken table
            }
          }
        }
      }
    } catch (error) {
      this.logger.error(
        `Unable to stage ${type}: ${JSON.stringify(entity)} unable to identify parent complaint: ${error}`,
      );
    }
  };

  processObject = async (type: string, webeocId: string, dataid?: number) => {
    let stagingId = await this._findActionTakenStagingIdByWebeocId(webeocId, dataid);

    if (stagingId !== undefined) {
      await this.repository.manager.query("SELECT process_staging_activity_taken($1, $2)", [stagingId, type]);
    } else {
      this.logger.error(`unable to find staging object for webeocid: ${webeocId} - ${type}`);
    }
  };
}
