import { Mapper } from "@automapper/core";
import { InjectMapper } from "@automapper/nestjs";
import { BadRequestException, HttpException, HttpStatus, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { investigation } from "../../../prisma/investigation/investigation.unsupported_types";
import {
  CreateInvestigationInput,
  Investigation,
  UpdateInvestigationInput,
  InvestigationFilters,
  InvestigationResult,
  InvestigationCloseEligibility,
  InvestigationAssignees,
} from "./dto/investigation";
import { InvestigationPrismaService } from "../../prisma/investigation/prisma.investigation.service";
import { UserService } from "../../common/user.service";
import { SharedPrismaService } from "../../prisma/shared/prisma.shared.service";
import { PaginationUtility } from "src/common/pagination.utility";
import { CaseFileService } from "src/shared/case_file/case_file.service";
import { Point } from "src/common/custom_scalars";
import { EventPublisherService } from "src/event_publisher/event_publisher.service";
import { CaseActivityService } from "src/shared/case_activity/case_activity.service";
import { AppUserActivityXrefService } from "src/shared/app_user_activity_xref/app_user_activity_xref.service";
import { AppUserActivityXref } from "src/shared/app_user_activity_xref/dto/app_user_activity_xref";
import { app_user_activity_xref } from "prisma/shared/generated/app_user_activity_xref";
import { PointFeature } from "supercluster";
import { GeoJsonProperties } from "geojson";
import { InvestigationSearchMapParameters } from "./dto/search-map-parameters";
import { SearchMapResults } from "./dto/search-map-results";
import { MapSearchUtility } from "../../common/map_search.utility";
import { generateInvestigationIdentifier } from "src/common/sequence.utility";
import { PARTY_TYPES } from "src/common/party";
import { withRlsTransaction } from "../../pg-session-extension/with-rls-transaction";
import { Prisma } from ".prisma/investigation";
import { CosGeoOrgUnitService } from "src/shared/cos_geo_org_unit/cos_geo_org_unit.service";
import { LegislationService } from "src/shared/legislation/legislation.service";
import { DECISION_DETAIL_INCLUDE } from "../enforcement_action/enforcement_action.constants";
import { TaskStatus } from "src/enum/task-status.enum";
import { InvestigationStatus } from "src/enum/investigation-status.enum";
import { isUUID } from "class-validator";
import { SubscriptionService } from "src/shared/subscription/subscription.service";
import { STREAM_TOPICS } from "src/common/nats_constants";

@Injectable()
export class InvestigationService {
  private readonly logger = new Logger(InvestigationService.name);

  constructor(
    private readonly prisma: InvestigationPrismaService,
    @InjectMapper() private readonly mapper: Mapper,
    private readonly user: UserService,
    private readonly shared: SharedPrismaService,
    private readonly paginationUtility: PaginationUtility,
    private readonly caseFileService: CaseFileService,
    private readonly eventPublisher: EventPublisherService,
    private readonly caseActivityService: CaseActivityService,
    private readonly cosGeoOrgUnitService: CosGeoOrgUnitService,
    private readonly appUserActivityXrefService: AppUserActivityXrefService,
    private readonly legislationService: LegislationService,
    private readonly subscriptionService: SubscriptionService,
  ) {}

  async findOne(investigationGuid: string) {
    const prismaInvestigation = await withRlsTransaction(this.prisma, async (db) => {
      const found = await db.investigation.findUnique({
        where: {
          investigation_guid: investigationGuid,
        },
        include: {
          investigation_status_code: true,
          investigation_party: {
            include: {
              investigation_contact_method: {
                where: {
                  active_ind: true,
                },
              },
              investigation_alias: {
                where: {
                  active_ind: true,
                },
              },
              investigation_party_external_id: {
                where: {
                  active_ind: true,
                },
              },
              investigation_attachment_reference: {
                where: {
                  active_ind: true,
                },
              },
              investigation_address: {
                include: {
                  investigation_contact_method: true,
                },
                where: {
                  active_ind: true,
                },
              },
              investigation_person: {
                include: {
                  investigation_person_facial_hair_style_code_ref: {
                    where: {
                      active_ind: true,
                    },
                  },
                },
                where: {
                  active_ind: true,
                },
              },
              investigation_business: {
                where: {
                  active_ind: true,
                },
                include: {
                  investigation_business_person_xref: {
                    include: {
                      investigation_business_person_address_xref: {
                        where: {
                          active_ind: true,
                        },
                        include: {
                          investigation_address: true,
                        },
                      },
                      investigation_person: {
                        include: {
                          investigation_person_facial_hair_style_code_ref: {
                            where: {
                              active_ind: true,
                            },
                          },
                          investigation_party: {
                            include: {
                              investigation_contact_method: {
                                where: {
                                  active_ind: true,
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                    where: {
                      active_ind: true,
                    },
                  },
                  investigation_business_identifier: {
                    where: {
                      active_ind: true,
                    },
                  },
                },
              },
            },
            where: {
              active_ind: true,
              // filter business contacts
              NOT: { party_type_code_ref: PARTY_TYPES.Contact },
            },
            orderBy: {
              create_utc_timestamp: "asc",
            },
          },
          task: {
            where: {
              active_ind: true,
            },
            orderBy: {
              create_utc_timestamp: "asc",
            },
          },
          contravention: {
            include: {
              contravention_party_xref: {
                include: {
                  investigation_party: {
                    include: {
                      investigation_person: {
                        where: {
                          active_ind: true,
                        },
                      },
                      investigation_business: {
                        where: {
                          active_ind: true,
                        },
                      },
                    },
                  },
                  enforcement_action: {
                    where: {
                      active_ind: true,
                    },
                    orderBy: {
                      create_utc_timestamp: "asc",
                    },
                    include: {
                      ticket: {
                        where: {
                          active_ind: true,
                        },
                      },
                      ...DECISION_DETAIL_INCLUDE,
                      enforcement_action_code_enforcement_action_enforcement_action_codeToenforcement_action_code: true,
                      contravention_party_xref: {
                        include: {
                          contravention: true,
                          enforcement_action: true,
                        },
                      },
                    },
                  },
                },
                where: {
                  active_ind: true,
                },
              },
            },
            where: {
              active_ind: true,
            },
            orderBy: {
              create_utc_timestamp: "asc",
            },
          },
        },
      });
      if (!found) {
        return null;
      }
      (found as investigation).location_geometry_point =
        (await this.fetchLocationGeometryPoints([investigationGuid], db)).get(investigationGuid) ?? null;
      return found;
    });
    if (!prismaInvestigation) {
      throw new NotFoundException();
    }

    try {
      const mappedResult = this.mapper.map<investigation, Investigation>(
        prismaInvestigation as investigation,
        "investigation",
        "Investigation",
      );

      const partyReferences = [
        ...new Set<string>(
          prismaInvestigation.investigation_party
            .map((party) => party.party_guid_ref)
            .filter((partyReference) => partyReference != null),
        ),
      ];

      const sharedParties = partyReferences.length
        ? await this.shared.party.findMany({
            where: { party_guid: { in: partyReferences } },
            select: { party_guid: true, update_utc_timestamp: true },
          })
        : [];

      const sharedUpdatedTimestamps = new Map(
        sharedParties.map((sharedParty) => [sharedParty.party_guid, sharedParty.update_utc_timestamp]),
      );
      const reflectedTimestamps = new Map(
        prismaInvestigation.investigation_party.map((party) => [
          party.investigation_party_guid,
          party.party_update_utc_timestamp_ref,
        ]),
      );

      for (const party of mappedResult.parties) {
        const reflected = reflectedTimestamps.get(party.partyIdentifier);
        const sharedUpdated = party.partyReference ? sharedUpdatedTimestamps.get(party.partyReference) : null;
        party.isUpToDate = !reflected || !sharedUpdated || reflected >= sharedUpdated;
      }

      const collaborators = await this.appUserActivityXrefService.findCollaborators("INVSTGTN", investigationGuid);
      mappedResult.collaborators = this.mapper.mapArray<app_user_activity_xref, AppUserActivityXref>(
        collaborators as Array<app_user_activity_xref>,
        "app_user_activity_xref",
        "AppUserActivityXref",
      );
      await this.setAssignees([mappedResult]);

      return mappedResult;
    } catch (error) {
      this.logger.error("Error mapping investigation:", error);
      throw error;
    }
  }

  async findMany(ids: string[]): Promise<Investigation[]> {
    if (!ids || ids.length === 0) {
      return [];
    }

    const prismaInvestigations = await withRlsTransaction(this.prisma, async (db) => {
      const found = await db.investigation.findMany({
        where: {
          investigation_guid: {
            in: ids,
          },
        },
        include: {
          investigation_status_code: true,
          investigation_party: {
            include: {
              investigation_person: {
                where: {
                  active_ind: true,
                },
              },
              investigation_business: {
                where: {
                  active_ind: true,
                },
              },
            },
            where: {
              active_ind: true,
            },
          },
        },
      });

      const guids = found.map((inv) => inv.investigation_guid);
      const geometryByGuid = await this.fetchLocationGeometryPoints(guids, db);
      for (const inv of found) {
        (inv as investigation).location_geometry_point = geometryByGuid.get(inv.investigation_guid) ?? null;
      }
      return found;
    });

    try {
      const mappedInvestigations = this.mapper.mapArray<investigation, Investigation>(
        prismaInvestigations as Array<investigation>,
        "investigation",
        "Investigation",
      );
      await this.setAssignees(mappedInvestigations);
      return mappedInvestigations;
    } catch (error) {
      this.logger.error("Error fetching investigations by IDs:", error);
      throw error;
    }
  }

  async findManyByParty(partyId: string, partyType: string): Promise<Investigation[]> {
    if (!partyId || !partyType) {
      return [];
    }

    const partyMatch =
      partyType == "PRS"
        ? { investigation_person: { some: { person_guid_ref: partyId, active_ind: true } } }
        : { investigation_business: { some: { business_guid_ref: partyId, active_ind: true } } };

    let prismaParties = null;

    const include = Prisma.validator<Prisma.investigation_personInclude>()({
      investigation_party: {
        include: {
          investigation: {
            include: {
              contravention: {
                include: {
                  contravention_party_xref: {
                    include: {
                      investigation_party: {
                        select: {
                          party_guid_ref: true,
                        },
                      },
                      enforcement_action: {
                        include: {
                          ticket: true,
                          contravention_party_xref: true,
                          enforcement_action_code_enforcement_action_enforcement_action_codeToenforcement_action_code:
                            true,
                        },
                        where: { active_ind: true },
                      },
                    },
                    where: { active_ind: true },
                  },
                },
                where: {
                  active_ind: true,
                  contravention_party_xref: {
                    some: {
                      active_ind: true,
                      investigation_party: { is: { active_ind: true, ...partyMatch } },
                    },
                  },
                },
              },
              investigation_status_code: true,
            },
          },
        },
        where: {
          active_ind: true,
        },
      },
    });

    if (partyType == "PRS") {
      prismaParties = await this.prisma.investigation_person.findMany({
        where: {
          person_guid_ref: partyId,
          active_ind: true,
          investigation_party: { is: { active_ind: true } },
        },
        include,
      });
    } else if (partyType == "ORG") {
      prismaParties = await this.prisma.investigation_business.findMany({
        where: {
          business_guid_ref: partyId,
          active_ind: true,
          investigation_party: { is: { active_ind: true } },
        },
        include,
      });
    }

    const prismaInvestigations = prismaParties.map((party) => {
      return party.investigation_party?.investigation;
    });

    try {
      const mappedInvestigations = this.mapper.mapArray<investigation, Investigation>(
        prismaInvestigations as Array<investigation>,
        "investigation",
        "Investigation",
      );
      await this.setAssignees(mappedInvestigations);
      return mappedInvestigations;
    } catch (error) {
      const mappingError = error as Error;
      this.logger.error(`Error mapping investigations by Party IDs: ${mappingError.message}`, mappingError.stack);
      throw error;
    }
  }

  async create(input: CreateInvestigationInput): Promise<Investigation> {
    let caseIdentifier = input.caseIdentifier;
    const leadAgency = input.leadAgency;
    const investigationStatus = input.investigationStatus ?? InvestigationStatus.Open;

    // Automatically open a case file if one is not provided
    if (!caseIdentifier) {
      const newCase = await this.caseFileService.create({
        leadAgency,
        description: "Auto-generated case file for investigation",
        createdByAppUserGuid: input.createdByAppUserGuid,
      });
      caseIdentifier = newCase.caseIdentifier;
    }

    // Verify case file exists
    const caseFile = await this.shared.case_file.findUnique({
      where: {
        case_file_guid: caseIdentifier,
      },
    });

    if (!caseFile) {
      throw new Error(`Case file with guid ${caseIdentifier} not found`);
    }

    const existingInvestigationCount = await this.caseActivityService.countByActivityType(caseIdentifier, "INVSTGTN");
    const generatedName = generateInvestigationIdentifier(caseFile.name, existingInvestigationCount);

    // Create the investigation
    let investigation;
    await withRlsTransaction(this.prisma, async (db) => {
      try {
        investigation = await db.investigation.create({
          data: {
            investigation_status: investigationStatus,
            investigation_description: input.description,
            owned_by_agency_ref: leadAgency,
            name: generatedName,
            investigation_opened_utc_timestamp: new Date(),
            location_address: input.locationAddress || null,
            location_description: input.locationDescription || null,
            discovery_date_utc_date: input.discoveryDate,
            discovery_date_utc_time: input.discoveryTime,
            geo_organization_unit_code_ref: input.community || null,
            investigation_source: input.investigationSourceCode || "OFFND",
            create_user_id: this.user.getIdirUsername(),
            created_by_app_user_guid_ref: input.createdByAppUserGuid,
            create_utc_timestamp: new Date(),
          },
          include: {
            investigation_status_code: true,
          },
        });
      } catch (error) {
        this.logger.error("Error creating investigation:", error);
        throw error;
      }
      await this.updateLocationGeometryPoint(db, investigation.investigation_guid, input.locationGeometry);
      investigation.location_geometry_point =
        (await this.fetchLocationGeometryPoints([investigation.investigation_guid], db)).get(
          investigation.investigation_guid,
        ) ?? null;
      // if this raises an exception the transaction will be rolled back
      await this.assignRoles(investigation.investigation_guid, input);
    });
    // Try to create case activity record, and if it fails, delete the investigation
    try {
      await this.caseActivityService.create({
        caseFileGuid: caseIdentifier,
        activityType: "INVSTGTN",
        activityIdentifier: investigation.investigation_guid,
      });
    } catch (activityError) {
      // Attempt to delete the investigation that was just created since the case activity creation failed
      // This is done to prevent orphaned investigations as this violates the current understanding of the business rules
      try {
        await this.prisma.investigation.delete({
          where: { investigation_guid: investigation.investigation_guid },
        });
      } catch (deleteError) {
        this.logger.error(
          `Error creating case activity, cleanup deletion of investigation with guid ${investigation.investigation_guid} failed:`,
          deleteError,
        );
        // Throw a combined error
        throw new Error(
          `Error deleting investigation record after case activity creation failed. Activity error: ${activityError}. Cleanup error: ${deleteError}`,
        );
      }
      // Successfully deleted the investigation record
      this.logger.error("Error creating case activity, investigation record deleted:", activityError);
      throw new Error(
        `Failed to create case activity for investigation. The investigation was rolled back. Error: ${activityError}`,
      );
    }

    if (input.complaintIdentifier) {
      try {
        await this.caseActivityService.create({
          caseFileGuid: caseIdentifier,
          activityType: "COMP",
          activityIdentifier: input.complaintIdentifier,
        });
      } catch (error) {
        this.logger.error("Error creating case activity for complaint association with investigation:", error);
        throw new Error(`Failed to create case activity for complaint association. Error: ${error}`);
      }
    }

    try {
      const mappedResult = this.mapper.map<investigation, Investigation>(
        investigation as investigation,
        "investigation",
        "Investigation",
      );
      await this.setAssignees([mappedResult]);
      return mappedResult;
    } catch (error) {
      this.logger.error("Error mapping investigation:", error);
      throw error;
    }
  }

  async update(investigationGuid: string, input: UpdateInvestigationInput): Promise<Investigation> {
    // Check if the investigation exists
    const existingInvestigation = await this.prisma.investigation.findUnique({
      where: { investigation_guid: investigationGuid },
    });

    if (!existingInvestigation) {
      throw new Error(`Investigation with guid ${investigationGuid} not found.`);
    }

    // if the status is closed check the closure criteria
    const isClosing =
      input.investigationStatus === InvestigationStatus.Closed &&
      existingInvestigation.investigation_status !== InvestigationStatus.Closed;

    if (isClosing) {
      const eligibility = await this.evaluateCloseEligibility(investigationGuid);

      if (!eligibility.isEligible) {
        throw new BadRequestException({
          message: "Investigation does not meet the criteria required to be closed.",
          eligibility,
        });
      }
    }

    let updatedInvestigation;
    await withRlsTransaction(this.prisma, async (db) => {
      try {
        const updateData: any = {
          update_user_id: this.user.getIdirUsername(),
          update_utc_timestamp: new Date(),
        };

        if (input.leadAgency !== undefined) {
          updateData.owned_by_agency_ref = input.leadAgency;
        }
        if (input.investigationStatus !== undefined) {
          updateData.investigation_status = input.investigationStatus;
        }
        if (input.description !== undefined) {
          updateData.investigation_description = input.description;
        }
        if (input.locationAddress !== undefined) {
          updateData.location_address = input.locationAddress;
        }
        if (input.locationDescription !== undefined) {
          updateData.location_description = input.locationDescription;
        }
        if (input.discoveryDate !== undefined) {
          updateData.discovery_date_utc_date = input.discoveryDate;
        }
        if (input.discoveryTime !== undefined) {
          updateData.discovery_date_utc_time = input.discoveryTime;
        }
        if (input.community !== undefined) {
          updateData.geo_organization_unit_code_ref = input.community || null;
        }
        if (input.investigationSourceCode !== undefined) {
          updateData.investigation_source = input.investigationSourceCode;
        }
        // Perform the update
        updatedInvestigation = await db.investigation.update({
          where: { investigation_guid: investigationGuid },
          data: updateData,
          include: {
            investigation_status_code: true,
            investigation_party: {
              include: {
                investigation_person: {
                  where: {
                    active_ind: true,
                  },
                },
                investigation_business: {
                  where: {
                    active_ind: true,
                  },
                },
              },
              where: {
                active_ind: true,
              },
            },
          },
        });
        if (input.locationGeometry !== undefined) {
          await this.updateLocationGeometryPoint(db, investigationGuid, input.locationGeometry);
        }
        updatedInvestigation.location_geometry_point =
          (await this.fetchLocationGeometryPoints([investigationGuid], db)).get(investigationGuid) ?? null;
      } catch (error) {
        this.logger.error(`Error updating investigation with guid ${investigationGuid}:`, error);
        throw error;
      }
      // if this raises an exception the transaction will be rolled back
      await this.assignRoles(investigationGuid, input);
      await this.subscriptionService.deactivateIfLostAccess(
        "INVSTGTN",
        investigationGuid,
        updatedInvestigation.owned_by_agency_ref,
      );
    });
    if (input.investigationStatus !== undefined) {
      this.eventPublisher.publishActivityStatusChangeEvents(
        "INVESTIGATION",
        investigationGuid,
        input.investigationStatus,
      );
    }
    try {
      const mappedResult = this.mapper.map<investigation, Investigation>(
        updatedInvestigation as investigation,
        "investigation",
        "Investigation",
      );
      await this.setAssignees([mappedResult]);
      return mappedResult;
    } catch (error) {
      this.logger.error(`Error mapping investigation with guid ${investigationGuid}:`, error);
      throw error;
    }
  }

  async findAssignees(leadAgency: string): Promise<InvestigationAssignees> {
    const investigations = await this.prisma.investigation.findMany({
      where: { owned_by_agency_ref: leadAgency },
      select: { investigation_guid: true },
    });

    const assignees = await this.shared.app_user_activity_xref.groupBy({
      by: ["app_user_guid", "app_user_activity_xref_code"],
      where: {
        activity_type: "INVSTGTN",
        activity_identifier_ref: { in: investigations.map((investigation) => investigation.investigation_guid) },
        app_user_activity_xref_code: { in: ["ASSIGNEE", "FILECOORD", "SUPERVISOR", "ADMINSUPRT"] },
        active_ind: true,
      },
    });

    const assigneesWithCode = (code: string) =>
      assignees
        .filter((assignee) => assignee.app_user_activity_xref_code === code)
        .map((assignee) => assignee.app_user_guid);

    return {
      primaryInvestigators: assigneesWithCode("ASSIGNEE"),
      fileCoordinators: assigneesWithCode("FILECOORD"),
      supervisors: assigneesWithCode("SUPERVISOR"),
      adminSupports: assigneesWithCode("ADMINSUPRT"),
    };
  }

  /**
   * Evaluates whether an investigation currently satisfies the criteria required to be closed:
   *     1) All contraventions have a documented decision
   *     2) All tasks have been closed
   * A contravention is considered to have a documented decision when at least one xref exists for the contravention
   * AND all xrefs have an enforcement action record.
   */
  async evaluateCloseEligibility(investigationGuid: string): Promise<InvestigationCloseEligibility> {
    const found = await withRlsTransaction(this.prisma, async (db) => {
      return db.investigation.findUnique({
        where: { investigation_guid: investigationGuid },
        select: {
          contravention: {
            where: { active_ind: true },
            select: {
              contravention_party_xref: {
                where: { active_ind: true },
                include: {
                  enforcement_action: {
                    where: { active_ind: true },
                  },
                },
              },
            },
          },
          task: {
            where: { active_ind: true },
            select: { task_status_code: true },
          },
        },
      });
    });

    if (!found) {
      throw new NotFoundException(`Investigation with guid ${investigationGuid} not found.`);
    }

    const contraventionsWithoutDecisionCount = found.contravention.reduce(
      (total, contravention) => total + this.countUndocumentedDecisions(contravention),
      0,
    );

    const openTaskCount = found.task.filter((task) => task.task_status_code !== TaskStatus.Closed).length;

    return {
      isEligible: contraventionsWithoutDecisionCount === 0 && openTaskCount === 0,
      contraventionsWithoutDecisionCount,
      openTaskCount,
    };
  }

  /**
   * Returns the count of undocumented decisions on an investigation.
   * Each party on a contravention is counted separately: a contravention_party_xref without an
   * active enforcement action (known party) counts as one outstanding decision, and a contravention with no
   * active xref rows (Unknown party) at all counts as one.
   */
  private countUndocumentedDecisions(contravention: {
    contravention_party_xref: Array<{ enforcement_action: Array<{ enforcement_action_guid: string }> }>;
  }): number {
    // A contravention with no party xref rows has had no decision entered against it at all.
    if (contravention.contravention_party_xref.length === 0) {
      return 1;
    }

    return contravention.contravention_party_xref.filter((xref) => xref.enforcement_action.length === 0).length;
  }

  // ============================================================================
  // Search, Filter and Map Search
  // ============================================================================

  private readonly SORT_FIELD_MAP: Record<string, string> = {
    investigationGuid: "investigation_guid",
    openedTimestamp: "investigation_opened_utc_timestamp",
    updatedTimestamp: "update_utc_timestamp",
    leadAgency: "owned_by_agency_ref",
    investigationStatus: "investigation_status",
    name: "name",
    community: "geo_organization_unit_code_ref",
    locationAddress: "location_address",
  };

  private _buildDateRangeWhereClause(filters: InvestigationFilters): any {
    const dateRange: any = {};

    if (filters?.startDate) {
      dateRange.gte = filters.startDate;
    }

    if (filters?.endDate) {
      const endOfDay = new Date(filters.endDate);
      endOfDay.setHours(23, 59, 59, 999);
      dateRange.lte = endOfDay;
    }

    return dateRange;
  }

  private _buildInvestigationOrderByClause(filters?: InvestigationFilters): any {
    let orderBy: any = { investigation_opened_utc_timestamp: "desc" };

    if (filters?.sortBy && filters?.sortOrder) {
      const dbField = this.SORT_FIELD_MAP[filters.sortBy];
      const validSortOrder = filters.sortOrder.toLowerCase() === "asc" ? "asc" : "desc";

      if (dbField) {
        orderBy = { [dbField]: validSortOrder };
      }
    }

    return orderBy;
  }

  private async _buildInvestigationWhereClause(filters?: InvestigationFilters): Promise<any> {
    const where: any = {};

    if (filters?.search) {
      const term = { contains: filters.search, mode: "insensitive" };
      // Match the investigation ID, or any active violation ticket / warning number on its enforcement actions
      const onEnforcementAction = (some: any) => ({
        contravention: {
          some: {
            active_ind: true,
            contravention_party_xref: {
              some: { active_ind: true, enforcement_action: { some: { active_ind: true, ...some } } },
            },
          },
        },
      });
      where.OR = [
        { name: term },
        onEnforcementAction({ ticket: { some: { active_ind: true, ticket_number: term } } }),
        onEnforcementAction({ warning: { some: { active_ind: true, warning_number: term } } }),
      ];
    }

    if (filters?.leadAgency) {
      where.owned_by_agency_ref = filters.leadAgency;
    }

    if (filters?.investigationStatus) {
      where.investigation_status = filters.investigationStatus;
    }

    if (filters?.region || filters?.zone) {
      Object.assign(where, await this._buildGeoOrganizationUnitWhereClause(filters));
    } else if (filters?.community) {
      where.geo_organization_unit_code_ref = filters.community;
    }

    const assigneeFilters = [
      { code: "ASSIGNEE", appUserGuid: filters?.primaryInvestigator },
      { code: "FILECOORD", appUserGuid: filters?.fileCoordinator },
      { code: "SUPERVISOR", appUserGuid: filters?.supervisor },
      { code: "ADMINSUPRT", appUserGuid: filters?.adminSupport },
    ].filter((assigneeFilter) => assigneeFilter.appUserGuid);

    if (assigneeFilters.length > 0) {
      where.AND = await Promise.all(
        assigneeFilters.map(async (assigneeFilter) => ({
          investigation_guid: {
            in: await this.appUserActivityXrefService.findAssignedActivityIdentifiers(
              "INVSTGTN",
              assigneeFilter.code,
              assigneeFilter.appUserGuid,
            ),
          },
        })),
      );
    }

    if (filters?.startDate || filters?.endDate) {
      where.investigation_opened_utc_timestamp = this._buildDateRangeWhereClause(filters);
    }

    if (filters?.investigationSource) {
      where.investigation_source = filters.investigationSource;
    }

    // Contravention filters all apply to the same contravention, e.g. a decision made under the selected act
    const contraventionFilter: any = {};

    if (filters?.act || filters?.regulation) {
      Object.assign(contraventionFilter, await this._buildLegislationWhereClause(filters));
    }

    const decisionFilter = this._buildDecisionWhereClause(filters);

    if (decisionFilter) {
      contraventionFilter.contravention_party_xref = {
        some: {
          active_ind: true,
          enforcement_action: { some: { active_ind: true, ...decisionFilter } },
        },
      };
    }

    if (Object.keys(contraventionFilter).length > 0) {
      where.contravention = { some: { active_ind: true, ...contraventionFilter } };
    }

    return where;
  }

  // A decision code matches that decision; otherwise "no enforcement action" matches any of its reasons
  private _buildDecisionWhereClause(filters?: InvestigationFilters): any {
    if (filters?.decision) {
      return { enforcement_action_code: filters.decision };
    }
    if (filters?.noEnforcementAction) {
      return {
        enforcement_action_code_enforcement_action_enforcement_action_codeToenforcement_action_code: {
          no_enforcement_action_ind: true,
        },
      };
    }
    return null;
  }

  private async _buildLegislationWhereClause(filters: InvestigationFilters): Promise<any> {
    const legislationSourceGuid = filters.regulation || filters.act;

    if (!isUUID(legislationSourceGuid)) {
      return { legislation_guid_ref: { in: [] } };
    }

    const contraventions = await this.prisma.contravention.groupBy({
      by: ["legislation_guid_ref"],
      where: {
        active_ind: true,
        ...(filters.leadAgency && { investigation: { owned_by_agency_ref: filters.leadAgency } }),
      },
    });

    const legislationGuids = await this.legislationService.filterByLegislationSource(
      contraventions.map((contravention) => contravention.legislation_guid_ref),
      legislationSourceGuid,
    );

    return { legislation_guid_ref: { in: legislationGuids } };
  }

  private async _buildGeoOrganizationUnitWhereClause(filters: InvestigationFilters): Promise<any> {
    const geoOrgUnits = await this.cosGeoOrgUnitService.findAll(filters.zone, filters.region);
    let areaCodes = [...new Set(geoOrgUnits.map((unit) => unit.areaCode).filter((areaCode) => areaCode != null))];

    if (filters?.community) {
      areaCodes = areaCodes.filter((areaCode) => areaCode === filters.community);
    }

    if (areaCodes.length > 0) {
      return { geo_organization_unit_code_ref: { in: areaCodes } };
    }

    this.logger.error(
      `No geo organization units found for filtering region: ${filters.region}, zone: ${filters.zone}, community: ${filters.community}`,
    );
    return { investigation_guid: { equals: null } };
  }

  async search(page: number = 1, pageSize: number = 25, filters?: InvestigationFilters): Promise<InvestigationResult> {
    const where = await this._buildInvestigationWhereClause(filters);
    const orderBy = this._buildInvestigationOrderByClause(filters);

    const result = await this.paginationUtility.paginate<investigation, Investigation>(
      { page, pageSize },
      {
        prismaService: this.prisma,
        modelName: "investigation",
        sourceTypeName: "investigation",
        destinationTypeName: "Investigation",
        mapper: this.mapper,
        whereClause: where,
        includeClause: {
          investigation_status_code: true,
          investigation_party: {
            where: { active_ind: true, party_association_role_ref: "PTYOFINTRST" },
            include: {
              investigation_person: { where: { active_ind: true } },
              investigation_business: { where: { active_ind: true } },
            },
          },
        },
        orderByClause: orderBy,
      },
    );
    await this.setAssignees(result.items);

    return {
      items: result.items,
      pageInfo: result.pageInfo,
    };
  }

  async searchMap(model: InvestigationSearchMapParameters): Promise<SearchMapResults> {
    try {
      const { bboxArray, isGlobalSearch } = MapSearchUtility.getBoundingBoxParameters(model.bbox);
      const where = await this._buildInvestigationWhereClause(model.filters);

      return await withRlsTransaction(this.prisma, async (db) => {
        const investigations = await db.investigation.findMany({
          where,
          select: {
            investigation_guid: true,
          },
        });
        const investigationGuids = investigations.map((inv) => inv.investigation_guid);

        if (investigationGuids.length === 0) {
          // Pass false when there are no results to prevent unwanted reposition
          return MapSearchUtility.buildSearchMapResults([], 0, model.zoom, bboxArray, false);
        }

        // Get unmappable results. Raw SQL is required for PostGIS operations.
        const unmappedResult = await db.$queryRaw<Array<{ count: bigint }>>`
          SELECT COUNT(*) as count
          FROM investigation.investigation
          WHERE investigation_guid = ANY(${investigationGuids}::uuid[])
            AND (
              location_geometry_point IS NULL OR
              public.ST_X(location_geometry_point) = 0 OR
              public.ST_Y(location_geometry_point) = 0
            )
        `;

        // Get mappable results
        const mappedInvestigations = await db.$queryRaw<
          Array<{ investigation_guid: string; location_geometry_point: any }>
        >`
          SELECT
            investigation_guid,
            public.ST_AsGeoJSON(location_geometry_point)::json as location_geometry_point
          FROM investigation.investigation
          WHERE investigation_guid = ANY(${investigationGuids}::uuid[])
            AND location_geometry_point IS NOT NULL
            AND public.ST_X(location_geometry_point) <> 0
            AND public.ST_Y(location_geometry_point) <> 0
            AND public.ST_Intersects(
              public.ST_SetSRID(location_geometry_point, 4326),
              public.ST_MakeEnvelope(${bboxArray[0]}, ${bboxArray[1]}, ${bboxArray[2]}, ${bboxArray[3]}, 4326)
            )
        `;

        const points: Array<PointFeature<GeoJsonProperties>> = mappedInvestigations.map((item) => ({
          type: "Feature",
          properties: {
            cluster: false,
            id: item.investigation_guid,
          },
          geometry: item.location_geometry_point,
        }));

        return MapSearchUtility.buildSearchMapResults(
          points,
          unmappedResult[0]?.count ? Number(unmappedResult[0].count) : 0,
          model.zoom,
          bboxArray,
          isGlobalSearch,
        );
      });
    } catch (error) {
      this.logger.error("Error performing map search:", error);
      throw new HttpException("Unable to Perform Search", HttpStatus.BAD_REQUEST);
    }
  }

  async checkNameExists(name: string, leadAgency: string, excludeInvestigationGuid?: string): Promise<boolean> {
    const where: any = {
      name: {
        equals: name,
        mode: "insensitive",
      },
      owned_by_agency_ref: leadAgency,
    };

    if (excludeInvestigationGuid) {
      where.investigation_guid = {
        not: excludeInvestigationGuid,
      };
    }
    const existingInvestigation = await this.prisma.investigation.findFirst({
      where,
    });

    return !!existingInvestigation;
  }

  // Get geometry points for many investigations. Accepts an optional transaction client so the read can reuse the connection.
  private async fetchLocationGeometryPoints(investigationGuids: string[], tx?: any): Promise<Map<string, any>> {
    const map = new Map<string, any>();
    if (investigationGuids.length === 0) return map;
    const client = tx ?? this.prisma;
    try {
      const rows = await client.$queryRaw<Array<{ investigation_guid: string; location_geometry_point: any }>>`
        SELECT investigation_guid,
               public.ST_AsGeoJSON(location_geometry_point)::json AS location_geometry_point
        FROM investigation.investigation
        WHERE investigation_guid = ANY(${investigationGuids}::uuid[])
      `;
      for (const row of rows) {
        map.set(row.investigation_guid, row.location_geometry_point);
      }
      return map;
    } catch (error) {
      this.logger.error("Error batch-fetching investigation location geometry points:", error);
      throw error;
    }
  }

  private async setAssignees(investigations: Investigation[]): Promise<void> {
    if (investigations.length === 0) return;
    const assignees = await this.appUserActivityXrefService.findAssignees(
      "INVSTGTN",
      investigations.map((investigation) => investigation.investigationGuid),
    );
    for (const investigation of investigations) {
      const findAssignee = (code: string) =>
        assignees.find(
          (assignee) =>
            assignee.activity_identifier_ref === investigation.investigationGuid &&
            assignee.app_user_activity_xref_code === code,
        )?.app_user_guid;
      investigation.primaryInvestigatorGuid = findAssignee("ASSIGNEE");
      investigation.supervisorGuid = findAssignee("SUPERVISOR");
      investigation.fileCoordinatorGuid = findAssignee("FILECOORD");
      investigation.adminSupportGuids = assignees
        .filter(
          (assignee) =>
            assignee.activity_identifier_ref === investigation.investigationGuid &&
            assignee.app_user_activity_xref_code === "ADMINSUPRT",
        )
        .map((assignee) => assignee.app_user_guid);
    }
  }

  private async assignRoles(
    investigationGuid: string,
    input: CreateInvestigationInput | UpdateInvestigationInput,
  ): Promise<void> {
    const assignments = [
      { code: "ASSIGNEE", appUserGuid: input.primaryInvestigatorGuid },
      { code: "SUPERVISOR", appUserGuid: input.supervisorGuid },
      { code: "FILECOORD", appUserGuid: input.fileCoordinatorGuid },
    ]
      .filter(({ appUserGuid }) => appUserGuid !== undefined)
      .map(({ code, appUserGuid }) => ({ code, appUserGuid: appUserGuid || null }));
    await this.appUserActivityXrefService.assign("INVSTGTN", investigationGuid, assignments);
    if (input.adminSupportGuids !== undefined) {
      await this.appUserActivityXrefService.assignMany(
        "INVSTGTN",
        investigationGuid,
        "ADMINSUPRT",
        input.adminSupportGuids ?? [],
      );
    }
  }

  async updateLocationGeometryPoint(tx: any, investigationGuid: string, point: Point): Promise<void> {
    let point_data = null;
    if (point) {
      point_data = `public.ST_GeomFromGeoJSON('${JSON.stringify(point)}')`;
    }
    try {
      const query = `
        UPDATE investigation.investigation
        SET location_geometry_point = ${point_data}
        WHERE investigation_guid = '${investigationGuid}'::uuid
      `;
      if (tx) {
        await tx.$executeRawUnsafe(query);
      } else {
        await this.prisma.$executeRawUnsafe(query);
      }
    } catch (error) {
      this.logger.error(
        `Error updating location geometry point for investigation with guid ${investigationGuid}:`,
        error,
      );
      throw error;
    }
  }

  async updateInvestigationTimestamp(investigationGuid: string, tx?: any): Promise<void> {
    const client = tx ?? this.prisma;
    try {
      await client.investigation.update({
        where: { investigation_guid: investigationGuid },
        data: {
          update_utc_timestamp: new Date(),
          update_user_id: this.user.getIdirUsername(),
        },
      });
    } catch (error) {
      this.logger.error(
        `Error updating investigation timestamp for investigation with guid ${investigationGuid}:`,
        error,
      );
      throw error;
    }
  }

  async addCollaborator(investigationGuid: string, appUserGuid: string): Promise<Investigation> {
    // Collaborators are saved by the shared client so the timestamp update is done first but commits last
    await this.prisma.$transaction(async (tx) => {
      await this.updateInvestigationTimestamp(investigationGuid, tx);
      await this.appUserActivityXrefService.addCollaborator("INVSTGTN", investigationGuid, appUserGuid);
    });
    const investigation = await this.findOne(investigationGuid);
    void this.eventPublisher.publishEvent(
      {
        eventVerbTypeCode: "ADDED",
        sourceId: appUserGuid,
        sourceEntityTypeCode: "USER",
        actorId: this.user.getUserGuid(),
        actorEntityTypeCode: "USER",
        targetId: investigationGuid,
        targetEntityTypeCode: "INVESTIGATION",
        content: {
          appUserActivityXrefCode: "COLLABORAT",
          investigationName: investigation.name,
        },
      },
      STREAM_TOPICS.INVESTIGATION_COLLABORATOR_ADDED,
    );
    return investigation;
  }

  async removeCollaborator(investigationGuid: string, appUserActivityXrefGuid: string): Promise<Investigation> {
    await this.prisma.$transaction(async (tx) => {
      await this.updateInvestigationTimestamp(investigationGuid, tx);
      await this.appUserActivityXrefService.removeCollaborator("INVSTGTN", investigationGuid, appUserActivityXrefGuid);
    });
    const investigation = await this.findOne(investigationGuid);
    await this.subscriptionService.deactivateIfLostAccess("INVSTGTN", investigationGuid, investigation.leadAgency);
    return investigation;
  }
}
