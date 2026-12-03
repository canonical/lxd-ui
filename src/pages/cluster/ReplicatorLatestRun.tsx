import { useId, useState, type FC } from "react";
import {
  Accordion,
  Chip,
  MainTable,
  MultiSelect,
  Notification,
  Spinner,
} from "@canonical/react-components";
import DsIcon from "components/DsIcon";
import StatusIcon from "components/StatusIcon";
import { useOperationsWithChildren } from "context/operationsProvider";
import { useReplicatorLoading } from "context/replicatorLoading";
import ReplicatorRunHeader from "pages/cluster/ReplicatorRunHeader";
import ReplicatorRunStepError from "pages/cluster/ReplicatorRunStepError";
import type { LxdReplicator } from "types/replicator";
import { isoTimeToString } from "util/helpers";
import { getToneForStatus } from "util/operations";
import {
  countFailedSteps,
  getLatestReplicatorRunOperation,
  getReplicatorRunError,
  getReplicatorRunInstances,
  getReplicatorRunSteps,
  type ReplicatorRunStep,
  type ReplicatorRunStepResult,
} from "util/replicator";

interface Props {
  replicator: LxdReplicator;
}

// Filter order: Failed first, as in the design, not alphabetical.

const LATEST_RUN_KEY = "latest-run";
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
      <div className="u-text--muted replicator-run__heading-detail">
        {detail}
      </div>
    )}
  </>
);

// Only failures are counted, as in the design: the filter above covers the other statuses.
const getStepDetail = (failed: number) =>
  failed > 0 ? `Step finished (${failed} failed)` : "Step finished";

const ReplicatorLatestRun: FC<Props> = ({ replicator }) => {
  const titleId = useId();
  const filterId = useId();
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const replicatorLoading = useReplicatorLoading();
  const { operations, isLoading, isFetching, dataUpdatedAt, error } =
    useOperationsWithChildren();

  const runOperation = getLatestReplicatorRunOperation(operations, replicator);
  // Operations loaded before this run can't hold it, so wait for the refetch.
  const isStale = dataUpdatedAt < Date.parse(replicator.last_run_at ?? "");
  const isLoadingRun = isLoading || (isFetching && !runOperation && isStale);
  const instances = runOperation ? getReplicatorRunInstances(runOperation) : [];
  const steps = getReplicatorRunSteps(instances);
  const startedAt = isoTimeToString(replicator.last_run_at);
  const failedInstances = instances.filter(
    (instance) => instance.status === "Failure",
  );
  const hasFailedInstances = failedInstances.length > 0;
  const runError =
    (runOperation && getReplicatorRunError(runOperation, hasFailedInstances)) ??
    (hasFailedInstances
      ? undefined
      : replicatorLoading.getLastRunError(replicator));
  const hasTable = isLoadingRun || !!error || instances.length > 0;
  const visibleInstances = instances.filter(
    (instance) =>
      statusFilter.length === 0 || statusFilter.includes(instance.status),
  );

  const headers = [
    {
      heading: "Status",
      sortKey: "status",
      className: "status-header",
      content: renderHeading(
        "Status",
        hasFailedInstances ? `${failedInstances.length} failed` : undefined,
      ),
    },
    {
      heading: "Instance",
      sortKey: "name",
      content: renderHeading(`Instances (${instances.length})`),
    },
    ...steps.map((step) => ({
      heading: STEP_HEADINGS[step],
      sortKey: step,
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
    <section className="replicator-run" aria-labelledby={titleId}>
      <Accordion
        className="u-no-margin--bottom"
        expanded={LATEST_RUN_KEY}
        sections={[
          {
            key: LATEST_RUN_KEY,
            title: (
              <ReplicatorRunHeader
                title="Latest run"
                titleId={titleId}
                status={
                  <Chip
                    value="Failed"
                    appearance="negative"
                    isDense
                    isReadOnly
                    className="u-no-margin--bottom"
                  />
                }
                startedAt={startedAt}
              />
            ),
            content: (
              <>
                {runError && (
                  <Notification
                    severity="negative"
                    title="Run failed"
                    borderless
                    className="u-no-margin--bottom"
                  >
                    {runError}
                  </Notification>
                )}
                {hasTable && (
                  <>
                    {isLoadingRun && (
                      <Spinner
                        className="u-loader"
                        text="Loading run details..."
                      />
                    )}
                    {!isLoadingRun && error && (
                      <p className="u-text--muted">
                        Loading run details failed: {error.message}
                      </p>
                    )}
                    {!isLoadingRun && !error && (
                      <>
                        <p className="u-text--muted">
                          <DsIcon icon="information" /> Operations details in
                          the table are stored for 24 hours after replication
                          finishes.
                        </p>
                        <div className="replicator-run__filter">
                          <label htmlFor={filterId}>Instance status</label>
                          <MultiSelect
                            id={filterId}
                            label="Instance status"
                            variant="condensed"
                            placeholder="All"
                            items={STATUS_FILTER_OPTIONS}
                            selectedItems={STATUS_FILTER_OPTIONS.filter(
                              (option) => statusFilter.includes(option.value),
                            )}
                            onItemsUpdate={(items) => {
                              setStatusFilter(
                                items.map((item) => String(item.value)),
                              );
                            }}
                            isSortedAlphabetically={false}
                            showDropdownFooter
                          />
                        </div>
                        <div className="replicator-run__table">
                          <MainTable
                            className="replicator-table"
                            headers={headers}
                            rows={rows}
                            sortable
                            defaultSort="name"
                            defaultSortDirection="ascending"
                            emptyStateMsg="No instances match this status."
                          />
                        </div>
                      </>
                    )}
                  </>
                )}
              </>
            ),
          },
        ]}
      />
    </section>
  );
};

export default ReplicatorLatestRun;
