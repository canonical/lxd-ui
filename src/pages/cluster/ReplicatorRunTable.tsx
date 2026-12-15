import { useState, type FC, type ReactNode } from "react";
import { MainTable, Spinner } from "@canonical/react-components";
import classnames from "classnames";
import DsIcon from "components/DsIcon";
import StatusIcon from "components/StatusIcon";
import ReplicatorRunStatusFilter from "pages/cluster/ReplicatorRunStatusFilter";
import ReplicatorRunStepError from "pages/cluster/ReplicatorRunStepError";
import { getToneForStatus } from "util/operations";
import {
  countFailedSteps,
  getReplicatorRunSteps,
  isUnfinishedStatus,
  type ReplicatorRunInstance,
  type ReplicatorRunStep,
  type ReplicatorRunStepResult,
} from "util/replicator";

interface Props {
  instances: ReplicatorRunInstance[];
  isLoading: boolean;
  error: Error | null;
  startedAt?: string;
}

// Filter order: Failed first, as in the design, not alphabetical.
const STATUS_FILTER_OPTIONS = [
  { value: "Failure", label: "Failed" },
  { value: "Success", label: "Success" },
];
const PENDING_FILTER_OPTION = { value: "Pending", label: "Pending" };

const STEP_HEADINGS: Record<ReplicatorRunStep, string> = {
  snapshot: "Snapshotting instances",
  copy: "Copying instances",
  restore: "Restoring instances",
};

// Sorts failed steps first, like the status filter.
const STEP_SORT_ORDER: ReplicatorRunStepResult["status"][] = [
  "Failure",
  "Cancelled",
  "Skipped",
  "Running",
  "Pending",
  "Success",
];

const STATUS_LABELS: Record<ReplicatorRunStepResult["status"], string> = {
  Success: "Success",
  Failure: "Failed",
  Cancelled: "Cancelled",
  Running: "Running",
  Pending: "Pending",
  Skipped: "Skipped",
};

const renderStatusIcon = (status: ReplicatorRunStepResult["status"]) => {
  if (status === "Running") {
    return <DsIcon className="u-animation--spin status-icon" icon="spinner" />;
  }
  if (status === "Pending") {
    return <StatusIcon tone="neutral" />;
  }
  return (
    <StatusIcon
      tone={status === "Skipped" ? "negative" : getToneForStatus(status)}
    />
  );
};

const renderStatus = (status: ReplicatorRunStepResult["status"]) => (
  <>
    {renderStatusIcon(status)}
    {STATUS_LABELS[status]}
  </>
);

const renderStep = (
  instanceName: string,
  step: ReplicatorRunStep,
  result?: ReplicatorRunStepResult,
) => {
  if (!result) {
    return "-";
  }
  return (
    <>
      {renderStatus(result.status)}
      {result.error && (
        <ReplicatorRunStepError
          instanceName={instanceName}
          step={step}
          error={result.error}
        />
      )}
    </>
  );
};

const renderHeading = (title: string, detail?: string) => (
  <>
    {title}
    {detail && (
      <div className="u-text--muted replicator-run-table-heading-detail">
        {detail}
      </div>
    )}
  </>
);

const isStepInProgress = (
  instances: ReplicatorRunInstance[],
  step: ReplicatorRunStep,
) =>
  instances.some((instance) =>
    isUnfinishedStatus(instance.steps[step]?.status),
  );

// Only failures are counted, as in the design: the filter above covers the other statuses.
const renderStepHeading = (
  instances: ReplicatorRunInstance[],
  step: ReplicatorRunStep,
): ReactNode => {
  const failed = countFailedSteps(instances, step);
  const failedText = failed > 0 ? ` (${failed} failed)` : "";
  if (!isStepInProgress(instances, step)) {
    return renderHeading(STEP_HEADINGS[step], `Step finished${failedText}`);
  }
  return (
    <div className="replicator-run-table-step-in-progress">
      <DsIcon className="u-animation--spin status-icon" icon="spinner" />
      <div>
        {renderHeading(STEP_HEADINGS[step], `In progress${failedText}`)}
      </div>
    </div>
  );
};

const ReplicatorRunTable: FC<Props> = ({
  instances,
  isLoading,
  error,
  startedAt,
}) => {
  const [statusFilter, setStatusFilter] = useState<string[]>([]);

  if (isLoading) {
    return (
      <Spinner
        className="replicator-run-table-loading"
        text="Loading run details..."
      />
    );
  }

  if (error) {
    return (
      <p className="u-text--muted">
        Loading run details failed: {error.message}
      </p>
    );
  }

  const steps = getReplicatorRunSteps(instances);
  const failedCount = instances.filter(
    (instance) => instance.status === "Failure",
  ).length;
  const hasPending = instances.some(
    (instance) => instance.status === "Pending",
  );
  const filterOptions = hasPending
    ? [...STATUS_FILTER_OPTIONS, PENDING_FILTER_OPTION]
    : STATUS_FILTER_OPTIONS;
  // Pending goes away once every instance finished, even if it was selected.
  const selectedStatuses = statusFilter.filter((status) =>
    filterOptions.some((option) => option.value === status),
  );
  const visibleInstances = instances.filter(
    (instance) =>
      selectedStatuses.length === 0 ||
      selectedStatuses.includes(instance.status),
  );

  const headers = [
    {
      heading: "Status",
      sortKey: "status",
      className:
        "status-header replicator-run-table-heading replicator-run-table-status-heading",
      content: renderHeading(
        "Status",
        failedCount > 0 ? `${failedCount} failed` : undefined,
      ),
    },
    {
      heading: "Instance",
      sortKey: "name",
      className: "replicator-run-table-heading",
      content: renderHeading(`Instances (${instances.length})`),
    },
    ...steps.map((step) => ({
      heading: STEP_HEADINGS[step],
      sortKey: step,
      // Lines up with the text after the status icons below, unless the spinner fills that space.
      className: classnames("replicator-run-table-heading", {
        "status-header": !isStepInProgress(instances, step),
      }),
      content: renderStepHeading(instances, step),
    })),
  ];

  const rows = visibleInstances.map((instance) => ({
    key: instance.name,
    columns: [
      {
        content: renderStatus(instance.status),
        role: "cell",
      },
      {
        content: instance.name,
        role: "rowheader",
        className: "u-truncate",
        title: instance.name,
      },
      ...steps.map((step) => ({
        content: renderStep(instance.name, step, instance.steps[step]),
        role: "cell",
      })),
    ],
    sortData: {
      status: instance.status,
      name: instance.name.toLowerCase(),
      ...Object.fromEntries(
        steps.map((step) => [
          step,
          instance.steps[step]
            ? STEP_SORT_ORDER.indexOf(instance.steps[step].status)
            : STEP_SORT_ORDER.length,
        ]),
      ),
    },
  }));

  return (
    <>
      <div className="replicator-run-table-note">
        <p className="u-text--muted u-no-margin--bottom">
          <DsIcon icon="information" /> Operations details in the table are
          stored for 24 hours after replication finishes.
        </p>
        {startedAt && (
          <span className="replicator-run-started u-text--muted">
            Started {startedAt}
          </span>
        )}
      </div>
      <ReplicatorRunStatusFilter
        options={filterOptions}
        selected={selectedStatuses}
        onChange={setStatusFilter}
      />
      <div className="replicator-run-table-wrapper">
        <MainTable
          className="replicator-table replicator-run-table"
          headers={headers}
          rows={rows}
          sortable
          defaultSort="name"
          defaultSortDirection="ascending"
          emptyStateMsg="No instances match this status."
        />
      </div>
    </>
  );
};

export default ReplicatorRunTable;
