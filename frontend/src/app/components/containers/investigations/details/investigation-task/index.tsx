import { FC, useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { gql } from "graphql-request";
import { CloseButton, Collapse, Offcanvas } from "react-bootstrap";
import { TaskList } from "@/app/components/containers/investigations/details/investigation-task/task-list";
import { TaskDetailEditModal } from "@/app/components/containers/investigations/details/investigation-task/detail/task-detail-edit-modal";
import { TaskFilter } from "./task-filter";
import { TaskFilterBar } from "./task-filter-bar";
import { useTaskSearch } from "./hooks/use-task-search";
import { useGraphQLMutation } from "@/app/graphql/hooks/useGraphQLMutation";
import { Investigation, Task } from "@/generated/graphql";
import type { CreateUpdateTaskInput } from "@/generated/graphql";
import { ToggleError, ToggleSuccess } from "@/app/common/toast";
import { useModalDirtyWarning } from "@/app/hooks/use-unsaved-changes-warning";
import { useInvestigationReadOnly } from "../../hooks/use-investigation-read-only";

const CREATE_TASK = gql`
  mutation CreateTask($input: CreateUpdateTaskInput!) {
    createTask(input: $input) {
      taskIdentifier
    }
  }
`;

interface InvestigationTasksNewProps {
  investigationGuid: string;
  investigationData?: Investigation;
  onDirtyChange?: (index: number, isDirty: boolean) => void;
}

export const InvestigationTasksNew: FC<InvestigationTasksNewProps> = ({ investigationGuid, investigationData }) => {
  const navigate = useNavigate();
  const isReadOnly = useInvestigationReadOnly(investigationGuid);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showDesktopFilters, setShowDesktopFilters] = useState(false);
  const tasks = (investigationData?.tasks as Task[]) ?? [];
  const { handleChildDirtyChange, hideCallback } = useModalDirtyWarning();

  const { searchValues } = useTaskSearch();

  const toggleShowMobileFilters = useCallback(() => setShowMobileFilters((prev) => !prev), []);
  const toggleShowDesktopFilters = useCallback(() => setShowDesktopFilters((prev) => !prev), []);

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) => {
        if (searchValues.categoryFilter && task.taskCategoryTypeCode !== searchValues.categoryFilter) return false;
        if (searchValues.statusFilter && task.taskStatusCode !== searchValues.statusFilter) return false;
        if (searchValues.officerFilter && task.assignedUserIdentifier !== searchValues.officerFilter) return false;
        return true;
      }),
    [tasks, searchValues.categoryFilter, searchValues.statusFilter, searchValues.officerFilter],
  );

  const assignedOfficerIds = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.assignedUserIdentifier).filter((id): id is string => !!id))),
    [tasks],
  );

  const createTaskMutation = useGraphQLMutation<{ createTask: { taskIdentifier: string } }>(CREATE_TASK, {
    onSuccess: (data) => {
      ToggleSuccess("Task created successfully");
      setShowAddTaskModal(false);
      const taskId = data?.createTask?.taskIdentifier;
      if (taskId) {
        navigate(`/investigation/${investigationGuid}/task/${taskId}`);
      }
    },
    onError: () => {
      ToggleError("Failed to create task");
    },
  });

  const handleSaveNewTask = async (input: CreateUpdateTaskInput) => {
    await createTaskMutation.mutateAsync({ input });
  };

  const handleHideAddTaskModal = () => {
    const result = hideCallback();
    if (result === false) return;
    setShowAddTaskModal(false);
  };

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
            <TaskFilter assignedOfficerIds={assignedOfficerIds} />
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
        <TaskFilter assignedOfficerIds={assignedOfficerIds} />
      </Offcanvas.Body>
    </Offcanvas>
  );

  return (
    <div className="comp-details-section--list-view">
      <h2>Tasks</h2>
      <TaskFilterBar
        toggleShowMobileFilters={toggleShowMobileFilters}
        toggleShowDesktopFilters={toggleShowDesktopFilters}
        onAddTask={() => setShowAddTaskModal(true)}
        isAddTaskDisabled={isReadOnly}
      />

      <div className="comp-data-container">
        {renderDesktopFilterSection()}
        <div className="comp-data-list-map">
          <TaskList
            tasks={filteredTasks}
            investigationGuid={investigationGuid}
          />
        </div>
      </div>

      {renderMobileFilters()}

      <TaskDetailEditModal
        show={showAddTaskModal}
        onHide={handleHideAddTaskModal}
        onSave={handleSaveNewTask}
        investigationGuid={investigationGuid}
        task={undefined}
        isSaving={createTaskMutation.isPending}
        primaryInvestigatorGuid={investigationData?.primaryInvestigatorGuid}
        onDirtyChange={handleChildDirtyChange}
      />
    </div>
  );
};
