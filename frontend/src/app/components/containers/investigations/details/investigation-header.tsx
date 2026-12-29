import { FC, useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { Alert, Button, Dropdown } from "react-bootstrap";
import { useInvestigationSearch } from "@/app/components/containers/investigations/hooks/use-investigation-search";
import { Investigation, InvestigationParty, Task, UpdateInvestigationInput } from "@/generated/graphql";
import { InvestigationTabs } from "@/app/components/containers/investigations/details/investigation-navigation";
import { applyStatusClass } from "@/app/common/methods";
import { gql } from "graphql-request";
import { useGraphQLQuery } from "@/app/graphql/hooks";
import { useGraphQLMutation } from "@/app/graphql/hooks/useGraphQLMutation";
import { DismissToast, TOAST_POSITION, ToggleError, ToggleInformation, ToggleSuccess } from "@/app/common/toast";
import { ChangeStatusModal, StatusChangeAdvisory } from "@/app/components/common/change-status-modal";
import { InvestigationAssignModal } from "@/app/components/containers/investigations/details/investigation-assign-modal";
import { useForm } from "@tanstack/react-form";
import { useAppDispatch, useAppSelector } from "@/app/hooks/hooks";
import { appUserGuid, isFeatureActive, openModal } from "@/app/store/reducers/app";
import { hasInvestigationAccess } from "@/app/components/containers/investigations/hooks/use-investigation-read-only";
import { FEATURE_TYPES } from "@/app/constants/feature-flag-types";
import { MANAGE_INVESTIGATION_COLLABORATORS } from "@/app/types/modal/modal-types";
import { useModalDirtyWarning } from "@/app/hooks/use-unsaved-changes-warning";
import { selectCurrentDownload } from "@/app/store/reducers/bulk-download";
import { createDownloadProgressHandler } from "@/app/common/attachment-download-helper";
import { ExportInvestigationModal } from "@/app/components/modal/instances/export-investigation-modal";
import { InvestigationExportSection } from "@/app/types/exports/investigation-export-section";
import { useInvestigationExportAvailability } from "@/app/components/containers/investigations/hooks/use-investigation-export-availability";
import { exportEntireInvestigation } from "@/app/store/reducers/investigation-export-thunks";

const UPDATE_INVESTIGATION = gql`
  mutation UpdateInvestigation($investigationGuid: String!, $input: UpdateInvestigationInput!) {
    updateInvestigation(investigationGuid: $investigationGuid, input: $input) {
      investigationGuid
      investigationStatus {
        investigationStatusCode
        shortDescription
        longDescription
      }
    }
  }
`;

const IS_SUBSCRIBED = gql`
  query IsSubscribed($targetEntityTypeCode: String!, $targetId: String!) {
    isSubscribed(targetEntityTypeCode: $targetEntityTypeCode, targetId: $targetId)
  }
`;

const UPDATE_SUBSCRIPTION = gql`
  mutation UpdateSubscription($targetEntityTypeCode: String!, $targetId: String!, $activeIndicator: Boolean!) {
    updateSubscription(
      targetEntityTypeCode: $targetEntityTypeCode
      targetId: $targetId
      activeIndicator: $activeIndicator
    )
  }
`;

interface InvestigationHeaderProps {
  investigation?: Investigation;
  onStatusUpdated?: () => void;
  statusAdvisories?: Record<string, StatusChangeAdvisory>;
  onDirtyChange?: (index: number, isDirty: boolean) => void;
}

export const InvestigationHeader: FC<InvestigationHeaderProps> = ({
  investigation,
  onStatusUpdated,
  statusAdvisories,
  onDirtyChange,
}) => {
  const dispatch = useAppDispatch();
  const showInvestigationCollaboration = useAppSelector(isFeatureActive(FEATURE_TYPES.INVESTIGATION_COLLABORATION));
  const showNotifications = useAppSelector(isFeatureActive(FEATURE_TYPES.NOTIFICATIONS));
  // Subscribing is hidden for now; it may be brought back later.
  const showSubscribe = false;
  const { handleChildDirtyChange, hideCallback } = useModalDirtyWarning(onDirtyChange);
  const userGuid = useAppSelector(appUserGuid);
  const hasAccess = hasInvestigationAccess(investigation, userGuid);
  const isReadOnly = investigation?.investigationStatus?.investigationStatusCode === "CLOSED" || !hasAccess;
  const investigationId = investigation?.name || investigation?.investigationGuid || "Unknown";
  const { searchURL: investigationSearchURL } = useInvestigationSearch();

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);

  const [showExportModal, setShowExportModal] = useState(false);
  // Only checked while the export modal is open
  const exportAvailability = useInvestigationExportAvailability(investigation, showExportModal);
  const currentDownload = useAppSelector(selectCurrentDownload);
  const isDownloadInProgress =
    !!investigation?.investigationGuid && currentDownload?.downloadId === investigation.investigationGuid;

  const updateStatusMutation = useGraphQLMutation(UPDATE_INVESTIGATION, {
    onSuccess: () => {
      ToggleSuccess("Investigation status updated successfully");
      setShowStatusModal(false);
      onStatusUpdated?.();
    },
    onError: () => {
      ToggleError("Failed to update investigation status");
    },
  });

  const updateAssignMutation = useGraphQLMutation(UPDATE_INVESTIGATION, {
    onSuccess: () => {
      ToggleSuccess("Investigation successfully reassigned");
      setShowAssignModal(false);
    },
    onError: () => {
      ToggleError("Failed to reassign investigation");
    },
  });

  const { data: subscriptionData } = useGraphQLQuery<{ isSubscribed: boolean }>(IS_SUBSCRIBED, {
    queryKey: ["isSubscribed", "INVESTIGATION", investigation?.investigationGuid],
    variables: { targetEntityTypeCode: "INVESTIGATION", targetId: investigation?.investigationGuid },
    enabled: !!investigation?.investigationGuid && showNotifications && showSubscribe,
  });
  const isSubscribed = subscriptionData?.isSubscribed;

  const updateSubscriptionMutation = useGraphQLMutation(UPDATE_SUBSCRIPTION, {
    invalidateQueries: [["isSubscribed"]],
    onSuccess: (_, { activeIndicator }) => {
      ToggleSuccess(
        activeIndicator ? "Subscribed to investigation successfully" : "Unsubscribed from investigation successfully",
      );
    },
    onError: () => {
      ToggleError("Failed to update subscription");
    },
  });

  const handleOpenStatusModal = () => setShowStatusModal(true);
  const handleCloseStatusModal = () => setShowStatusModal(false);
  const handleSaveStatus = async (input: UpdateInvestigationInput, investigationGuid?: string | null) => {
    await updateStatusMutation.mutateAsync({ investigationGuid, input });
  };

  const handleUpdateSubscription = () => {
    updateSubscriptionMutation.mutate({
      targetEntityTypeCode: "INVESTIGATION",
      targetId: investigation?.investigationGuid,
      activeIndicator: !isSubscribed,
    });
  };

  const handleOpenAssignModal = () => setShowAssignModal(true);
  const handleCloseAssignModal = () => setShowAssignModal(false);

  const handleOpenExportModal = () => setShowExportModal(true);
  const handleCloseExportModal = () => setShowExportModal(false);

  const handleExport = async (sections: InvestigationExportSection[]) => {
    if (!investigation?.investigationGuid || isDownloadInProgress) return;

    let toastId: ReturnType<typeof ToggleInformation> | undefined;
    try {
      toastId = ToggleInformation("Download in progress, do not close the NatSuite application.", {
        position: TOAST_POSITION,
        autoClose: false,
        closeOnClick: false,
        closeButton: false,
        draggable: false,
      });

      const onProgress = createDownloadProgressHandler(toastId);

      await dispatch(
        exportEntireInvestigation(
          investigation.investigationGuid,
          investigation.name,
          (investigation.tasks as Task[]) ?? [],
          (investigation.parties as InvestigationParty[]) ?? [],
          sections,
          onProgress,
        ),
      );
    } catch (error) {
      console.error("Investigation export error:", error);
      ToggleError("Download failed. Please try again.");
    } finally {
      if (toastId !== undefined) DismissToast(toastId);
    }
  };

  const openManageCollaboratorsModal = () => {
    dispatch(
      openModal({
        modalSize: "lg",
        modalType: MANAGE_INVESTIGATION_COLLABORATORS,
        data: {
          title: "Manage collaborators",
          investigationGuid: investigation?.investigationGuid,
          onDirtyChange: handleChildDirtyChange,
        },
        hideCallback,
      }),
    );
  };

  const defaultValues = useMemo(() => {
    if (investigation) {
      return {
        supervisor: investigation.supervisorGuid || "",
        primaryInvestigator: investigation.primaryInvestigatorGuid || "",
        fileCoordinator: investigation.fileCoordinatorGuid || "",
        adminSupports: investigation.adminSupportGuids ?? [],
      };
    }
    return {
      supervisor: "",
      primaryInvestigator: "",
      fileCoordinator: "",
      adminSupports: [] as string[],
    };
  }, [investigation]);

  const form = useForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      const updateInput: UpdateInvestigationInput = {
        supervisorGuid: value.supervisor,
        primaryInvestigatorGuid: value.primaryInvestigator,
        fileCoordinatorGuid: value.fileCoordinator || "",
        adminSupportGuids: value.adminSupports ?? [],
      };
      await updateAssignMutation.mutateAsync({
        investigationGuid: investigation?.investigationGuid || "",
        input: updateInput,
      });
    },
    onSubmitInvalid: () => {
      ToggleError("Errors in form");
    },
  });

  useEffect(() => {
    if (investigation) {
      form.reset(defaultValues);
    }
  }, [investigation]);

  return (
    <>
      <div className="comp-details-header">
        <div className="comp-container">
          {/* <!-- breadcrumb start --> */}
          <div className="comp-complaint-breadcrumb">
            <nav aria-label="breadcrumb">
              <ol className="breadcrumb">
                <li className="breadcrumb-item comp-nav-item-name-inverted">
                  <Link to={investigationSearchURL}>Investigations</Link>
                </li>
                <li
                  className="breadcrumb-item"
                  aria-current="page"
                >
                  {investigationId}
                </li>
              </ol>
            </nav>
          </div>
          {/* <!-- breadcrumb end --> */}

          {/* <!-- investigation info start --> */}
          <div className="comp-details-title-container">
            <div className="comp-details-title-info">
              <h1 className="comp-box-complaint-id">
                <span>Investigation #</span>
                {investigationId}
              </h1>
              {investigation?.investigationStatus?.investigationStatusCode && (
                <span
                  className={`badge ${applyStatusClass(investigation?.investigationStatus.investigationStatusCode)}`}
                >
                  {investigation?.investigationStatus.shortDescription}
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="comp-header-actions">
              <div className="comp-header-actions-mobile">
                <Dropdown>
                  <Dropdown.Toggle
                    aria-label="Actions Menu"
                    variant="outline-primary"
                    className="icon-btn"
                    id="dropdown-basic"
                  >
                    <i className="bi bi-three-dots-vertical"></i>
                  </Dropdown.Toggle>
                  <Dropdown.Menu align="end">
                    <Dropdown.Item
                      as="button"
                      id="assign-button"
                      onClick={handleOpenAssignModal}
                      disabled={isReadOnly}
                    >
                      <i className="bi bi-person-plus"></i>
                      <span>Reassign</span>
                    </Dropdown.Item>
                    <Dropdown.Item
                      as="button"
                      id="update-status-button"
                      onClick={handleOpenStatusModal}
                      disabled={!hasAccess}
                    >
                      <i className="bi bi-arrow-repeat"></i>
                      <span>Update Status</span>
                    </Dropdown.Item>
                    {showNotifications && showSubscribe && (
                      <Dropdown.Item
                        as="button"
                        id="subscribe-button"
                        onClick={handleUpdateSubscription}
                        disabled={isSubscribed === undefined}
                      >
                        <i className={`bi ${isSubscribed ? "bi-bell-fill" : "bi-bell"}`}></i>
                        <span>{isSubscribed ? "Unsubscribe" : "Subscribe"}</span>
                      </Dropdown.Item>
                    )}
                    {showInvestigationCollaboration && (
                      <Dropdown.Item
                        as="button"
                        id="manage-collaborators-button"
                        onClick={openManageCollaboratorsModal}
                        disabled={isReadOnly}
                      >
                        <i className="bi bi-people"></i>
                        <span>Manage collaborators</span>
                      </Dropdown.Item>
                    )}
                    <Dropdown.Item
                      as="button"
                      id="export-investigation-button"
                      onClick={handleOpenExportModal}
                      disabled={!investigation || isDownloadInProgress}
                    >
                      <i className="bi bi-download"></i>
                      <span>Export investigation</span>
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              </div>
              <div className="comp-header-actions-desktop">
                <Button
                  id="details-screen-assign-button"
                  title="Assign to officer"
                  variant="outline-light"
                  onClick={handleOpenAssignModal}
                  disabled={isReadOnly}
                >
                  <i className="bi bi-person-plus"></i>
                  <span>Reassign</span>
                </Button>
                <Button
                  id="details-screen-update-status-button"
                  title="Update investigation status"
                  variant="outline-light"
                  onClick={handleOpenStatusModal}
                  disabled={!hasAccess}
                >
                  <i className="bi bi-arrow-repeat"></i>
                  <span>Update status</span>
                </Button>
                {showNotifications && showSubscribe && (
                  <Button
                    id="details-screen-subscribe-button"
                    title={isSubscribed ? "Unsubscribe from investigation" : "Subscribe to investigation"}
                    variant="outline-light"
                    onClick={handleUpdateSubscription}
                    disabled={isSubscribed === undefined}
                  >
                    <i className={`bi ${isSubscribed ? "bi-bell-fill" : "bi-bell"}`}></i>
                    <span>{isSubscribed ? "Unsubscribe" : "Subscribe"}</span>
                  </Button>
                )}

                <Dropdown className="comp-header-kebab-menu">
                  <Dropdown.Toggle
                    aria-label="Actions Menu"
                    variant="outline-light"
                    className="kebab-btn"
                    id="dropdown-basic"
                  >
                    <i className="bi bi-three-dots-vertical"></i>
                    <span>More actions</span>
                  </Dropdown.Toggle>
                  <Dropdown.Menu align="end">
                    {showInvestigationCollaboration && (
                      <Dropdown.Item
                        as="button"
                        id="manage-collaborators-button"
                        onClick={openManageCollaboratorsModal}
                        disabled={isReadOnly}
                      >
                        <i className="bi bi-people"></i>
                        <span>Manage collaborators</span>
                      </Dropdown.Item>
                    )}
                    <Dropdown.Item
                      as="button"
                      id="export-investigation-button"
                      onClick={handleOpenExportModal}
                      disabled={!investigation || isDownloadInProgress}
                    >
                      <i className="bi bi-download"></i>
                      <span>Export investigation</span>
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              </div>
            </div>
          </div>
        </div>
      </div>
      <InvestigationTabs />
      {investigation && userGuid && !hasAccess && (
        <div className="px-4 pt-3">
          <Alert
            variant="warning"
            className="comp-complaint-details-alert"
            id="investigation-read-only-banner"
          >
            <i className="bi bi-info-circle-fill pe-2"></i>
            <span>
              Only assigned users can edit. Contact somebody already assigned to this file to request access if you need
              to make changes.
            </span>
          </Alert>
        </div>
      )}
      <ChangeStatusModal
        show={showStatusModal}
        onHide={handleCloseStatusModal}
        onSave={handleSaveStatus}
        data={investigation}
        type="investigation"
        isSaving={updateStatusMutation.isPending}
        statusAdvisories={statusAdvisories}
      />
      <InvestigationAssignModal
        form={form}
        show={showAssignModal}
        onHide={handleCloseAssignModal}
        investigationLeadAgency={investigation?.leadAgency || ""}
        isSaving={updateStatusMutation.isPending}
      />

      <ExportInvestigationModal
        show={showExportModal}
        onHide={handleCloseExportModal}
        onExport={handleExport}
        availableSections={exportAvailability.availableSections}
        uncheckedSections={exportAvailability.uncheckedSections}
        isComsAccessError={exportAvailability.isComsAccessError}
        isLoading={exportAvailability.isLoading}
      />
    </>
  );
};
