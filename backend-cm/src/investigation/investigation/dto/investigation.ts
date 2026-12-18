import { createMap, forMember, mapFrom, Mapper } from "@automapper/core";

import { investigation } from "../../../../prisma/investigation/investigation.unsupported_types";
import { InvestigationStatusCode } from "../../../investigation/investigation_status_code/dto/investigation_status_code";
import { Field, InputType, ObjectType } from "@nestjs/graphql";
import { PaginatedResult } from "src/common/pagination.utility";
import { PageInfo } from "src/shared/case_file/dto/case_file";
import { IsOptional } from "class-validator";
import { Point, PointScalar } from "src/common/custom_scalars";
import { InvestigationParty } from "src/investigation/investigation_party/dto/investigation_party";
import { Contravention } from "../../../investigation/contravention/dto/contravention";
import { Task } from "src/investigation/task/dto/task";
import { AppUserActivityXref } from "src/shared/app_user_activity_xref/dto/app_user_activity_xref";

export class Investigation {
  investigationGuid: string;
  description?: string;
  leadAgency: string;
  investigationStatus: InvestigationStatusCode;
  openedTimestamp: Date;
  updatedTimestamp: Date;
  caseIdentifier: string;
  createdByAppUserGuid?: string;
  locationGeometry?: Point;
  locationAddress?: string;
  locationDescription?: string;
  name: string;
  supervisorGuid: string;
  primaryInvestigatorGuid: string;
  fileCoordinatorGuid?: string;
  adminSupportGuids?: string[];
  discoveryDate: Date;
  discoveryTime?: Date;
  community?: string;
  investigationSourceCode?: string;
  parties: [InvestigationParty];
  contraventions: [Contravention];
  tasks: [Task];
  collaborators: AppUserActivityXref[];
}

export class InvestigationCloseEligibility {
  isEligible: boolean;
  contraventionsWithoutDecisionCount: number;
  openTaskCount: number;
}

export class InvestigationAssignees {
  primaryInvestigators: string[];
  fileCoordinators: string[];
  adminSupports: string[];
  supervisors: string[];
}

@InputType()
export class InvestigationFilters {
  @Field(() => String, { nullable: true })
  @IsOptional()
  search?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  leadAgency?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  investigationStatus?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  region?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  zone?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  community?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  primaryInvestigator?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  fileCoordinator?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  adminSupport?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  supervisor?: string;

  @Field(() => Date, { nullable: true })
  @IsOptional()
  startDate?: Date;

  @Field(() => Date, { nullable: true })
  @IsOptional()
  endDate?: Date;

  @Field(() => String, { nullable: true })
  @IsOptional()
  investigationSource?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  act?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  regulation?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  decision?: string;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  noEnforcementAction?: boolean;

  @Field(() => String, { nullable: true })
  @IsOptional()
  sortBy?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  sortOrder?: string;
}

@InputType()
export class CreateInvestigationInput {
  @Field(() => String, { nullable: true })
  @IsOptional()
  caseIdentifier?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  complaintIdentifier?: string;

  @Field(() => String)
  leadAgency: string;

  @Field(() => String)
  description: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  investigationStatus?: string;

  @Field(() => PointScalar, { nullable: true })
  @IsOptional()
  locationGeometry?: Point;

  @Field(() => String)
  @IsOptional()
  locationDescription: string;

  @Field(() => String)
  @IsOptional()
  locationAddress: string;

  @Field(() => String)
  @IsOptional()
  name: string;

  @Field(() => String)
  createdByAppUserGuid: string;

  @Field(() => String)
  supervisorGuid: string;

  @Field(() => String)
  primaryInvestigatorGuid: string;

  @Field(() => String)
  @IsOptional()
  fileCoordinatorGuid: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  adminSupportGuids?: string[];

  @Field(() => Date)
  discoveryDate: Date;

  @Field(() => Date, { nullable: true })
  @IsOptional()
  discoveryTime?: Date;

  @Field(() => String, { nullable: true })
  @IsOptional()
  community?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  investigationSourceCode?: string;
}

@InputType()
export class UpdateInvestigationInput {
  @Field(() => String)
  leadAgency: string;

  @Field(() => String)
  description: string;

  @Field(() => String)
  investigationStatus: string;

  @Field(() => PointScalar, { nullable: true })
  @IsOptional()
  locationGeometry?: Point;

  @Field(() => String)
  @IsOptional()
  locationDescription?: string;

  @Field(() => String)
  @IsOptional()
  locationAddress?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  name?: string;

  @Field(() => String)
  supervisorGuid: string;

  @Field(() => String)
  primaryInvestigatorGuid: string;

  @Field(() => String)
  @IsOptional()
  fileCoordinatorGuid?: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  adminSupportGuids?: string[];

  @Field(() => Date)
  discoveryDate: Date;

  @Field(() => Date, { nullable: true })
  @IsOptional()
  discoveryTime?: Date;

  @Field(() => String, { nullable: true })
  @IsOptional()
  community?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  investigationSourceCode?: string;
}

export const mapPrismaInvestigationToInvestigation = (mapper: Mapper) => {
  createMap<investigation, Investigation>(
    mapper,
    "investigation",
    "Investigation",
    forMember(
      (dest) => dest.investigationGuid,
      mapFrom((src) => src.investigation_guid),
    ),
    forMember(
      (dest) => dest.description,
      mapFrom((src) => src.investigation_description),
    ),
    forMember(
      (dest) => dest.leadAgency,
      mapFrom((src) => src.owned_by_agency_ref),
    ),
    forMember(
      (dest) => dest.investigationStatus,
      mapFrom((src) =>
        mapper.map(src.investigation_status_code, "investigation_status_code", "InvestigationStatusCode"),
      ),
    ),
    forMember(
      (dest) => dest.locationDescription,
      mapFrom((src) => src.location_description),
    ),
    forMember(
      (dest) => dest.locationAddress,
      mapFrom((src) => src.location_address),
    ),
    forMember(
      (dest) => dest.openedTimestamp,
      mapFrom((src) => src.investigation_opened_utc_timestamp),
    ),
    forMember(
      (dest) => dest.updatedTimestamp,
      mapFrom((src) => src.update_utc_timestamp as Date),
    ),
    forMember(
      (dest) => dest.locationGeometry,
      mapFrom((src) => src.location_geometry_point),
    ),
    forMember(
      (dest) => dest.name,
      mapFrom((src) => src.name),
    ),
    forMember(
      (dest) => dest.createdByAppUserGuid,
      mapFrom((src) => src.created_by_app_user_guid_ref),
    ),
    forMember(
      (dest) => dest.discoveryDate,
      mapFrom((src) => src.discovery_date_utc_date),
    ),
    forMember(
      (dest) => dest.discoveryTime,
      mapFrom((src) => src.discovery_date_utc_time),
    ),
    forMember(
      (dest) => dest.community,
      mapFrom((src) => src.geo_organization_unit_code_ref ?? undefined),
    ),
    forMember(
      (dest) => dest.investigationSourceCode,
      mapFrom((src) => src.investigation_source ?? undefined),
    ),
    forMember(
      (dest) => dest.parties,
      mapFrom((src) => mapper.mapArray(src.investigation_party ?? [], "investigation_party", "InvestigationParty")),
    ),
    forMember(
      (dest) => dest.contraventions,
      mapFrom((src) => mapper.mapArray(src.contravention ?? [], "contravention", "Contravention")),
    ),
    forMember(
      (dest) => dest.tasks,
      mapFrom((src) => mapper.mapArray(src.task ?? [], "task", "Task")),
    ),
  );
};

@ObjectType()
export class InvestigationResult implements PaginatedResult<Investigation> {
  @Field(() => [Investigation])
  items: Investigation[];

  @Field(() => PageInfo)
  pageInfo: PageInfo;
}
