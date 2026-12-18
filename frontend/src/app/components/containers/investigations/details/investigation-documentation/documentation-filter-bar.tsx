import { FC, useCallback, MouseEventHandler } from "react";
import { Button } from "react-bootstrap";
import { FilterButton } from "@components/common/filter-button";
import { useDocumentationSearch } from "./hooks/use-documentation-search";
import { Task } from "@/generated/graphql";
import SearchInput from "@/app/components/common/search-input";

type Props = {
  tasks?: Task[];
  toggleShowMobileFilters: MouseEventHandler;
  toggleShowDesktopFilters: MouseEventHandler;
};

export const DocumentationFilterBar: FC<Props> = ({
  tasks = [],
  toggleShowMobileFilters,
  toggleShowDesktopFilters,
}) => {
  const { searchValues, setValues, clearValues, resetFilters, isDefaultFilters } = useDocumentationSearch();

  const handleSearchChange = (query: string) => {
    if (query) {
      setValues({ search: query });
    } else {
      clearValues("search");
    }
  };

  // Search is handled through the form hook
  const handleSearch = () => {};

  const removeFilter = useCallback(
    (filterName: string) => {
      clearValues(filterName as keyof typeof searchValues);
    },
    [clearValues],
  );

  const hasFilter = (filterName: string): boolean => {
    return searchValues[filterName as keyof typeof searchValues] != null;
  };

  const getTaskFilterLabel = (): string => {
    const task = tasks.find((t) => t.taskIdentifier === searchValues.taskFilter);
    return task ? `Task ${task.taskNumber}` : "Task";
  };

  const getFileTypeLabel = (): string => {
    return searchValues.fileTypeFilter ? `${searchValues.fileTypeFilter}` : "File type";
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
          viewType="list"
          searchQuery={searchValues.search}
          applySearchQuery={handleSearchChange}
          handleSearch={handleSearch}
          tooltipContext="attachments"
        />
      </div>

      <div className="filter-pills-container">
        {renderFilterButton("desktop", toggleShowDesktopFilters, "documentation-filter-btn")}
        {renderFilterButton("mobile", toggleShowMobileFilters)}

        {hasFilter("taskFilter") && (
          <FilterButton
            id="task-filter-pill"
            label={getTaskFilterLabel()}
            name="taskFilter"
            clear={removeFilter}
          />
        )}
        {hasFilter("fileTypeFilter") && (
          <FilterButton
            id="filetype-filter-pill"
            label={getFileTypeLabel()}
            name="fileTypeFilter"
            clear={removeFilter}
          />
        )}

        {!isDefaultFilters && (
          <Button
            variant="link"
            size="sm"
            className="link-primary"
            id="documentation-reset-filters-btn"
            onClick={resetFilters}
          >
            Reset
          </Button>
        )}
      </div>
    </div>
  );
};
