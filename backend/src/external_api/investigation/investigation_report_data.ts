import { formatDateInTimeZone, formatTime } from "src/common/methods";
import {
  buildContraventionCodeMaps,
  buildContraventionGroups,
  contraventionCodeTableFields,
  contraventionFields,
  fetchLegislations,
  InvestigationReportContravention,
} from "src/external_api/investigation/investigation_contravention_data";
import {
  buildPartyCodeMaps,
  buildPartyGroups,
  investigationPartyCodeTableFields,
  investigationPartyFields,
  InvestigationReportParty,
} from "src/external_api/investigation/investigation_party_data";
import { get, getCosGeoOrgUnitCommunities } from "src/external_api/shared_data";
import { InvestigationReportSection } from "src/types/models/reports/export-investigation-parameters";

const getOfficerName = async (token: string, appUserGuid: string | undefined): Promise<string> => {
  if (!appUserGuid) return "";

  const { data, errors } = await get(token, {
    query: `{
      appUsersByGuids(appUserGuids: [${JSON.stringify(appUserGuid)}]) {
        firstName
        lastName
      }
    }`,
  });

  if (errors) {
    throw new Error(`GraphQL errors occurred while fetching investigation officer: ${JSON.stringify(errors)}`);
  }

  const officer = data.appUsersByGuids?.[0];
  return officer ? `${officer.lastName}, ${officer.firstName}` : "";
};

// Community code -> name, only fetched when something in the report has a community
const getCommunityNames = async (token: string, needed: boolean): Promise<Map<string, string>> => {
  if (!needed) return new Map();
  const communities: Array<{ code: string; name: string }> = await getCosGeoOrgUnitCommunities(token);
  return new Map(communities.map((c) => [c.code, c.name]));
};

// The community name, or the code when it isn't found
const describeCommunity = (communityNames: Map<string, string>, community: string | undefined): string =>
  community ? (communityNames.get(community) ?? community) : "";

// Used for investigation report generation; investigation details are always included, other sections on request
export const getInvestigationReportData = async (
  token: string,
  investigationGuid: string,
  sections: InvestigationReportSection[],
  tz: string,
) => {
  const includeParties = sections.includes("parties");
  const includeContraventions = sections.includes("contraventions");

  const query = `{
    getInvestigation(investigationGuid: ${JSON.stringify(investigationGuid)}) {
      name
      openedTimestamp
      primaryInvestigatorGuid
      community
      ${includeParties || includeContraventions ? `parties { ${investigationPartyFields} }` : ""}
      ${includeContraventions ? `contraventions { ${contraventionFields} }` : ""}
    }
    ${includeParties ? investigationPartyCodeTableFields : ""}
    ${includeContraventions ? contraventionCodeTableFields : ""}
  }`;

  const { data, errors } = await get(token, { query });

  if (errors) {
    throw new Error(`GraphQL errors occurred while fetching investigation: ${JSON.stringify(errors)}`);
  }

  const { getInvestigation: investigation, ...codeTables } = data;

  if (!investigation) {
    throw new Error(`Investigation not found: ${investigationGuid}`);
  }

  const parties: InvestigationReportParty[] = (investigation.parties ?? []).filter(
    (party: InvestigationReportParty | null): party is InvestigationReportParty => party != null,
  );
  const contraventions: InvestigationReportContravention[] = (investigation.contraventions ?? []).filter(
    (contravention: InvestigationReportContravention | null): contravention is InvestigationReportContravention =>
      contravention != null,
  );
  const legislationGuids = [...new Set(contraventions.map((contravention) => contravention.legislationIdentifierRef))];

  const [primaryInvestigator, communityNames, legislations] = await Promise.all([
    getOfficerName(token, investigation.primaryInvestigatorGuid),
    getCommunityNames(token, !!investigation.community || contraventions.some((c) => c.community)),
    fetchLegislations(token, legislationGuids),
  ]);

  const partyGroups = includeParties ? buildPartyGroups(parties, buildPartyCodeMaps(codeTables)) : [];
  const contraventionGroups = includeContraventions
    ? buildContraventionGroups(
        parties,
        contraventions,
        buildContraventionCodeMaps(codeTables),
        legislations,
        (community) => describeCommunity(communityNames, community),
      )
    : [];
  const now = new Date().toISOString();

  return {
    investigationName: investigation.name ?? "",
    // Matches the complaint export: printed date and time in the user's time zone
    generatedOn: `${formatDateInTimeZone(now, tz)} at ${formatTime(now, tz)}`,
    investigationDetails: [
      { label: "Investigation ID", value: investigation.name ?? "" },
      { label: "Date opened", value: formatDateInTimeZone(investigation.openedTimestamp, tz) },
      { label: "Primary investigator", value: primaryInvestigator },
      { label: "Community", value: describeCommunity(communityNames, investigation.community) },
    ].filter((row) => row.value),
    includeParties,
    hasParties: partyGroups.length > 0,
    partyGroups,
    includeContraventions,
    hasContraventions: contraventionGroups.length > 0,
    contraventionGroups,
  };
};
