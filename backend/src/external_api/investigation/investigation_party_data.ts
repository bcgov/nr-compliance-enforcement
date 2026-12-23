import { formatPhonenumber, formatPostalCode } from "src/common/methods";
import {
  buildAliases,
  CASE_ACTIVITY_INVESTIGATION,
  getPartyName,
  partyRoleKey,
  ReportRow,
} from "src/external_api/party/party_data";

const CONTACT_METHOD_PHONE = "PHONE";

// Matches PARTY_ROLE_DISPLAY_ORDER on the frontend's parties tab; other roles follow in the order found
const PARTY_ROLE_DISPLAY_ORDER = ["PTYOFINTRST", "ASSCTE", "CMPLNNT", "WITNESS", "EXTRNLOFFCR", "OTHER"];

export interface InvestigationReportParty {
  partyIdentifier: string;
  partyReference?: string;
  partyAssociationRole?: string;
  placeholderName?: string;
  aliases?: Array<{ name?: string } | null>;
  contactMethods?: Array<{ typeCode?: string; value?: string; isPrimary?: boolean } | null>;
  addresses?: Array<{
    addressName?: string;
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

interface InvestigationPartyCodeMaps {
  approximateAges: Map<string, string>;
  countries: Map<string, string>;
  countrySubdivisions: Map<string, string>;
  partyRoles: Map<string, string>;
}

export interface PartyGroup {
  role: string;
  parties: Array<{ title: string; rows: ReportRow[] }>;
}

// Code tables the parties section needs; country uses the long description, as on the parties tab
export const investigationPartyCodeTableFields = `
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

export const investigationPartyFields = `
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

export const buildPartyCodeMaps = (
  codeTables: Record<string, Array<Record<string, string>>>,
): InvestigationPartyCodeMaps => ({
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

// Matches the parties tab: a published person has a person reference, a published business has a party reference
const isPublished = (party: InvestigationReportParty): boolean =>
  party.person ? !!party.person.personReference : !!party.partyReference;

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
export const buildPartyTitle = (party: InvestigationReportParty, name: string = getPartyName(party)): string => {
  // Carbone formatters can't output parentheses, so the badge text is added here
  const badges = [isIncomplete(party) ? "(Incomplete)" : "", isPublished(party) ? "(Published)" : ""];
  return [name, ...badges].filter(Boolean).join(" ");
};

// Matches getPhone on the parties tab: the primary phone only
const getPrimaryPhone = (party: InvestigationReportParty): string => {
  const phone = (party.contactMethods ?? []).find((cm) => cm?.typeCode === CONTACT_METHOD_PHONE && cm.isPrimary);
  return phone?.value ? (formatPhonenumber(phone.value) ?? phone.value) : "";
};

// Matches getPartyAddress on the parties tab: the primary address, or the first one when none is primary
const getPrimaryAddress = (party: InvestigationReportParty, codeMaps: InvestigationPartyCodeMaps): string => {
  const addresses = (party.addresses ?? []).filter(
    (address): address is NonNullable<typeof address> => address != null,
  );
  const primary = addresses.find((address) => address.isPrimary) ?? addresses[0];
  if (!primary) return "";
  return [
    primary.address,
    primary.city,
    primary.province && codeMaps.countrySubdivisions.get(primary.province),
    formatPostalCode(primary.postalCode),
    primary.country && codeMaps.countries.get(primary.country),
  ]
    .filter(Boolean)
    .join(", ");
};

// Person rows: date of birth, or the age range when there is no date of birth; empty values are left out
const buildPersonRows = (party: InvestigationReportParty, codeMaps: InvestigationPartyCodeMaps): ReportRow[] => {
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
const buildBusinessRows = (party: InvestigationReportParty, codeMaps: InvestigationPartyCodeMaps): ReportRow[] =>
  [
    { label: "Doing business as", value: buildAliases(party.aliases) },
    { label: "Primary address", value: getPrimaryAddress(party, codeMaps) },
  ].filter((row) => row.value);

// Matches the role headings on the parties tab, e.g. "Parties of interest (2)"
const roleHeading = (role: string, count: number, codeMaps: InvestigationPartyCodeMaps): string => {
  const description = codeMaps.partyRoles.get(partyRoleKey(CASE_ACTIVITY_INVESTIGATION, role)) ?? role;
  return `${toPlural(toSentenceCase(description))} (${count})`;
};

const roleOrder = (role: string): number => {
  const index = PARTY_ROLE_DISPLAY_ORDER.indexOf(role);
  return index === -1 ? PARTY_ROLE_DISPLAY_ORDER.length : index;
};

// Matches the parties tab: grouped by role in display order, then sorted by name within each role
export const buildPartyGroups = (
  parties: InvestigationReportParty[],
  codeMaps: InvestigationPartyCodeMaps,
): PartyGroup[] => {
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
