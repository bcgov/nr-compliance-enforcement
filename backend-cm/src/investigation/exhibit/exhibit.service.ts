import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { InvestigationPrismaService } from "../../prisma/investigation/prisma.investigation.service";
import { InjectMapper } from "@automapper/nestjs";
import { Mapper } from "@automapper/core";
import { exhibit } from "../../../prisma/investigation/generated/exhibit";
import { CreateUpdateExhibitInput, Exhibit, ExhibitFilters, ExhibitResult } from "./dto/exhibit";
import { UserService } from "../../common/user.service";
import { PaginationUtility } from "../../common/pagination.utility";
import { withRlsTransaction } from "../../pg-session-extension/with-rls-transaction";
import { TaskService } from "src/investigation/task/task.service";

const SEIZED_PROPERTY_TYPE = "S";

const SEIZED_FROM_PARTY_INCLUDE = {
  include: {
    investigation_person: { where: { active_ind: true } },
    investigation_business: { where: { active_ind: true } },
    investigation_contact_method: { where: { active_ind: true } },
    investigation_address: {
      where: { active_ind: true },
      include: { investigation_contact_method: { where: { active_ind: true } } },
    },
  },
};

@Injectable()
export class ExhibitService {
  constructor(
    private readonly prisma: InvestigationPrismaService,
    private readonly user: UserService,
    @InjectMapper() private readonly mapper: Mapper,
    private readonly paginationUtility: PaginationUtility,
    private readonly taskService: TaskService,
  ) {}

  private readonly logger = new Logger(ExhibitService.name);

  // Composes the user-facing exhibit number: investigation name - task number - zero-padded sequence (e.g. INV26-001234-5-001).
  // Extracted to keep the mapper's forMember simple and the control flow out of the parent's complexity score.
  _composeExhibitDisplayNumber = (
    investigationName?: string | null,
    taskNumber?: number | null,
    exhibitNumber?: number | null,
  ): string => {
    const sequence = exhibitNumber == null ? "" : String(exhibitNumber).padStart(3, "0");
    return [investigationName ?? "", taskNumber ?? "", sequence].join("-");
  };

  async findMany(taskGuid?: string) {
    const prismaExhibits = await this.prisma.exhibit.findMany({
      select: {
        exhibit_guid: true,
        task_guid: true,
        investigation_guid: true,
        exhibit_number: true,
        exhibit_display_number: true,
        property_type: true,
        description_text: true,
        quantity_amount: true,
        seized_from_first_name: true,
        seized_from_last_name: true,
        seized_from_address: true,
        seized_from_phone_number: true,
        investigation_party: SEIZED_FROM_PARTY_INCLUDE,
        collected_utc_date: true,
        collected_utc_time: true,
        collected_by_app_user_guid_ref: true,
        location_of_intake_text: true,
        property_tag_number: true,
        active_ind: true,
        create_utc_timestamp: true,
        update_utc_timestamp: true,
        investigation: { select: { name: true } },
        task: { select: { task_number: true } },
      },
      where: {
        active_ind: true,
        ...(taskGuid && { task_guid: taskGuid }),
      },
    });

    return this.mapper.mapArray<exhibit, Exhibit>(prismaExhibits as unknown as Array<exhibit>, "exhibit", "Exhibit");
  }

  /**
   * Resolves the party to store on an exhibit. A seized item must be linked to an active party on the same
   * investigation, and any other item is not linked to a party.
   */
  private async _resolveSeizedFromPartyGuid(
    db: any,
    investigationGuid: string,
    exhibitInput: CreateUpdateExhibitInput,
  ): Promise<string | null> {
    if (exhibitInput.propertyType !== SEIZED_PROPERTY_TYPE) {
      return null;
    }

    if (!exhibitInput.seizedFromPartyGuid) {
      throw new BadRequestException("A seized exhibit must be associated with a party.");
    }

    const party = await db.investigation_party.findFirst({
      where: {
        investigation_party_guid: exhibitInput.seizedFromPartyGuid,
        investigation_guid: investigationGuid,
        active_ind: true,
      },
      select: { investigation_party_guid: true },
    });

    if (!party) {
      throw new BadRequestException("The selected party is not on this investigation.");
    }

    return party.investigation_party_guid;
  }

  private readonly SORT_FIELD_MAP: Record<string, string> = {
    exhibitNumber: "exhibit_display_number",
    propertyType: "property_type",
    description: "description_text",
    quantity: "quantity_amount",
    dateCollected: "collected_utc_date",
    location: "location_of_intake_text",
    propertyTag: "property_tag_number",
  };

  private _buildExhibitWhereClause(filters: ExhibitFilters): any {
    const conditions: any[] = [{ active_ind: true }, { investigation_guid: filters.investigationGuid }];

    if (filters.taskFilter) {
      conditions.push({ task_guid: filters.taskFilter });
    }

    if (filters.propertyTypeFilter) {
      conditions.push({ property_type: filters.propertyTypeFilter });
    }

    if (filters.search) {
      const searchConditions: any[] = [
        {
          description_text: { contains: filters.search, mode: "insensitive" },
        },
        {
          exhibit_display_number: { contains: filters.search, mode: "insensitive" },
        },
        {
          seized_from_first_name: { contains: filters.search, mode: "insensitive" },
        },
        {
          seized_from_last_name: { contains: filters.search, mode: "insensitive" },
        },
        {
          seized_from_address: { contains: filters.search, mode: "insensitive" },
        },
        {
          seized_from_phone_number: { contains: filters.search, mode: "insensitive" },
        },
        {
          investigation_party: {
            OR: [
              {
                investigation_person: {
                  some: {
                    active_ind: true,
                    OR: [
                      { first_name: { contains: filters.search, mode: "insensitive" } },
                      { last_name: { contains: filters.search, mode: "insensitive" } },
                    ],
                  },
                },
              },
              {
                investigation_business: {
                  some: { active_ind: true, name: { contains: filters.search, mode: "insensitive" } },
                },
              },
            ],
          },
        },
        {
          property_tag_number: { contains: filters.search, mode: "insensitive" },
        },
        {
          location_of_intake_text: { contains: filters.search, mode: "insensitive" },
        },
      ];

      conditions.push({ OR: searchConditions });
    }

    if (filters.officerFilter) {
      conditions.push({ collected_by_app_user_guid_ref: filters.officerFilter });
    }

    if (filters.intakeStartDate || filters.intakeEndDate) {
      const dateCondition: any = {};
      if (filters.intakeStartDate) {
        dateCondition.gte = new Date(filters.intakeStartDate);
      }
      if (filters.intakeEndDate) {
        const end = new Date(filters.intakeEndDate);
        // Add exactly 24 h in ms to cover the full end date in the user's local timezone
        dateCondition.lt = new Date(end.getTime() + 24 * 60 * 60 * 1000);
      }
      conditions.push({ collected_utc_date: dateCondition });
    }

    return { AND: conditions };
  }

  private _buildExhibitOrderByClause(filters?: ExhibitFilters): any {
    let orderBy: any = { exhibit_display_number: "asc" };

    if (filters?.sortBy && filters?.sortOrder) {
      const dbField = this.SORT_FIELD_MAP[filters.sortBy];
      const validSortOrder = filters.sortOrder.toLowerCase() === "asc" ? "asc" : "desc";

      if (dbField) {
        orderBy = { [dbField]: validSortOrder };
      }
    }

    return orderBy;
  }

  async search(page: number, pageSize: number, filters: ExhibitFilters): Promise<ExhibitResult> {
    const where = this._buildExhibitWhereClause(filters);
    const orderBy = this._buildExhibitOrderByClause(filters);

    const result = await this.paginationUtility.paginate<exhibit, Exhibit>(
      { page, pageSize },
      {
        prismaService: this.prisma,
        modelName: "exhibit",
        sourceTypeName: "exhibit",
        destinationTypeName: "Exhibit",
        mapper: this.mapper,
        whereClause: where,
        includeClause: { investigation_party: SEIZED_FROM_PARTY_INCLUDE },
        orderByClause: orderBy,
      },
    );

    return {
      items: result.items,
      pageInfo: result.pageInfo,
    };
  }

  async findCollectors(investigationGuid: string): Promise<string[]> {
    const exhibits = await this.prisma.exhibit.findMany({
      where: { active_ind: true, investigation_guid: investigationGuid },
      select: { collected_by_app_user_guid_ref: true },
      distinct: ["collected_by_app_user_guid_ref"],
    });

    return exhibits.map((exhibit) => exhibit.collected_by_app_user_guid_ref);
  }

  async findOne(exhibitGuid: string) {
    const prismaExhibit = await this.prisma.exhibit.findUnique({
      select: {
        exhibit_guid: true,
        task_guid: true,
        investigation_guid: true,
        exhibit_number: true,
        exhibit_display_number: true,
        property_type: true,
        description_text: true,
        quantity_amount: true,
        seized_from_first_name: true,
        seized_from_last_name: true,
        seized_from_address: true,
        seized_from_phone_number: true,
        investigation_party: SEIZED_FROM_PARTY_INCLUDE,
        collected_utc_date: true,
        collected_utc_time: true,
        collected_by_app_user_guid_ref: true,
        location_of_intake_text: true,
        property_tag_number: true,
        active_ind: true,
        create_utc_timestamp: true,
        update_utc_timestamp: true,
      },
      where: {
        exhibit_guid: exhibitGuid,
      },
    });

    return this.mapper.map<exhibit, Exhibit>(prismaExhibit as unknown as exhibit, "exhibit", "Exhibit");
  }

  async create(exhibitInput: CreateUpdateExhibitInput): Promise<Exhibit> {
    try {
      const exhibit = await withRlsTransaction(this.prisma, async (db) => {
        const taskForExhibit = await db.task.findUnique({
          where: {
            task_guid: exhibitInput.taskGuid,
          },
          select: {
            task_number: true,
            investigation: {
              select: {
                name: true,
              },
            },
          },
        });

        const seizedFromPartyGuid = await this._resolveSeizedFromPartyGuid(
          db,
          exhibitInput.investigationGuid,
          exhibitInput,
        );

        const highestExhibit = await db.exhibit.findFirst({
          where: {
            task_guid: exhibitInput.taskGuid,
          },
          orderBy: {
            exhibit_number: "desc",
          },
          select: {
            exhibit_number: true,
          },
        });

        const nextExhibitNumber = highestExhibit ? highestExhibit.exhibit_number + 1 : 1;

        const exhibitDisplayNumber = this._composeExhibitDisplayNumber(
          taskForExhibit?.investigation?.name,
          taskForExhibit?.task_number,
          nextExhibitNumber,
        );

        return await db.exhibit.create({
          data: {
            task_guid: exhibitInput.taskGuid,
            investigation_guid: exhibitInput.investigationGuid,
            exhibit_number: nextExhibitNumber,
            exhibit_display_number: exhibitDisplayNumber,
            property_type: exhibitInput.propertyType,
            description_text: exhibitInput.description,
            quantity_amount: exhibitInput.quantity,
            investigation_party_guid: seizedFromPartyGuid,
            collected_utc_date: exhibitInput.intakeDate ?? new Date(),
            collected_utc_time: exhibitInput.intakeTime,
            collected_by_app_user_guid_ref: exhibitInput.collectedAppUserGuidRef,
            location_of_intake_text: exhibitInput.locationOfIntake,
            property_tag_number: exhibitInput.propertyTagNumber,
            active_ind: true,
            create_user_id: this.user.getIdirUsername(),
            create_utc_timestamp: new Date(),
          },
        });
      });
      await this.taskService.updateTaskTimestamp(exhibit.task_guid);

      return await this.findOne(exhibit.exhibit_guid);
    } catch (error) {
      this.logger.error("Error creating exhibit:", error);
      throw error;
    }
  }

  async remove(exhibitGuid: string): Promise<Exhibit> {
    try {
      const exhibit = await this.prisma.exhibit.findUnique({
        where: { exhibit_guid: exhibitGuid },
      });

      if (!exhibit) {
        throw new Error(`Exhibit with guid ${exhibitGuid} not found`);
      }

      await withRlsTransaction(this.prisma, async (db) => {
        await db.exhibit.update({
          where: {
            exhibit_guid: exhibitGuid,
          },
          data: {
            active_ind: false,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        });
      });

      await this.taskService.updateTaskTimestamp(exhibit.task_guid);
    } catch (error) {
      this.logger.error("Error removing exhibit:", error);
      throw error;
    }
    return await this.findOne(exhibitGuid);
  }

  async update(exhibitInput: CreateUpdateExhibitInput): Promise<Exhibit> {
    try {
      const exhibit = await withRlsTransaction(this.prisma, async (db) => {
        const existingExhibit = await db.exhibit.findUniqueOrThrow({
          where: { exhibit_guid: exhibitInput.exhibitGuid },
          select: { investigation_guid: true },
        });

        const seizedFromPartyGuid = await this._resolveSeizedFromPartyGuid(
          db,
          existingExhibit.investigation_guid,
          exhibitInput,
        );

        return await db.exhibit.update({
          where: {
            exhibit_guid: exhibitInput.exhibitGuid,
          },
          data: {
            property_type: exhibitInput.propertyType,
            description_text: exhibitInput.description,
            quantity_amount: exhibitInput.quantity,
            investigation_party_guid: seizedFromPartyGuid,
            ...(exhibitInput.propertyType === SEIZED_PROPERTY_TYPE
              ? {}
              : {
                  seized_from_first_name: null,
                  seized_from_last_name: null,
                  seized_from_address: null,
                  seized_from_phone_number: null,
                }),
            collected_utc_date: exhibitInput.intakeDate ?? new Date(),
            collected_utc_time: exhibitInput.intakeTime,
            collected_by_app_user_guid_ref: exhibitInput.collectedAppUserGuidRef,
            location_of_intake_text: exhibitInput.locationOfIntake,
            property_tag_number: exhibitInput.propertyTagNumber,
            update_user_id: this.user.getIdirUsername(),
            update_utc_timestamp: new Date(),
          },
        });
      });

      await this.taskService.updateTaskTimestamp(exhibit.task_guid);

      return await this.findOne(exhibit.exhibit_guid);
    } catch (error) {
      this.logger.error("Error updating exhibit:", error);
      throw error;
    }
  }
}
