import { GroupBase } from "react-select";
import Option from "@apptypes/app/option";
import { InvestigationParty } from "@/generated/graphql";
import { PartyAssociationRole } from "@apptypes/app/shared/party-association-role";
import { comparePartyRoles } from "@/app/constants/party-roles";
import { toPlural, toSentenceCase } from "@common/methods";
import { getPartyName } from "@common/party-name";

// Groups an investigation's parties by role for use in a dropdown, sorted by name within each role
export const buildPartyOptionsByRole = (
  parties: InvestigationParty[],
  partyRoles: PartyAssociationRole[],
): GroupBase<Option>[] => {
  const grouped = new Map<string, Option[]>();
  for (const party of parties) {
    const role = party.partyAssociationRole ?? "";
    const options = grouped.get(role) ?? [];
    options.push({ value: party.partyIdentifier, label: getPartyName(party) });
    grouped.set(role, options);
  }

  return [...grouped.entries()]
    .sort(([a], [b]) => comparePartyRoles(a, b))
    .map(([role, options]) => {
      const roleText =
        partyRoles.find((r) => r.partyAssociationRole === role && r.caseActivityTypeCode === "INVSTGTN")
          ?.shortDescription ?? role;
      return {
        label: roleText ? toPlural(toSentenceCase(roleText)) : "No role",
        options: options.toSorted((a, b) =>
          (a.label ?? "").localeCompare(b.label ?? "", undefined, { sensitivity: "base" }),
        ),
      };
    });
};
