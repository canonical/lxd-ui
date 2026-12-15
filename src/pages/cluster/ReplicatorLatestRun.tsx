import { useId, type FC } from "react";
import { Chip, Notification } from "@canonical/react-components";
import DetailsList from "components/DetailsList";
import { detailsListBreakpoint } from "components/DetailsTable";
import { useOperationsWithChildren } from "context/operationsProvider";
import { useReplicatorLoading } from "context/replicatorLoading";
import { useIsScreenBelow } from "context/useIsScreenBelow";
import ReplicatorRunAccordion from "pages/cluster/ReplicatorRunAccordion";
import ReplicatorRunHeader from "pages/cluster/ReplicatorRunHeader";
import ReplicatorRunTable from "pages/cluster/ReplicatorRunTable";
import type { LxdReplicator } from "types/replicator";
import { isoTimeToString } from "util/helpers";
import {
  getLatestReplicatorRunOperation,
  getReplicatorRunError,
  getReplicatorRunInstances,
} from "util/replicator";

interface Props {
  replicator: LxdReplicator;
}

const ReplicatorLatestRun: FC<Props> = ({ replicator }) => {
  const titleId = useId();
  // narrow screens show "Started" as a row, like the successful run above
  const isListView = useIsScreenBelow(detailsListBreakpoint);
  const replicatorLoading = useReplicatorLoading();
  const { operations, isLoading, isFetching, dataUpdatedAt, error } =
    useOperationsWithChildren();

  const runOperation = getLatestReplicatorRunOperation(operations, replicator);
  // Operations loaded before this run can't hold it, so wait for the refetch.
  const isStale = dataUpdatedAt < Date.parse(replicator.last_run_at ?? "");
  const isLoadingRun = isLoading || (isFetching && !runOperation && isStale);
  const instances = runOperation ? getReplicatorRunInstances(runOperation) : [];
  const startedAt = isoTimeToString(replicator.last_run_at);
  const hasFailedInstances = instances.some(
    (instance) => instance.status === "Failure",
  );
  const runError =
    (runOperation && getReplicatorRunError(runOperation, hasFailedInstances)) ??
    (hasFailedInstances
      ? undefined
      : replicatorLoading.getLastRunError(replicator));
  const hasTable = isLoadingRun || !!error || instances.length > 0;

  // Below the header, inside the details while they are kept.
  const summary = (
    <>
      {isListView && startedAt && (
        <DetailsList
          caption="Latest run"
          className="replicator-run-list u-no-margin--bottom"
          details={[{ label: "Started", value: startedAt }]}
        />
      )}
      {runError && (
        <Notification
          severity="negative"
          title="Run failed"
          borderless
          className="replicator-run-error u-no-margin--bottom"
        >
          {runError}
        </Notification>
      )}
    </>
  );

  return (
    <section className="replicator-table-run" aria-labelledby={titleId}>
      <ReplicatorRunAccordion
        header={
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
            startedAt={isListView ? undefined : startedAt}
          />
        }
      >
        {hasTable && (
          <>
            {summary}
            <ReplicatorRunTable
              instances={instances}
              isLoading={isLoadingRun}
              error={error}
            />
          </>
        )}
      </ReplicatorRunAccordion>
      {!hasTable && summary}
    </section>
  );
};

export default ReplicatorLatestRun;
