import { getDecisionLabel } from "./enforcement-action-constants";
import { FC } from "react";
import { Button, Dropdown } from "react-bootstrap";
import { CompTable } from "@components/common/comp-table";
import { CompColumn } from "@/app/types/app/comp-tables";
import { Contravention, EnforcementAction } from "@/generated/graphql";
import { parseUTCDateToLocal, formatDateObjectAsString } from "@/app/common/date-utils";
import { useLegislation } from "@/app/graphql/hooks/useLegislationSearchQuery";
import { useAppSelector } from "@/app/hooks/hooks";
import { selectCodeTable } from "@store/reducers/code-table";
import { CODE_TABLE_TYPES } from "@/app/constants/code-table-types";
import { CONTRAVENTION_MAX_LINES, LegislationDisplay } from "@/app/common/legislation-display";
import { ExpandableContent } from "@/app/common/expandable-content";

interface ContraventionTableProps {
  contraventions: Contravention[];
  investigationGuid: string;
  partyGuid: string | null;
  isReadOnly: boolean;
  enforcementActionsWithAttachments?: Set<string>;
  onEdit: (contraventionId: string, partyGuid: string | null) => void;
  onAddEnforcementAction: (contraventionId: string, partyId: string | null) => void;
  onEditEnforcementAction: (
    enforcementActionId: string,
    contraventionId: string,
    partyGuid: string | null,
    isReadOnly: boolean,
  ) => void;
}

// Thin wrapper so each row can call the legislation hook independently
const LegislationCell: FC<{ legislationIdentifierRef: string }> = ({ legislationIdentifierRef }) => {
  // Ancestors are needed to build the citation heading and subsection lines
  const legislation = useLegislation(legislationIdentifierRef, true);

  return (
    <ExpandableContent maxLines={CONTRAVENTION_MAX_LINES}>
      <LegislationDisplay legislation={legislation?.data?.legislation} />
    </ExpandableContent>
  );
};

export const ContraventionTable: FC<ContraventionTableProps> = ({
  contraventions,
  investigationGuid,
  partyGuid,
  isReadOnly,
  enforcementActionsWithAttachments,
  onEdit,
  onAddEnforcementAction,
  onEditEnforcementAction,
}) => {
  const areaCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.AREA_CODES));
  const enforcementActionCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.ENFORCEMENT_ACTION_TYPE));
  const ticketOutcomeCodes = useAppSelector(selectCodeTable(CODE_TABLE_TYPES.TICKET_OUTCOME_TYPE));

  const columns: CompColumn<Contravention>[] = [
    {
      label: "Contravention",
      headerClassName: "comp-cell-width-percent-50",
      cellClassName: "comp-cell-width-percent-50",
      isSortable: true,
      getValue: (c) => c.legislationIdentifierRef ?? "",
      renderCell: (c) => <LegislationCell legislationIdentifierRef={c.legislationIdentifierRef} />,
    },
    {
      label: "Date",
      sortKey: "date",
      headerClassName: "comp-cell-width-80 comp-cell-min-width-80",
      cellClassName: "comp-cell-width-80 comp-cell-min-width-80",
      isSortable: true,
      getValue: (c) => c.date ?? "",
      renderCell: (c) => formatDateObjectAsString(parseUTCDateToLocal(c.date), { format: "date" }),
    },
    {
      label: "Community",
      headerClassName: "comp-cell-width-160 comp-cell-min-width-160",
      cellClassName: "comp-cell-width-160 comp-cell-min-width-160",
      isSortable: true,
      getValue: (c) => c.community ?? "",
      renderCell: (c) => {
        const community = areaCodes.find((item) => item.area === c.community);
        return community?.areaName ?? "-";
      },
    },
    {
      label: "Decisions",
      headerClassName: "comp-cell-width-160 comp-cell-min-width-160",
      cellClassName: "comp-cell-width-160 comp-cell-min-width-160 align-middle",
      isSortable: false,
      getValue: () => "",
      renderCell: (c) => {
        // A known party matches by guid; an unknown party is the investigationParty entry with
        // no partyIdentifier at all (a contravention_party_xref with no linked party).
        const party = partyGuid
          ? c.investigationParty?.find((p) => p?.partyIdentifier === partyGuid)
          : c.investigationParty?.find((p) => !p?.partyIdentifier);
        const enforcementActions = (party?.enforcementActions ?? []) as EnforcementAction[];

        if (enforcementActions.length === 0) {
          return (
            <div className="d-flex justify-content-center">
              <Button
                id={`add-enforcement-action-${c.contraventionIdentifier}`}
                variant="outline-primary"
                size="sm"
                onClick={() => onAddEnforcementAction(c.contraventionIdentifier, partyGuid)}
                disabled={isReadOnly}
              >
                <i className="bi bi-plus-circle" /> Add decision
              </Button>
            </div>
          );
        }

        return (
          <div className="d-flex flex-column gap-1 align-items-start">
            {enforcementActions.filter(Boolean).map((ea) => {
              const actionLabel = getDecisionLabel(
                enforcementActionCodes.find(
                  (c) => c.enforcementActionCode === ea.enforcementActionCode?.enforcementActionCode,
                ),
              );

              const outcomeLabel = ticketOutcomeCodes.find(
                (c) => c.ticketOutcomeCode === ea.ticket?.ticketOutcomeCode,
              )?.shortDescription;

              const label = ea.ticket ? `${actionLabel} (${outcomeLabel})` : actionLabel;

              const hasAttachments = enforcementActionsWithAttachments?.has(ea.enforcementActionIdentifier);

              return (
                <div
                  key={ea.enforcementActionIdentifier}
                  className="d-flex align-items-center gap-1"
                >
                  <i
                    className={`bi bi-paperclip${hasAttachments ? "" : " invisible"}`}
                    aria-label={hasAttachments ? "Has attachments" : undefined}
                    aria-hidden={hasAttachments ? undefined : true}
                    title={hasAttachments ? "Has attachments" : undefined}
                  />
                  <button
                    type="button"
                    className="btn btn-link p-0 text-start"
                    onClick={() =>
                      onEditEnforcementAction(
                        ea.enforcementActionIdentifier,
                        c.contraventionIdentifier,
                        partyGuid,
                        isReadOnly,
                      )
                    }
                  >
                    {label}
                  </button>
                </div>
              );
            })}
          </div>
        );
      },
    },
    {
      label: "Actions",
      headerClassName: "sticky-col sticky-col--right comp-cell-width-25 comp-cell-min-width-25 case-table-actions-cell",
      cellClassName:
        "comp-cell-width-25 comp-cell-min-width-25 sticky-col sticky-col--right case-table-actions-cell align-middle",
      isSortable: false,
      getValue: () => "",
      renderCell: (c) => (
        <div className="d-flex justify-content-center">
          <Dropdown
            id={`contravention-action-button-${c.contraventionIdentifier}`}
            drop="start"
            className="comp-action-dropdown"
          >
            <Dropdown.Toggle
              id={`contravention-action-toggle-${c.contraventionIdentifier}`}
              size="sm"
              variant="outline-primary"
              bsPrefix="btn btn-outline-primary btn-sm comp-kebab-toggle"
              className="comp-cell-width-30 comp-cell-height-34 d-flex align-items-center justify-content-center"
            >
              <i className="bi bi-three-dots-vertical ms-1 me-1" />
            </Dropdown.Toggle>
            <Dropdown.Menu
              renderOnMount
              popperConfig={{
                modifiers: [
                  {
                    name: "offset",
                    options: {
                      offset: [0, 8],
                      placement: "start",
                    },
                  },
                ],
              }}
            >
              <Dropdown.Item
                id={`add-enforcement-contravention-${c.contraventionIdentifier}`}
                onClick={() => onAddEnforcementAction(c.contraventionIdentifier, partyGuid)}
                disabled={isReadOnly}
              >
                <i className="bi bi-plus-circle" /> Add decision
              </Dropdown.Item>
              <Dropdown.Item
                id={`edit-contravention-${c.contraventionIdentifier}`}
                onClick={() => onEdit(c.contraventionIdentifier, partyGuid)}
                disabled={isReadOnly}
              >
                <i className="bi bi-pencil" /> Edit contravention
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      ),
    },
  ];

  return (
    <CompTable
      data={contraventions}
      defaultSort="date"
      tableIdentifier={`contravention-table-${investigationGuid}`}
      isFixedHeight={false}
      pageSize={5}
      columns={columns}
      getRowKey={(c) => c.contraventionIdentifier ?? ""}
      emptyMessage="No contraventions added"
      alwaysShowFooter={false}
    />
  );
};
