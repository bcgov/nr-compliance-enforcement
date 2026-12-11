import { FC, useState, useCallback, useMemo } from "react";
import { CloseButton, Collapse, Offcanvas } from "react-bootstrap";
import { Exhibit, Task } from "@/generated/graphql";
import { useGraphQLQuery } from "@/app/graphql/hooks";
import { ExhibitsFilter } from "./exhibits-filter";
import { ExhibitsFilterBar } from "./exhibits-filter-bar";
import { ExhibitsList } from "./exhibits-list";
import { useExhibitsSearch } from "./hooks/use-exhibits-search";
import { SEARCH_EXHIBITS_BY_INVESTIGATION } from "./exhibit-queries";
import { buildExhibitsLedgerCsv, fetchAllExhibits } from "@/app/common/investigation-export-utils";
import { useAppSelector } from "@/app/hooks/hooks";
import { selectOfficers } from "@/app/store/reducers/officer";
import { DismissToast, TOAST_POSITION, ToggleError, ToggleInformation } from "@/app/common/toast";

type Props = {
  investigationGuid: string;
  investigationName?: string | null;
  tasks?: Task[];
};

export const InvestigationExhibits: FC<Props> = ({ investigationGuid, investigationName, tasks = [] }) => {
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showDesktopFilters, setShowDesktopFilters] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const { searchValues } = useExhibitsSearch();
  const officers = useAppSelector(selectOfficers);

  const queryVariables = useMemo(
    () => ({
      page: searchValues.page,
      pageSize: searchValues.pageSize,
      filters: {
        investigationGuid,
        search: searchValues.search || undefined,
        taskFilter: searchValues.taskFilter || undefined,
        propertyTypeFilter: searchValues.propertyTypeFilter || undefined,
        officerFilter: searchValues.officerFilter || undefined,
        intakeStartDate: searchValues.intakeStartDate || undefined,
        intakeEndDate: searchValues.intakeEndDate || undefined,
        sortBy: searchValues.sortBy,
        sortOrder: searchValues.sortOrder,
      },
    }),
    [investigationGuid, searchValues],
  );

  const { data, isLoading } = useGraphQLQuery<{
    searchExhibitsByInvestigation: { items: Exhibit[]; pageInfo: { totalCount: number } };
  }>(SEARCH_EXHIBITS_BY_INVESTIGATION, {
    queryKey: [
      "searchExhibitsByInvestigation",
      investigationGuid,
      searchValues.search,
      searchValues.taskFilter,
      searchValues.propertyTypeFilter,
      searchValues.officerFilter,
      searchValues.intakeStartDate,
      searchValues.intakeEndDate,
      searchValues.sortBy,
      searchValues.sortOrder,
      searchValues.page,
      searchValues.pageSize,
    ],
    variables: queryVariables,
    enabled: !!investigationGuid,
  });

  const exhibits = data?.searchExhibitsByInvestigation?.items ?? [];
  const totalCount = data?.searchExhibitsByInvestigation?.pageInfo?.totalCount ?? 0;

  const toggleShowMobileFilters = useCallback(() => setShowMobileFilters((prev) => !prev), []);
  const toggleShowDesktopFilters = useCallback(() => setShowDesktopFilters((prev) => !prev), []);

  const handleExport = useCallback(async () => {
    if (!investigationGuid || isExporting) return;

    const toastId = ToggleInformation("Export in progress, please wait...", {
      position: TOAST_POSITION,
      autoClose: false,
      closeOnClick: false,
      closeButton: false,
      draggable: false,
    });

    setIsExporting(true);
    try {
      const all = await fetchAllExhibits({
        investigationGuid,
        search: searchValues.search || undefined,
        taskFilter: searchValues.taskFilter || undefined,
        propertyTypeFilter: searchValues.propertyTypeFilter || undefined,
        officerFilter: searchValues.officerFilter || undefined,
        intakeStartDate: searchValues.intakeStartDate || undefined,
        intakeEndDate: searchValues.intakeEndDate || undefined,
        sortBy: searchValues.sortBy,
        sortOrder: searchValues.sortOrder,
      });

      const csv = buildExhibitsLedgerCsv(all, tasks, officers);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const csvUrl = URL.createObjectURL(blob);
      const today = new Date().toISOString().split("T")[0];
      const filename = `Investigation ${investigationName || investigationGuid} Exhibits ${today}.csv`;

      const link = document.createElement("a");
      link.href = csvUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(csvUrl);
    } catch (e) {
      console.error("Exhibit export error:", e);
      ToggleError("Export failed. Please try again.");
    } finally {
      DismissToast(toastId);
      setIsExporting(false);
    }
  }, [
    investigationGuid,
    investigationName,
    isExporting,
    searchValues.search,
    searchValues.sortBy,
    searchValues.sortOrder,
    searchValues.taskFilter,
    searchValues.propertyTypeFilter,
    searchValues.officerFilter,
    searchValues.intakeStartDate,
    searchValues.intakeEndDate,
    tasks,
    officers,
  ]);

  const renderDesktopFilterSection = () => (
    <Collapse
      in={showDesktopFilters}
      dimension="width"
    >
      <div className="comp-data-filters">
        <div className="comp-data-filters-inner">
          <div className="comp-data-filters-header">
            Filter by{" "}
            <CloseButton
              onClick={() => setShowDesktopFilters(false)}
              aria-expanded={showDesktopFilters}
              aria-label="Close filters"
            />
          </div>
          <div className="comp-data-filters-body">
            <ExhibitsFilter
              investigationGuid={investigationGuid}
              tasks={tasks}
            />
          </div>
        </div>
      </div>
    </Collapse>
  );

  const renderMobileFilters = () => (
    <Offcanvas
      show={showMobileFilters}
      onHide={() => setShowMobileFilters(false)}
      placement="end"
    >
      <Offcanvas.Header closeButton>
        <Offcanvas.Title>Filters</Offcanvas.Title>
      </Offcanvas.Header>
      <Offcanvas.Body>
        <ExhibitsFilter
          investigationGuid={investigationGuid}
          tasks={tasks}
        />
      </Offcanvas.Body>
    </Offcanvas>
  );

  return (
    <div className="comp-details-section--list-view">
      <h2>Exhibits</h2>
      <ExhibitsFilterBar
        tasks={tasks}
        toggleShowMobileFilters={toggleShowMobileFilters}
        toggleShowDesktopFilters={toggleShowDesktopFilters}
        onExport={handleExport}
        isExportDisabled={isLoading || totalCount === 0}
        isExportInProgress={isExporting}
      />

      <div className="comp-data-container">
        {renderDesktopFilterSection()}
        <div className="comp-data-list-map">
          <ExhibitsList
            exhibits={exhibits}
            tasks={tasks}
            totalItems={totalCount}
            isLoading={isLoading}
            investigationGuid={investigationGuid}
          />
        </div>
      </div>

      {renderMobileFilters()}
    </div>
  );
};
