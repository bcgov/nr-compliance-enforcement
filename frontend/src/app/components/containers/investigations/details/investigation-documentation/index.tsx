import { FC, useState, useCallback } from "react";
import { CloseButton, Collapse, Offcanvas } from "react-bootstrap";
import { InvestigationParty, Task } from "@/generated/graphql";
import { buildAttachmentsExport } from "@common/investigation-export-utils";
import { useAppDispatch } from "@/app/hooks/hooks";
import { DocumentationFilter } from "./documentation-filter";
import { DocumentationFilterBar } from "./documentation-filter-bar";
import { DocumentationList } from "./documentation-list";
import { useDocumentationSearch } from "./hooks/use-documentation-search";
import { bulkDownload } from "@/app/store/reducers/bulk-download";
import { DismissToast, TOAST_POSITION, ToggleError, ToggleInformation } from "@/app/common/toast";
import { createDownloadProgressHandler } from "@/app/common/attachment-download-helper";
import AttachmentEnum from "@constants/attachment-enum";
import { useInvestigationAttachments } from "@/app/components/containers/investigations/details/investigation-documentation/hooks/use-investigation-attachments";
import { useComsAccess } from "@/app/hooks/use-coms-access";
import { ComsAccessWarning } from "@/app/components/common/coms-access-warning";

type Props = {
  investigationGuid: string;
  investigationName?: string | null;
  tasks?: Task[];
  parties?: InvestigationParty[];
};

export const InvestigationDocumentation: FC<Props> = ({
  investigationGuid,
  investigationName,
  tasks = [],
  parties = [],
}) => {
  const dispatch = useAppDispatch();
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showDesktopFilters, setShowDesktopFilters] = useState(false);

  const { searchValues } = useDocumentationSearch();

  const comsAccess = useComsAccess(AttachmentEnum.TASK_ATTACHMENT);

  // Fetch and process attachments (with client-side filtering, sorting, pagination)
  const { pagedAttachments, filteredAttachments, totalCount, isLoading, error } = useInvestigationAttachments({
    investigationIdentifier: investigationGuid,
    tasks,
    parties,
    search: searchValues.search,
    taskFilter: searchValues.taskFilter,
    fileTypeFilter: searchValues.fileTypeFilter,
    sortBy: searchValues.sortBy,
    sortOrder: searchValues.sortOrder,
    page: searchValues.page,
    pageSize: searchValues.pageSize,
    enabled: !!investigationGuid && comsAccess.isSuccess,
  });

  const toggleShowMobileFilters = useCallback(() => setShowMobileFilters((prev) => !prev), []);
  const toggleShowDesktopFilters = useCallback(() => setShowDesktopFilters((prev) => !prev), []);

  const handleExportAttachmentsAndCsv = useCallback(async () => {
    let toastDownloadInfo: any;
    try {
      toastDownloadInfo = ToggleInformation("Download in progress, do not close the NatSuite application.", {
        position: TOAST_POSITION,
        autoClose: false,
        closeOnClick: false,
        closeButton: false,
        draggable: false,
      });

      const { attachments: attachmentsWithFolder, ledgerFile: csvFile } = buildAttachmentsExport(
        filteredAttachments,
        tasks,
        investigationName,
        investigationGuid,
      );

      const onProgress = createDownloadProgressHandler(toastDownloadInfo);

      await dispatch(
        bulkDownload(
          investigationGuid,
          attachmentsWithFolder,
          `Investigation_${investigationName}_Attachments.zip`,
          [csvFile],
          onProgress,
          AttachmentEnum.TASK_ATTACHMENT,
        ),
      );
    } catch (error) {
      console.error("Bulk download error:", error);
      ToggleError("Download failed. Please try again.");
    } finally {
      DismissToast(toastDownloadInfo);
    }
  }, [filteredAttachments, tasks, investigationName, investigationGuid]);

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
            <DocumentationFilter tasks={tasks} />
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
        <DocumentationFilter tasks={tasks} />
      </Offcanvas.Body>
    </Offcanvas>
  );

  return (
    <div className="comp-details-section--list-view">
      <h2>Attachments</h2>
      {comsAccess.isError && <ComsAccessWarning />}
      <DocumentationFilterBar
        investigationId={investigationGuid}
        tasks={tasks}
        toggleShowMobileFilters={toggleShowMobileFilters}
        toggleShowDesktopFilters={toggleShowDesktopFilters}
        onExport={handleExportAttachmentsAndCsv}
        isExportDisabled={isLoading || filteredAttachments.length === 0}
      />

      <div className="comp-data-container">
        {renderDesktopFilterSection()}
        <div className="comp-data-list-map">
          <DocumentationList
            attachments={pagedAttachments}
            tasks={tasks}
            totalItems={totalCount}
            isLoading={isLoading}
            error={error}
            investigationGuid={investigationGuid}
          />
        </div>
      </div>

      {renderMobileFilters()}
    </div>
  );
};
