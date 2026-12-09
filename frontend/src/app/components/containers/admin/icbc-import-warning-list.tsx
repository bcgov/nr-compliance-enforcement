import { FC } from "react";
import { Link } from "react-router-dom";
import { SORT_TYPES } from "@constants/sort-direction";
import { CompColumn } from "@apptypes/app/comp-tables";
import { CompTable } from "@components/common/comp-table";
import { IcbcImportWarning } from "@/generated/graphql";

type Props = {
  warnings: IcbcImportWarning[];
};

export const IcbcImportWarningList: FC<Props> = ({ warnings }) => {
  const columns: CompColumn<IcbcImportWarning>[] = [
    {
      label: "Line",
      headerClassName: "comp-cell-width-90",
      cellClassName: "comp-cell-width-90",
      isSortable: true,
      getValue: (warning) => warning.lineNumber ?? 0,
      renderCell: (warning) => warning.lineNumber ?? "—",
    },
    {
      label: "Ticket number",
      headerClassName: "comp-cell-width-130",
      cellClassName: "comp-cell-width-130",
      renderCell: (warning) => warning.ticketNumber ?? "—",
    },
    {
      label: "Number of contravention",
      headerClassName: "comp-cell-width-130",
      cellClassName: "comp-cell-width-130",
      renderCell: (warning) => warning.contraventionNumber ?? "—",
    },
    {
      label: "Investigation",
      renderCell: (warning) =>
        warning.investigationGuid ? (
          <Link
            to={`/investigation/${warning.investigationGuid}`}
            target="_blank"
            rel="noopener noreferrer"
            className="comp-cell-link"
          >
            {warning.investigationName}
          </Link>
        ) : (
          "—"
        ),
    },
    {
      label: "Warning",
      renderCell: (warning) => warning.message,
    },
    {
      label: "Detail",
      renderCell: (warning) => warning.detail ?? "—",
    },
  ];

  return (
    <section className="comp-details-section mt-4">
      <h5>Needs review</h5>
      <div className="border">
        <CompTable
          data={warnings}
          tableIdentifier="icbc-import-warning-list"
          isFixedHeight={false}
          columns={columns}
          getRowKey={(warning) => `${warning.lineNumber ?? ""}-${warning.message}`}
          defaultSort="Line"
          defaultSortDirection={SORT_TYPES.ASC}
          alwaysShowFooter={false}
          itemLabel="rows"
          emptyMessage="No rows need review"
        />
      </div>
    </section>
  );
};
