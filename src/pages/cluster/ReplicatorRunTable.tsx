import { useState, type FC } from "react";
import { MainTable, Spinner } from "@canonical/react-components";
import DsIcon from "components/DsIcon";
import StatusIcon from "components/StatusIcon";
import ReplicatorRunStatusFilter from "pages/cluster/ReplicatorRunStatusFilter";
import ReplicatorRunStepError from "pages/cluster/ReplicatorRunStepError";
import { getToneForStatus } from "util/operations";
import {
  countFailedSteps,
  getReplicatorRunSteps,
  type ReplicatorRunInstance,
  type ReplicatorRunStep,
  type ReplicatorRunStepResult,
} from "util/replicator";

interface Props {
  instances: ReplicatorRunInstance[];
  isLoading: boolean;
  error: Error | null;
}

// Filter order: Failed first, as in the design, not alphabetical.
const STATUS_FILTER_OPTIONS = [
  { value: "Failure", label: "Failed" },
  { value: "Success", label: "Success" },
];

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
  "Success",
];

const STATUS_LABELS: Record<ReplicatorRunStepResult["status"], string> = {
  Success: "Success",
  Failure: "Failed",
  Cancelled: "Cancelled",
  Running: "Running",
  Skipped: "Skipped",
};

const renderStatus = (status: ReplicatorRunStepResult["status"]) => (
  <>
    <StatusIcon
      tone={status === "Skipped" ? "negative" : getToneForStatus(status)}
    />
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

// Only failures are counted, as in the design: the filter above covers the other statuses.
const getStepDetail = (failed: number) =>
  failed > 0 ? `Step finished (${failed} failed)` : "Step finished";

const ReplicatorRunTable: FC<Props> = ({ instances, isLoading, error }) => {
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
  const visibleInstances = instances.filter(
    (instance) =>
      statusFilter.length === 0 || statusFilter.includes(instance.status),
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
      // Lines up with the text after the status icons below.
      className: "status-header replicator-run-table-heading",
      content: renderHeading(
        STEP_HEADINGS[step],
        getStepDetail(countFailedSteps(instances, step)),
      ),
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
      </div>
      <ReplicatorRunStatusFilter
        options={STATUS_FILTER_OPTIONS}
        selected={statusFilter}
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
