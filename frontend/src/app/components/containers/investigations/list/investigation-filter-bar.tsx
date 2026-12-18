import { FC, MouseEventHandler, useCallback, useMemo } from "react";
import { Button } from "react-bootstrap";
import { FilterButton } from "@components/common/filter-button";
import MapListToggle from "@components/common/map-list-toggle";
import SearchInput from "@components/common/search-input";
import { useAppSelector } from "@hooks/hooks";
import {
  selectCascadedRegion,
  selectCascadedZone,
  selectCascadedCommunity,
  selectComplaintStatusCodeDropdown,
} from "@store/reducers/code-table";
import { selectOfficersByAgency } from "@store/reducers/officer";
import { AppUser } from "@apptypes/app/app_user/app_user";
import { getUserAgency } from "@service/user-service";
import { useInvestigationSearch } from "../hooks/use-investigation-search";
import { useInvestigationFilterOptions } from "../hooks/use-investigation-filter-options";
import { FeatureFlag } from "@/app/components/common/feature-flag";
import { FEATURE_TYPES } from "@/app/constants/feature-flag-types";

type Props = {
  toggleShowMobileFilters: MouseEventHandler;
  toggleShowDesktopFilters: MouseEventHandler;
};

export const InvestigationFilterBar: FC<Props> = ({ toggleShowMobileFilters, toggleShowDesktopFilters }) => {
  const { searchValues, setValues, clearValues, resetFilters, isDefaultFilters } = useInvestigationSearch();
  const statusOptions = useAppSelector(selectComplaintStatusCodeDropdown);
  const regionOptions = useAppSelector(selectCascadedRegion(searchValues.region ?? undefined));
  const zoneOptions = useAppSelector(selectCascadedZone(undefined, searchValues.zone ?? undefined));
  const communityOptions = useAppSelector(
    selectCascadedCommunity(undefined, undefined, searchValues.community ?? undefined),
  );
  const userAgency = getUserAgency();
  const agencyOfficers = useAppSelector((state) => selectOfficersByAgency(state, userAgency));
  const officerLabelByGuid = useMemo(() => {
    const map = new Map<string, string>();
    for (const o of agencyOfficers ?? []) {
      map.set((o as AppUser).app_user_guid, `${(o as AppUser).last_name}, ${(o as AppUser).first_name}`);
    }
    return map;
  }, [agencyOfficers]);
  const { sourceOptions, decisionOptions, decisionReasonOptions, actOptions, regulationOptions } =
    useInvestigationFilterOptions(searchValues.act);

  const removeFilter = useCallback(
    (filterName: string) => {
      if (filterName === "dateRange") {
        clearValues(["startDate", "endDate"]);
      } else if (filterName === "act") {
        clearValues(["act", "regulation"]);
      } else if (filterName === "decision") {
        clearValues(["decision", "decisionReason"]);
      } else {
        clearValues(filterName as keyof typeof searchValues);
      }
    },
    [clearValues],
  );

  const handleViewTypeToggle = (view: "map" | "list") => {
    setValues({ viewType: view });
  };

  const handleSearchChange = (query: string) => {
    setValues({ search: query });
  };

  // Search is handled through the form hook
  const handleSearch = () => {};

  const hasFilter = (filterName: string): boolean => {
    return searchValues[filterName as keyof typeof searchValues] != null;
  };

  const hasDateRange = (): boolean => {
    return searchValues.startDate != null || searchValues.endDate != null;
  };

  const decisionReasonLabel = decisionReasonOptions.find(
    (option) => option.value === searchValues.decisionReason,
  )?.label;
  const selectedDecisionLabel = decisionOptions.find((option) => option.value === searchValues.decision)?.label;
  const decisionLabel =
    selectedDecisionLabel && decisionReasonLabel
      ? `${selectedDecisionLabel} - ${decisionReasonLabel}`
      : selectedDecisionLabel;

  const getDateRangeLabel = (): string => {
    const { startDate, endDate } = searchValues;

    if (startDate && endDate) {
      return `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`;
    }
    if (startDate) {
      return `From ${startDate.toLocaleDateString()}`;
    }
    if (endDate) {
      return `Until ${endDate.toLocaleDateString()}`;
    }
    return "Date Range";
  };

  const renderFilterButton = (variant: "desktop" | "mobile", onClick: MouseEventHandler, id?: string) => (
    <Button
      variant="outline-primary"
      size="sm"
      className={`icon-start filter-btn filter-btn-${variant}`}
      id={id}
      onClick={onClick}
    >
      <i className="bi bi-filter"></i>
      <span>Filters</span>
    </Button>
  );

  return (
    <div className="comp-filter-bar">
      <div className="search-bar">
        <SearchInput
          viewType={searchValues.viewType}
          searchQuery={searchValues.search}
          applySearchQuery={handleSearchChange}
          handleSearch={handleSearch}
          tooltipContext="investigation"
        />
        <MapListToggle
          onToggle={handleViewTypeToggle}
          activeView={searchValues.viewType}
          className="map-list-toggle"
        />
      </div>

      <div className="filter-pills-container">
        {renderFilterButton("desktop", toggleShowDesktopFilters, "investigation-filter-btn")}
        {renderFilterButton("mobile", toggleShowMobileFilters, "investigation-filter-btn-mobile")}

        {hasFilter("investigationStatus") && (
          <FilterButton
            id="investigation-status-filter-pill"
            label={statusOptions.find((option) => option.value === searchValues.investigationStatus)?.label || "Status"}
            name="investigationStatus"
            clear={removeFilter}
          />
        )}

        <FeatureFlag feature={FEATURE_TYPES.REGION_FILTER}>
          {hasFilter("region") && (
            <FilterButton
              id="investigation-region-filter-pill"
              label={regionOptions.find((option) => option.value === searchValues.region)?.label || "Region"}
              name="region"
              clear={removeFilter}
            />
          )}
        </FeatureFlag>

        <FeatureFlag feature={FEATURE_TYPES.ZONE_FILTER}>
          {hasFilter("zone") && (
            <FilterButton
              id="investigation-zone-filter-pill"
              label={zoneOptions.find((option) => option.value === searchValues.zone)?.label || "Zone"}
              name="zone"
              clear={removeFilter}
            />
          )}
        </FeatureFlag>

        {hasFilter("community") && (
          <FilterButton
            id="investigation-community-filter-pill"
            label={communityOptions.find((option) => option.value === searchValues.community)?.label || "Community"}
            name="community"
            clear={removeFilter}
          />
        )}

        {hasFilter("primaryInvestigator") && (
          <FilterButton
            id="investigation-primary-investigator-filter-pill"
            label={`Primary investigator${
              officerLabelByGuid.has(searchValues.primaryInvestigator ?? "")
                ? `: ${officerLabelByGuid.get(searchValues.primaryInvestigator ?? "")}`
                : ""
            }`}
            name="primaryInvestigator"
            clear={removeFilter}
          />
        )}

        {hasFilter("fileCoordinator") && (
          <FilterButton
            id="investigation-file-coordinator-filter-pill"
            label={`File coordinator${
              officerLabelByGuid.has(searchValues.fileCoordinator ?? "")
                ? `: ${officerLabelByGuid.get(searchValues.fileCoordinator ?? "")}`
                : ""
            }`}
            name="fileCoordinator"
            clear={removeFilter}
          />
        )}

        {hasFilter("adminSupport") && (
          <FilterButton
            id="investigation-admin-support-filter-pill"
            label={`Admin support${
              officerLabelByGuid.has(searchValues.adminSupport ?? "")
                ? `: ${officerLabelByGuid.get(searchValues.adminSupport ?? "")}`
                : ""
            }`}
            name="adminSupport"
            clear={removeFilter}
          />
        )}

        {hasFilter("supervisor") && (
          <FilterButton
            id="investigation-supervisor-filter-pill"
            label={`Supervisor${
              officerLabelByGuid.has(searchValues.supervisor ?? "")
                ? `: ${officerLabelByGuid.get(searchValues.supervisor ?? "")}`
                : ""
            }`}
            name="supervisor"
            clear={removeFilter}
          />
        )}

        {hasDateRange() && (
          <FilterButton
            id="investigation-date-range-filter-pill"
            label={getDateRangeLabel()}
            name="dateRange"
            clear={removeFilter}
          />
        )}

        {hasFilter("investigationSource") && (
          <FilterButton
            id="investigation-source-filter-pill"
            label={sourceOptions.find((option) => option.value === searchValues.investigationSource)?.label || "Source"}
            name="investigationSource"
            clear={removeFilter}
          />
        )}

        {hasFilter("act") && (
          <FilterButton
            id="investigation-act-filter-pill"
            label={actOptions.find((option) => option.value === searchValues.act)?.label || "Act"}
            name="act"
            clear={removeFilter}
          />
        )}

        {hasFilter("regulation") && (
          <FilterButton
            id="investigation-regulation-filter-pill"
            label={regulationOptions.find((option) => option.value === searchValues.regulation)?.label || "Regulation"}
            name="regulation"
            clear={removeFilter}
          />
        )}

        {hasFilter("decision") && (
          <FilterButton
            id="investigation-decision-filter-pill"
            label={decisionLabel ? `Decision: ${decisionLabel}` : "Decision"}
            name="decision"
            clear={removeFilter}
          />
        )}

        {!isDefaultFilters && (
          <Button
            variant="link"
            size="sm"
            className="link-primary"
            id="investigation-reset-filters-btn"
            onClick={resetFilters}
          >
            Reset
          </Button>
        )}
      </div>
    </div>
  );
};
