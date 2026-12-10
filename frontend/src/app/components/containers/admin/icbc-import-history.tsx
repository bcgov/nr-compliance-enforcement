import { FC } from "react";
import { Button } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { gql } from "graphql-request";
import { CompTable } from "@components/common/comp-table";
import { CompColumn } from "@apptypes/app/comp-tables";
import { SORT_TYPES } from "@constants/sort-direction";
import { useGraphQLQuery } from "@/app/graphql/hooks";
import { formatDateObjectAsString, parseUTCDateToLocal, parseUTCTimestampToLocal } from "@/app/common/date-utils";
import { IcbcImportWarningList } from "@/app/components/containers/admin/icbc-import-warning-list";
import { IcbcImport } from "@/generated/graphql";

const GET_ICBC_IMPORTS = gql`
  query IcbcImports {
    icbcImports {
      icbcImportGuid
      fileName
      reportDate
      rowCount
      updateCount
      unchangedCount
      notFoundCount
      otherAgencyCount
      warnings {
        lineNumber
        ticketNumber
        contraventionNumber
        message
        detail
        investigationGuid
        investigationName
      }
      createUserId
      createUtcTimestamp
    }
  }
`;

export const IcbcImportHistory: FC = () => {
  const navigate = useNavigate();
  const { data, isLoading } = useGraphQLQuery<{ icbcImports: IcbcImport[] }>(GET_ICBC_IMPORTS, {
    queryKey: ["icbcImports"],
  });

  const columns: CompColumn<IcbcImport>[] = [
    {
      label: "Imported",
      headerClassName: "comp-cell-width-160",
      cellClassName: "comp-cell-width-160",
      isSortable: true,
      getValue: (icbcImport) => icbcImport.createUtcTimestamp ?? "",
      renderCell: (icbcImport) =>
        formatDateObjectAsString(parseUTCTimestampToLocal(icbcImport.createUtcTimestamp), {
          format: "dateTime",
          whenAbsent: "—",
        }),
    },
    {
      label: "Imported by",
      renderCell: (icbcImport) => icbcImport.createUserId,
    },
    {
      label: "File name",
      renderCell: (icbcImport) => icbcImport.fileName,
    },
    {
      label: "Report date",
      isSortable: true,
      getValue: (icbcImport) => icbcImport.reportDate,
      renderCell: (icbcImport) =>
        formatDateObjectAsString(parseUTCDateToLocal(icbcImport.reportDate, null), {
          format: "date",
          whenAbsent: "—",
        }),
    },
    {
      label: "Rows",
      renderCell: (icbcImport) => icbcImport.rowCount,
    },
    {
      label: "Updated",
      renderCell: (icbcImport) => icbcImport.updateCount,
    },
    {
      label: "Already up to date",
      renderCell: (icbcImport) => icbcImport.unchangedCount,
    },
    {
      label: "Not found",
      renderCell: (icbcImport) => icbcImport.notFoundCount,
    },
    {
      label: "Not MoE",
      renderCell: (icbcImport) => icbcImport.otherAgencyCount,
    },
    {
      label: "Needs review",
      renderCell: (icbcImport) => icbcImport.warnings.length,
    },
  ];

  return (
    <div className="comp-page-container">
      <div className="comp-page-header">
        <div className="comp-page-title-container">
          <h1>ICBC import history</h1>
          <Button
            variant="outline-primary"
            onClick={() => navigate("/admin/icbc")}
          >
            <i className="bi bi-arrow-left"></i>
            <span>Back</span>
          </Button>
        </div>
        <p>Files imported from the ICBC ticket report. Select an import to see what needs review.</p>

        <div className="border">
          <CompTable
            data={data?.icbcImports ?? []}
            tableIdentifier="icbc-import-history"
            isFixedHeight={false}
            columns={columns}
            getRowKey={(icbcImport) => icbcImport.icbcImportGuid ?? ""}
            fullWidthExpandedRow={true}
            renderExpandedContent={(icbcImport) => <IcbcImportWarningList warnings={icbcImport.warnings} />}
            isLoading={isLoading}
            defaultSort="Imported"
            defaultSortDirection={SORT_TYPES.DESC}
            alwaysShowFooter={false}
            itemLabel="imports"
            emptyMessage="No ICBC files have been imported"
          />
        </div>
      </div>
    </div>
  );
};
