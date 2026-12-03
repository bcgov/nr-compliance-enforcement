import { formatDateInTimeZone, formatPhonenumber, formatTime } from "src/common/methods";
import { get, getCosGeoOrgUnitCommunities } from "src/external_api/shared_data";
import {
  buildAliases,
  CASE_ACTIVITY_INVESTIGATION,
  getPartyName,
  partyRoleKey,
  ReportRow,
} from "src/external_api/party/party_data";
import { InvestigationReportSection } from "src/types/models/reports/export-investigation-parameters";

const CONTACT_METHOD_PHONE = "PHONE";

// Matches PARTY_ROLE_DISPLAY_ORDER on the frontend's parties tab; other roles follow in the order found
const PARTY_ROLE_DISPLAY_ORDER = ["PTYOFINTRST", "ASSCTE", "CMPLNNT", "WITNESS", "EXTRNLOFFCR", "OTHER"];

interface InvestigationReportParty {
  partyIdentifier: string;
  partyReference?: string;
  partyAssociationRole?: string;
  placeholderName?: string;
  aliases?: Array<{ name?: string } | null>;
  contactMethods?: Array<{ typeCode?: string; value?: string; isPrimary?: boolean } | null>;
  addresses?: Array<{
    addressName: string;
    address?: string;
    city?: string;
    province?: string;
    postalCode?: string;
    country?: string;
    isPrimary?: boolean;
  } | null>;
  person?: {
    personReference?: string;
    firstName?: string;
    middleNames?: string;
    lastName?: string;
    dateOfBirth?: string;
    approximateAgeCode?: string;
  } | null;
  business?: { businessReference?: string; name?: string } | null;
}

interface InvestigationReportCodeMaps {
  approximateAges: Map<string, string>;
  countries: Map<string, string>;
  countrySubdivisions: Map<string, string>;
  partyRoles: Map<string, string>;
}

interface PartyGroup {
  role: string;
  parties: Array<{ title: string; rows: ReportRow[] }>;
}

// Code tables the parties section needs; country uses the long description, as on the parties tab
const investigationReportCodeTableFields = `
  approximateAgeCodes {
    approximateAgeCode
    shortDescription
  }
  countries {
    countryCode
    longDescription
  }
  countrySubdivisions {
    countrySubdivisionCode
    shortDescription
  }
  partyAssociationRoles {
    partyAssociationRole
    caseActivityTypeCode
    shortDescription
  }
`;

const investigationPartyFields = `
  partyIdentifier
  partyReference
  partyAssociationRole
  placeholderName
  aliases {
    name
  }
  contactMethods {
    typeCode
    value
    isPrimary
  }
  addresses {
    addressName
    address
    city
    province
    postalCode
    country
    isPrimary
  }
  person {
    personReference
    firstName
    middleNames
    lastName
    dateOfBirth
    approximateAgeCode
  }
  business {
    businessReference
    name
  }
`;

// Matches toSentenceCase on the frontend
const toSentenceCase = (text: string): string =>
  text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() : text;

// Matches toPlural on the frontend
const toPlural = (text: string): string => {
  const ofIndex = text.toLowerCase().indexOf(" of ");
  if (ofIndex !== -1) return toPlural(text.slice(0, ofIndex)) + text.slice(ofIndex);
  if (/[^aeiou]y$/i.test(text)) return text.slice(0, -1) + "ies";
  if (/(s|x|z|ch|sh)$/i.test(text)) return text + "es";
  return text + "s";
};

const buildCodeMaps = (codeTables: Record<string, Array<Record<string, string>>>): InvestigationReportCodeMaps => ({
  approximateAges: new Map(codeTables.approximateAgeCodes.map((c) => [c.approximateAgeCode, c.shortDescription])),
  countries: new Map(codeTables.countries.map((c) => [c.countryCode, c.longDescription])),
  countrySubdivisions: new Map(
    codeTables.countrySubdivisions.map((c) => [c.countrySubdivisionCode, c.shortDescription]),
  ),
  partyRoles: new Map(
    codeTables.partyAssociationRoles.map((c) => [
      partyRoleKey(c.caseActivityTypeCode, c.partyAssociationRole),
      c.shortDescription,
    ]),
  ),
});

// Matches hasCompleteAddress on the frontend: an address counts when it has a name, address line 1 and country
const hasCompleteAddress = (address: NonNullable<InvestigationReportParty["addresses"]>[number]): boolean =>
  !!(address?.addressName?.trim() && address?.address?.trim() && address?.country?.trim());

// Matches isPartyIncomplete on the parties tab (getPartyMissingFields on the frontend): missing a field needed
// before an enforcement action can be logged
const isIncomplete = (party: InvestigationReportParty): boolean => {
  if (party.person) {
    return !party.person.firstName || !party.person.lastName || !party.person.dateOfBirth;
  }
  if (party.business) {
    return !party.business.name?.trim() || !(party.addresses ?? []).some(hasCompleteAddress);
  }
  return false;
};

// The party's name followed by its parties tab badges, e.g. "SMITH, John (Incomplete) (Published)"
const buildPartyTitle = (party: InvestigationReportParty): string => {
  // Carbone formatters can't output parentheses, so the badge text is added here
  const badges = [isIncomplete(party) ? "(Incomplete)" : "", isPublished(party) ? "(Published)" : ""];
  return [getPartyName(party), ...badges].filter(Boolean).join(" ");
};

// Matches the parties tab: a published person has a person reference, a published business has a party reference
const isPublished = (party: InvestigationReportParty): boolean =>
  party.person ? !!party.person.personReference : !!party.partyReference;

// Matches getPhone on the parties tab: the primary phone only
const getPrimaryPhone = (party: InvestigationReportParty): string => {
  const phone = (party.contactMethods ?? []).find((cm) => cm?.typeCode === CONTACT_METHOD_PHONE && cm.isPrimary);
  return phone?.value ? (formatPhonenumber(phone.value) ?? phone.value) : "";
};

// Matches getPartyAddress on the parties tab: the primary address, or the first one when none is primary
const getPrimaryAddress = (party: InvestigationReportParty, codeMaps: InvestigationReportCodeMaps): string => {
  const addresses = (party.addresses ?? []).filter(
    (address): address is NonNullable<typeof address> => address != null,
  );
  const primary = addresses.find((address) => address.isPrimary) ?? addresses[0];
  if (!primary) return "";
  return [
    primary.address,
    primary.city,
    primary.province && codeMaps.countrySubdivisions.get(primary.province),
    primary.postalCode,
    primary.country && codeMaps.countries.get(primary.country),
  ]
    .filter(Boolean)
    .join(", ");
};

// Person rows: date of birth, or the age range when there is no date of birth; empty values are left out
const buildPersonRows = (party: InvestigationReportParty, codeMaps: InvestigationReportCodeMaps): ReportRow[] => {
  const person = party.person;
  // Date of birth is date-only; take the date part as-is so it never shifts with the server time zone
  const dateOfBirth = person?.dateOfBirth ? person.dateOfBirth.split("T")[0] : "";
  const approximateAge = person?.approximateAgeCode
    ? (codeMaps.approximateAges.get(person.approximateAgeCode) ?? person.approximateAgeCode)
    : "";

  return [
    { label: "Date of birth", value: dateOfBirth },
    { label: "Age range", value: dateOfBirth ? "" : approximateAge },
    { label: "Alias(es)", value: buildAliases(party.aliases) },
    { label: "Primary phone", value: getPrimaryPhone(party) },
    { label: "Primary address", value: getPrimaryAddress(party, codeMaps) },
  ].filter((row) => row.value);
};

// Business rows: the legal name is the table title; empty values are left out
const buildBusinessRows = (party: InvestigationReportParty, codeMaps: InvestigationReportCodeMaps): ReportRow[] =>
  [
    { label: "Doing business as", value: buildAliases(party.aliases) },
    { label: "Primary address", value: getPrimaryAddress(party, codeMaps) },
  ].filter((row) => row.value);

// Matches the role headings on the parties tab, e.g. "Parties of interest (2)"
const roleHeading = (role: string, count: number, codeMaps: InvestigationReportCodeMaps): string => {
  const description = codeMaps.partyRoles.get(partyRoleKey(CASE_ACTIVITY_INVESTIGATION, role)) ?? role;
  return `${toPlural(toSentenceCase(description))} (${count})`;
};

const roleOrder = (role: string): number => {
  const index = PARTY_ROLE_DISPLAY_ORDER.indexOf(role);
  return index === -1 ? PARTY_ROLE_DISPLAY_ORDER.length : index;
};

// Matches the parties tab: grouped by role in display order, then sorted by name within each role
const buildPartyGroups = (parties: InvestigationReportParty[], codeMaps: InvestigationReportCodeMaps): PartyGroup[] => {
  const byRole = new Map<string, InvestigationReportParty[]>();
  for (const party of parties) {
    const role = party.partyAssociationRole ?? "";
    byRole.set(role, [...(byRole.get(role) ?? []), party]);
  }

  return [...byRole.entries()]
    .sort(([left], [right]) => roleOrder(left) - roleOrder(right))
    .map(([role, roleParties]) => ({
      role: roleHeading(role, roleParties.length, codeMaps),
      parties: [...roleParties]
        .sort((left, right) => getPartyName(left).localeCompare(getPartyName(right)))
        .map((party) => ({
          title: buildPartyTitle(party),
          rows: party.person ? buildPersonRows(party, codeMaps) : buildBusinessRows(party, codeMaps),
        })),
    }));
};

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

// Matches the investigation summary: the community name, or the code when it isn't found
const getCommunityName = async (token: string, community: string | undefined): Promise<string> => {
  if (!community) return "";
  const communities: Array<{ code: string; name: string }> = await getCosGeoOrgUnitCommunities(token);
  return communities.find((c) => c.code === community)?.name ?? community;
};

// Used for investigation report generation; investigation details are always included, other sections on request
export const getInvestigationReportData = async (
  token: string,
  investigationGuid: string,
  sections: InvestigationReportSection[],
  tz: string,
) => {
  const includeParties = sections.includes("parties");

  const query = `{
    getInvestigation(investigationGuid: ${JSON.stringify(investigationGuid)}) {
      name
      openedTimestamp
      primaryInvestigatorGuid
      community
      ${includeParties ? `parties { ${investigationPartyFields} }` : ""}
    }
    ${includeParties ? investigationReportCodeTableFields : ""}
  }`;

  const { data, errors } = await get(token, { query });

  if (errors) {
    throw new Error(`GraphQL errors occurred while fetching investigation: ${JSON.stringify(errors)}`);
  }

  const { getInvestigation: investigation, ...codeTables } = data;

  if (!investigation) {
    throw new Error(`Investigation not found: ${investigationGuid}`);
  }

  const [primaryInvestigator, community] = await Promise.all([
    getOfficerName(token, investigation.primaryInvestigatorGuid),
    getCommunityName(token, investigation.community),
  ]);

  const parties: InvestigationReportParty[] = (investigation.parties ?? []).filter(
    (party: InvestigationReportParty | null): party is InvestigationReportParty => party != null,
  );
  const partyGroups = includeParties ? buildPartyGroups(parties, buildCodeMaps(codeTables)) : [];
  const now = new Date().toISOString();

  return {
    investigationName: investigation.name ?? "",
    // Matches the complaint export: printed date and time in the user's time zone
    generatedOn: `${formatDateInTimeZone(now, tz)} at ${formatTime(now, tz)}`,
    investigationDetails: [
      { label: "Investigation ID", value: investigation.name ?? "" },
      { label: "Date opened", value: formatDateInTimeZone(investigation.openedTimestamp, tz) },
      { label: "Primary investigator", value: primaryInvestigator },
      { label: "Community", value: community },
    ].filter((row) => row.value),
    includeParties,
    hasParties: partyGroups.length > 0,
    partyGroups,
  };
};
