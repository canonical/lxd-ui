import { useId, type FC } from "react";
import { Chip } from "@canonical/react-components";
import DetailsList from "components/DetailsList";
import { detailsListBreakpoint } from "components/DetailsTable";
import ProgressBar from "components/ProgressBar";
import { useOperationsWithChildren } from "context/operationsProvider";
import { useIsScreenBelow } from "context/useIsScreenBelow";
import { useProject } from "context/useProjects";
import ReplicatorRunAccordion from "pages/cluster/ReplicatorRunAccordion";
import ReplicatorRunHeader from "pages/cluster/ReplicatorRunHeader";
import ReplicatorRunTable from "pages/cluster/ReplicatorRunTable";
import type { LxdReplicator } from "types/replicator";
import { isoTimeToString } from "util/helpers";
import {
  getCurrentReplicatorRunOperation,
  getReplicatorRunInstances,
  getReplicatorRunProgress,
} from "util/replicator";

interface Props {
  replicator: LxdReplicator;
}

const REFETCH_INTERVAL = 3000;

const ReplicatorCurrentRun: FC<Props> = ({ replicator }) => {
  const titleId = useId();
  // narrow screens show "Started" as a row, like the successful run above
  const isListView = useIsScreenBelow(detailsListBreakpoint);
  const { data: project } = useProject(replicator.project);
  const { operations, isLoading, error } =
    useOperationsWithChildren(REFETCH_INTERVAL);

  const runOperation = getCurrentReplicatorRunOperation(operations, replicator);
  const instances = runOperation ? getReplicatorRunInstances(runOperation) : [];
  const progress = getReplicatorRunProgress(instances);
  // Polling doesn't count as loading, so the layout stays still between polls.
  const hasTable = isLoading || !!error || instances.length > 0;
  const startedAt = isoTimeToString(
    runOperation?.created_at ?? replicator.last_run_at,
  );
  // A standby project restores from the other cluster.
  const title =
    project?.replica_mode === "standby" ? "Current restoration" : "Current run";

  return (
    <section className="replicator-table-run" aria-labelledby={titleId}>
      <ReplicatorRunAccordion
        header={
          <ReplicatorRunHeader
            title={title}
            titleId={titleId}
            status={
              <>
                <Chip
                  value="Running"
                  appearance="information"
                  iconName="spinner u-animation--spin"
                  isDense
                  isReadOnly
                  className="u-no-margin--bottom"
                />
                {instances.length > 0 && (
                  <span className="replicator-run-progress">
                    <ProgressBar
                      className="replicator-run-progress-bar"
                      percentage={progress}
                      label={`${title} progress`}
                    />
                    {progress}%
                  </span>
                )}
              </>
            }
          />
        }
      >
        {hasTable && (
          <>
            {isListView && startedAt && (
              <DetailsList
                caption={title}
                className="replicator-run-list u-no-margin--bottom"
                details={[{ label: "Started", value: startedAt }]}
              />
            )}
            <ReplicatorRunTable
              instances={instances}
              isLoading={isLoading}
              error={error}
              startedAt={isListView ? undefined : startedAt}
            />
          </>
        )}
      </ReplicatorRunAccordion>
    </section>
  );
};

export default ReplicatorCurrentRun;
