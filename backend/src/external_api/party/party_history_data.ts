import { formatDateInTimeZone } from "src/common/methods";
import { get, post } from "src/external_api/shared_data";
import {
  buildCodeMaps,
  CASE_ACTIVITY_INSPECTION,
  CASE_ACTIVITY_INVESTIGATION,
  describeCode,
  partyRoleKey,
  ReportCodeMaps,
  ReportCodeTables,
  ReportRow,
} from "src/external_api/party/party_data";
import {
  ContraventionLegislation,
  fetchLegislations,
  formatLegislationCitation,
} from "src/external_api/investigation/investigation_contravention_data";

const OPEN_STATUS = "Open";

interface HistoryContravention {
  legislationIdentifierRef: string;
  investigationParty?: Array<{
    partyReference?: string;
    enforcementActions?: Array<{
      enforcementActionCode?: { enforcementActionCode?: string };
      ticket?: { ticketOutcomeCode?: string } | null;
    } | null>;
  } | null>;
}

interface HistoryInvestigation {
  investigationGuid: string;
  name?: string;
  leadAgency?: string;
  openedTimestamp?: string;
  investigationStatus?: { shortDescription?: string };
  primaryInvestigatorGuid?: string;
  supervisorGuid?: string;
  contraventions?: Array<HistoryContravention | null>;
}

interface HistoryInspection {
  inspectionGuid: string;
  name?: string;
  leadAgency?: string;
  inspectionStatus?: { shortDescription?: string };
}

interface HistoryData {
  partyHistoryInvestigations?: HistoryInvestigation[];
  partyHistoryInspections?: HistoryInspection[];
  partyHistoryCaseFiles?: Array<{ activities?: Array<{ activityIdentifier?: string } | null> }>;
  InvestigationParties?: Array<{ investigationGuid?: string; partyAssociationRole?: string }>;
  InspectionParties?: Array<{ inspectionGuid?: string; partyAssociationRole?: string }>;
}

interface HistoryActivity {
  name: string;
  role: string;
  dateOpened: string;
  agency: string;
  status: string;
  primaryInvestigator: string;
  supervisor: string;
  contraventions: HistoryContravention[];
}

export interface HistoryEntry {
  name: string;
  // Role through Status (empty values left out), then "Contravention" (citation) rows, each followed by a
  // "Decision" row when there is one
  rows: ReportRow[];
}

interface HistoryOfficer {
  appUserGuid: string;
  firstName?: string;
  lastName?: string;
}

// One line per contravention decision for this party; a contravention with no decisions still shows its citation
const buildContraventionLines = (
  contraventions: HistoryContravention[],
  partyReference: string,
  legislations: Map<string, ContraventionLegislation>,
  codeMaps: ReportCodeMaps,
) =>
  contraventions.flatMap((contravention) => {
    const citation = formatLegislationCitation(legislations.get(contravention.legislationIdentifierRef));
    const matchingParty = (contravention.investigationParty ?? []).find(
      (party) => party?.partyReference === partyReference,
    );
    const enforcementActions = (matchingParty?.enforcementActions ?? []).filter(
      (enforcementAction): enforcementAction is NonNullable<typeof enforcementAction> => enforcementAction != null,
    );

    if (enforcementActions.length === 0) {
      return [{ contravention: citation, decision: "" }];
    }

    return enforcementActions.map((enforcementAction) => {
      const decision = describeCode(
        codeMaps.enforcementActions,
        enforcementAction.enforcementActionCode?.enforcementActionCode,
      );
      const ticketOutcomeCode = enforcementAction.ticket?.ticketOutcomeCode;
      return {
        contravention: citation,
        decision: ticketOutcomeCode
          ? `${decision} (${codeMaps.ticketOutcomes.get(ticketOutcomeCode) ?? ""})`
          : decision,
      };
    });
  });

// One entry per activity: its details, then a Contravention row and a Decision row per contravention decision
const buildHistoryEntries = (
  activities: HistoryActivity[],
  partyReference: string,
  legislations: Map<string, ContraventionLegislation>,
  codeMaps: ReportCodeMaps,
): HistoryEntry[] =>
  activities.map((activity) => ({
    name: activity.name,
    rows: [
      ...[
        { label: "Role", value: activity.role },
        { label: "Date opened", value: activity.dateOpened },
        { label: "Primary investigator", value: activity.primaryInvestigator },
        { label: "Supervisor", value: activity.supervisor },
        { label: "Agency", value: activity.agency },
        { label: "Status", value: activity.status },
      ].filter((row) => row.value),
      ...buildContraventionLines(activity.contraventions, partyReference, legislations, codeMaps).flatMap((line) => [
        { label: "Contravention", value: line.contravention },
        ...(line.decision ? [{ label: "Decision", value: line.decision }] : []),
      ]),
    ],
  }));

// Matches PartyComplianceHistory on the frontend: activities come from the party's case files, sorted by name
const buildHistoryActivities = (
  data: HistoryData,
  officers: Map<string, string>,
  codeMaps: ReportCodeMaps,
  tz: string,
): HistoryActivity[] => {
  const investigations = new Map((data.partyHistoryInvestigations ?? []).map((i) => [i.investigationGuid, i]));
  const inspections = new Map((data.partyHistoryInspections ?? []).map((i) => [i.inspectionGuid, i]));
  const investigationRoles = new Map(
    (data.InvestigationParties ?? []).map((p) => [p.investigationGuid, p.partyAssociationRole]),
  );
  const inspectionRoles = new Map(
    (data.InspectionParties ?? []).map((p) => [p.inspectionGuid, p.partyAssociationRole]),
  );
  const officerName = (guid?: string) => (guid ? (officers.get(guid) ?? "-") : "-");
  // Unlike the party details role, history roles have no code fallback (matches getPartyRoleText)
  const roleText = (caseActivityTypeCode: string, role?: string) =>
    role ? (codeMaps.partyRoles.get(partyRoleKey(caseActivityTypeCode, role)) ?? "") : "";

  const activityIds = [
    ...new Set(
      (data.partyHistoryCaseFiles ?? []).flatMap((caseFile) =>
        (caseFile.activities ?? [])
          .map((activity) => activity?.activityIdentifier)
          .filter((activityId): activityId is string => !!activityId),
      ),
    ),
  ];

  const activities: HistoryActivity[] = [];
  for (const activityId of activityIds) {
    const investigation = investigations.get(activityId);
    if (investigation) {
      const status = investigation.investigationStatus?.shortDescription ?? "";
      activities.push({
        name: investigation.name ?? "",
        role: roleText(CASE_ACTIVITY_INVESTIGATION, investigationRoles.get(activityId)),
        dateOpened: formatDateInTimeZone(investigation.openedTimestamp, tz),
        agency: codeMaps.agencies.get(investigation.leadAgency ?? "") ?? "",
        status,
        primaryInvestigator: officerName(investigation.primaryInvestigatorGuid),
        supervisor: officerName(investigation.supervisorGuid),
        // Open investigations show no contravention details
        contraventions:
          status === OPEN_STATUS
            ? []
            : (investigation.contraventions ?? []).filter(
                (contravention): contravention is HistoryContravention => contravention != null,
              ),
      });
    }

    const inspection = inspections.get(activityId);
    if (inspection) {
      activities.push({
        name: inspection.name ?? "",
        role: roleText(CASE_ACTIVITY_INSPECTION, inspectionRoles.get(activityId)),
        dateOpened: "",
        agency: codeMaps.agencies.get(inspection.leadAgency ?? "") ?? "",
        status: inspection.inspectionStatus?.shortDescription ?? "",
        primaryInvestigator: "",
        supervisor: "",
        contraventions: [],
      });
    }
  }

  return activities.sort((left, right) => left.name.localeCompare(right.name));
};

// Officer names and contravention legislation for the history rows, fetched in parallel
const getHistoryLookups = async (token: string, investigations: HistoryInvestigation[]) => {
  const officerGuids = [
    ...new Set(
      investigations
        .flatMap((i) => [i.primaryInvestigatorGuid, i.supervisorGuid])
        .filter((guid): guid is string => !!guid),
    ),
  ];
  const legislationGuids = [
    ...new Set(
      investigations.flatMap((i) =>
        (i.contraventions ?? [])
          .filter((contravention): contravention is HistoryContravention => contravention != null)
          .map((contravention) => contravention.legislationIdentifierRef),
      ),
    ),
  ];

  const [officers, legislations] = await Promise.all([
    fetchOfficers(token, officerGuids),
    fetchLegislations(token, legislationGuids),
  ]);
  return { officers, legislations };
};

// Officer names ("Last, First") by guid, fetched in one query
const fetchOfficers = async (token: string, officerGuids: string[]): Promise<Map<string, string>> => {
  if (officerGuids.length === 0) {
    return new Map();
  }

  const officerGuidList = officerGuids.map((guid) => JSON.stringify(guid)).join(", ");

  // POST rather than GET: the query grows with the number of officers across the party's history, and in a GET it
  // would go in the URL, which the server limits (16 KB by default in Node)
  const { response, error } = await post(token, {
    query: `{
      appUsersByGuids(appUserGuids: [${officerGuidList}]) {
        appUserGuid
        firstName
        lastName
      }
    }`,
  });
  if (error) throw new Error(`Request failed while fetching party history lookups: ${error.message}`);

  const errors = response?.data?.errors;
  if (errors) {
    throw new Error(`GraphQL errors occurred while fetching party history lookups: ${JSON.stringify(errors)}`);
  }

  return new Map<string, string>(
    (response.data.data.appUsersByGuids ?? []).map((u: HistoryOfficer) => [
      u.appUserGuid,
      `${u.lastName}, ${u.firstName}`,
    ]),
  );
};

// Compliance and enforcement history for the shared party behind this party
export const getPartyHistory = async (
  token: string,
  partyReference: string,
  partyTypeGuid: string,
  partyType: string,
  codeTables: ReportCodeTables,
  tz: string,
) => {
  if (!partyReference || !partyTypeGuid) {
    return [];
  }

  const query = `{
    partyHistoryInvestigations(partyId: "${partyTypeGuid}", partyType: "${partyType}") {
      investigationGuid
      name
      leadAgency
      openedTimestamp
      investigationStatus {
        shortDescription
      }
      primaryInvestigatorGuid
      supervisorGuid
      contraventions {
        legislationIdentifierRef
        investigationParty {
          partyReference
          enforcementActions {
            enforcementActionCode {
              enforcementActionCode
            }
            ticket {
              ticketOutcomeCode
            }
          }
        }
      }
    }
    partyHistoryInspections(partyId: "${partyTypeGuid}", partyType: "${partyType}") {
      inspectionGuid
      name
      leadAgency
      inspectionStatus {
        shortDescription
      }
    }
    partyHistoryCaseFiles(partyId: "${partyTypeGuid}", partyType: "${partyType}") {
      activities {
        activityIdentifier
      }
    }
    InvestigationParties(partyRefId: "${partyReference}") {
      investigationGuid
      partyAssociationRole
    }
    InspectionParties(partyRefId: "${partyReference}") {
      inspectionGuid
      partyAssociationRole
    }
  }`;

  const { data, errors } = await get(token, { query });

  if (errors) {
    throw new Error(`GraphQL errors occurred while fetching party history: ${JSON.stringify(errors)}`);
  }

  const codeMaps = buildCodeMaps(codeTables);
  const { officers, legislations } = await getHistoryLookups(token, data.partyHistoryInvestigations ?? []);
  const activities = buildHistoryActivities(data, officers, codeMaps, tz);
  return buildHistoryEntries(activities, partyReference, legislations, codeMaps);
};
