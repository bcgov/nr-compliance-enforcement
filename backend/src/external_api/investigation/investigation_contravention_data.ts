import { post } from "src/external_api/shared_data";
import { buildAliases, getPartyName, ReportRow } from "src/external_api/party/party_data";
import { buildPartyTitle, InvestigationReportParty } from "src/external_api/investigation/investigation_party_data";

const PARTY_OF_INTEREST = "PTYOFINTRST";

// Matches the decision codes on the frontend (enforcement-action-constants.ts) that have a status
const CODE_VIOLATION_TICKET = "FDVT";
const CODE_ADMINISTRATIVE_SANCTION = "ADSN";
const CODE_ORDER = "ORDR";
const CODE_COURT_PROSECUTION = "CTPR";
const CODE_ADMINISTRATIVE_PENALTY = "ADPN";

const LEGISLATION_TYPE_ACT = "ACT";
const LEGISLATION_TYPE_REGULATION = "REG";

interface ContraventionEnforcementAction {
  enforcementActionCode?: { enforcementActionCode?: string } | null;
  ticket?: { ticketOutcomeCode?: string } | null;
  sanctionStatusCode?: string;
  orderStatusCode?: string;
  courtProsecutionStatusCode?: string;
  administrativePenaltyStatusCode?: string;
}

export interface InvestigationReportContravention {
  contraventionIdentifier: string;
  legislationIdentifierRef: string;
  date?: string;
  community?: string;
  investigationParty?: Array<{
    partyIdentifier?: string | null;
    enforcementActions?: Array<ContraventionEnforcementAction | null>;
  } | null>;
}

interface ContraventionCodeMaps {
  enforcementActions: Map<string, string>;
  ticketOutcomes: Map<string, string>;
  sanctionStatuses: Map<string, string>;
  orderStatuses: Map<string, string>;
  courtProsecutionStatuses: Map<string, string>;
  administrativePenaltyStatuses: Map<string, string>;
}

export interface ContraventionGroup {
  party: string;
  contraventions: Array<{ title: string; rows: ReportRow[] }>;
}

export interface ContraventionLegislation {
  legislationTypeCode?: string;
  fullCitation?: string;
  sectionTitle?: string;
  ancestors?: Array<{ legislationTypeCode?: string; sectionTitle?: string } | null>;
}

// Code tables the contraventions section needs: decision types and each decision type's statuses
export const contraventionCodeTableFields = `
  enforcementActionCodes {
    enforcementActionCode
    shortDescription
  }
  ticketOutcomeCodes {
    ticketOutcomeCode
    shortDescription
  }
  sanctionStatusCodes {
    sanctionStatusCode
    shortDescription
  }
  orderStatusCodes {
    orderStatusCode
    shortDescription
  }
  courtProsecutionStatusCodes {
    courtProsecutionStatusCode
    shortDescription
  }
  administrativePenaltyStatusCodes {
    administrativePenaltyStatusCode
    shortDescription
  }
`;

export const contraventionFields = `
  contraventionIdentifier
  legislationIdentifierRef
  date
  community
  investigationParty {
    partyIdentifier
    enforcementActions {
      enforcementActionCode {
        enforcementActionCode
      }
      ticket {
        ticketOutcomeCode
      }
      sanctionStatusCode
      orderStatusCode
      courtProsecutionStatusCode
      administrativePenaltyStatusCode
    }
  }
`;

// Matches formatCitationWithAct on the frontend: a regulation's full citation gets its parent act in front
export const formatLegislationCitation = (legislation: ContraventionLegislation | undefined): string => {
  if (!legislation) return "";
  const chain = [
    ...(legislation.ancestors ?? []).filter((node): node is NonNullable<typeof node> => node != null),
    legislation,
  ];
  const actName = chain.find((node) => node.legislationTypeCode === LEGISLATION_TYPE_ACT)?.sectionTitle ?? "";
  const isRegulation = chain.some((node) => node.legislationTypeCode === LEGISLATION_TYPE_REGULATION);
  const citation = legislation.fullCitation ?? "";
  return isRegulation ? `${actName}, ${citation}` : citation;
};

// Legislation (with ancestors, for citations) by guid, fetched in one query
export const fetchLegislations = async (
  token: string,
  legislationGuids: string[],
): Promise<Map<string, ContraventionLegislation>> => {
  if (legislationGuids.length === 0) {
    return new Map();
  }

  const legislationQueries = legislationGuids
    .map(
      (
        guid,
        index,
      ) => `legislation_${index}: legislation(legislationGuid: ${JSON.stringify(guid)}, includeAncestors: true) {
        legislationTypeCode
        fullCitation
        sectionTitle
        ancestors {
          legislationTypeCode
          sectionTitle
        }
      }`,
    )
    .join("\n");

  // POST rather than GET: the query grows with each contravention's legislation, and in a GET it would go in the
  // URL, which the server limits (16 KB by default in Node)
  const { response, error } = await post(token, { query: `{ ${legislationQueries} }` });
  if (error) throw new Error(`Request failed while fetching legislation: ${error.message}`);

  const errors = response?.data?.errors;
  if (errors) {
    throw new Error(`GraphQL errors occurred while fetching legislation: ${JSON.stringify(errors)}`);
  }

  const data = response.data.data;
  return new Map(legislationGuids.map((guid, index) => [guid, data[`legislation_${index}`]]));
};

export const buildContraventionCodeMaps = (
  codeTables: Record<string, Array<Record<string, string>>>,
): ContraventionCodeMaps => ({
  enforcementActions: new Map(
    codeTables.enforcementActionCodes.map((c) => [c.enforcementActionCode, c.shortDescription]),
  ),
  ticketOutcomes: new Map(codeTables.ticketOutcomeCodes.map((c) => [c.ticketOutcomeCode, c.shortDescription])),
  sanctionStatuses: new Map(codeTables.sanctionStatusCodes.map((c) => [c.sanctionStatusCode, c.shortDescription])),
  orderStatuses: new Map(codeTables.orderStatusCodes.map((c) => [c.orderStatusCode, c.shortDescription])),
  courtProsecutionStatuses: new Map(
    codeTables.courtProsecutionStatusCodes.map((c) => [c.courtProsecutionStatusCode, c.shortDescription]),
  ),
  administrativePenaltyStatuses: new Map(
    codeTables.administrativePenaltyStatusCodes.map((c) => [c.administrativePenaltyStatusCode, c.shortDescription]),
  ),
});

// Short description for a code, falling back to the code itself
const describe = (descriptions: Map<string, string>, code: string | undefined): string =>
  code ? (descriptions.get(code) ?? code) : "";

// Each decision type keeps its status in its own field (as in the enforcement action form); other types have none
const getDecisionStatus = (action: ContraventionEnforcementAction, codeMaps: ContraventionCodeMaps): string => {
  switch (action.enforcementActionCode?.enforcementActionCode) {
    case CODE_VIOLATION_TICKET:
      return describe(codeMaps.ticketOutcomes, action.ticket?.ticketOutcomeCode);
    case CODE_ADMINISTRATIVE_SANCTION:
      return describe(codeMaps.sanctionStatuses, action.sanctionStatusCode);
    case CODE_ORDER:
      return describe(codeMaps.orderStatuses, action.orderStatusCode);
    case CODE_COURT_PROSECUTION:
      return describe(codeMaps.courtProsecutionStatuses, action.courtProsecutionStatusCode);
    case CODE_ADMINISTRATIVE_PENALTY:
      return describe(codeMaps.administrativePenaltyStatuses, action.administrativePenaltyStatusCode);
    default:
      return "";
  }
};

// One table per contravention: date and community, then a Decision row for each of this party's decisions, with the
// decision status in parentheses when the decision type has one (as on the contraventions tab)
const buildContraventionTable = (
  contravention: InvestigationReportContravention,
  partyGuid: string | null,
  codeMaps: ContraventionCodeMaps,
  legislations: Map<string, ContraventionLegislation>,
  communityName: (community: string | undefined) => string,
) => {
  // Matches the contraventions tab: a known party matches by guid; the unknown party is the entry with no party
  const link = (contravention.investigationParty ?? []).find((p) =>
    partyGuid ? p?.partyIdentifier === partyGuid : p != null && !p.partyIdentifier,
  );
  const decisionRows = (link?.enforcementActions ?? [])
    .filter((action): action is ContraventionEnforcementAction => action != null)
    .map((action) => {
      const decision = describe(codeMaps.enforcementActions, action.enforcementActionCode?.enforcementActionCode);
      const status = getDecisionStatus(action, codeMaps);
      return { label: "Decision", value: status ? `${decision} (${status})` : decision };
    });

  return {
    title: formatLegislationCitation(legislations.get(contravention.legislationIdentifierRef)),
    rows: [
      // The contravention date is date-only; take the date part as-is so it never shifts with the time zone
      { label: "Date of contravention", value: contravention.date ? contravention.date.split("T")[0] : "" },
      { label: "Community", value: communityName(contravention.community) },
      ...decisionRows,
    ].filter((row) => row.value),
  };
};

// Matches groupContraventionsByParty on the contraventions tab: a contravention is listed under each of its parties,
// and under the unknown party when it has none or has an entry without a party
const groupContraventionsByParty = (contraventions: InvestigationReportContravention[]) => {
  const byParty = new Map<string | null, InvestigationReportContravention[]>();
  for (const contravention of contraventions) {
    const links = contravention.investigationParty ?? [];
    const partyGuids = links.length ? links.map((link) => link?.partyIdentifier || null) : [null];
    for (const partyGuid of partyGuids) {
      byParty.set(partyGuid, [...(byParty.get(partyGuid) ?? []), contravention]);
    }
  }
  return byParty;
};

// Matches the contraventions tab: parties of interest by name, then the unknown party; parties without
// contraventions are left out of the report. Contraventions are in date order, as the tab sorts them by default
export const buildContraventionGroups = (
  parties: InvestigationReportParty[],
  contraventions: InvestigationReportContravention[],
  codeMaps: ContraventionCodeMaps,
  legislations: Map<string, ContraventionLegislation>,
  communityName: (community: string | undefined) => string,
): ContraventionGroup[] => {
  const byParty = groupContraventionsByParty(contraventions);
  const toTables = (partyGuid: string | null) =>
    [...(byParty.get(partyGuid) ?? [])]
      .sort((left, right) => (left.date ?? "").localeCompare(right.date ?? ""))
      .map((contravention) => buildContraventionTable(contravention, partyGuid, codeMaps, legislations, communityName));

  const knownGroups = parties
    .filter((party) => party.partyAssociationRole === PARTY_OF_INTEREST && byParty.has(party.partyIdentifier))
    .sort((left, right) => getPartyName(left).localeCompare(getPartyName(right)))
    .map((party) => {
      // Matches the tab's group heading: an organization's aliases follow its name
      const aliases = buildAliases(party.aliases);
      const name = party.business && aliases ? `${getPartyName(party)} (${aliases})` : getPartyName(party);
      return { party: buildPartyTitle(party, name), contraventions: toTables(party.partyIdentifier) };
    });
  const unknownGroups = byParty.has(null) ? [{ party: "Unknown party", contraventions: toTables(null) }] : [];

  return [...knownGroups, ...unknownGroups];
};
