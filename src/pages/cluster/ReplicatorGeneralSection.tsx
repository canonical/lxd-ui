import { useEffect, type FC, type ReactNode } from "react";
import { Spinner, useNotify } from "@canonical/react-components";
import DetailsTable from "components/DetailsTable";
import ExplanationTooltip from "components/ExplanationTooltip";
import OverflowList from "components/OverflowList";
import { useInstances } from "context/useInstances";
import { useProject } from "context/useProjects";
import { useStoragePools } from "context/useStoragePools";
import ClusterLinkRichChip from "pages/cluster/ClusterLinkRichChip";
import type { LxdReplicator } from "types/replicator";
import { useProjectEntitlements } from "util/entitlements/projects";
import { cronToTextLines, splitSchedule } from "util/helpers";
import { getCephMirroringState } from "util/replicator";

interface Props {
  replicator: LxdReplicator;
}

const PROJECT_LOAD_FAILED = "Project failed to load.";
const POOLS_LOAD_FAILED = "Storage pools failed to load.";
const INSTANCES_LOAD_FAILED = "Instances failed to load.";
const RESTRICTED_VIEW =
  "You do not have permission to view all instances in this project.";
const HIDDEN_DETAILS =
  "Some pool or instance details in this project are not visible.";

const ReplicatorGeneralSection: FC<Props> = ({ replicator }) => {
  const notify = useNotify();
  const { canViewInstances } = useProjectEntitlements();
  const { data: project, error: projectError } = useProject(replicator.project);
  const { data: pools, error: poolsError } = useStoragePools();
  const { data: instances, error: instancesError } = useInstances(
    replicator.project,
  );

  useEffect(() => {
    if (projectError) {
      notify.failure("Loading project failed", projectError);
    } else if (poolsError) {
      notify.failure("Loading storage pools failed", poolsError);
    } else if (instancesError) {
      notify.failure("Loading instances failed", instancesError);
    }
  }, [projectError, poolsError, instancesError]);

  const getUnknown = (reason: string): ReactNode => (
    <ExplanationTooltip explanation={reason}>Unknown</ExplanationTooltip>
  );

  // Cached data stays after a failed refetch, so check the errors first.
  // Without an error, missing data is still loading (the queries wait for auth).
  const getReplicatorMode = (): ReactNode => {
    if (projectError) {
      return getUnknown(PROJECT_LOAD_FAILED);
    }
    if (!project) {
      return <Spinner />;
    }
    if (project.replica_mode === "leader") {
      return "Replicate";
    }
    if (project.replica_mode === "standby") {
      return "Restore";
    }
    return "-";
  };

  const getCephMirroring = (): ReactNode => {
    if (projectError) {
      return getUnknown(PROJECT_LOAD_FAILED);
    }
    if (poolsError) {
      return getUnknown(POOLS_LOAD_FAILED);
    }
    if (instancesError) {
      return getUnknown(INSTANCES_LOAD_FAILED);
    }
    if (!project || !pools || !instances) {
      return <Spinner />;
    }
    // LXD checks every instance in the project, including the ones this user can't see.
    if (!canViewInstances(project)) {
      return getUnknown(RESTRICTED_VIEW);
    }
    const mirroring = getCephMirroringState(pools, instances, project);
    if (!mirroring) {
      return getUnknown(HIDDEN_DETAILS);
    }
    if (mirroring === "not-configured") {
      return "Not configured";
    }
    if (mirroring === "incomplete") {
      return (
        <>
          <div>Incomplete configuration</div>
          <div className="u-text--muted">
            Runs fail until every pool used by this project has Ceph RBD
            mirroring set up.
          </div>
        </>
      );
    }
    return (
      <>
        <div>Yes</div>
        <div className="u-text--muted">
          Replication completes only after the secondary cluster&apos;s Ceph
          cluster has received the data.
        </div>
      </>
    );
  };

  const scheduleCrons = splitSchedule(replicator.config.schedule ?? "");
  const scheduleLines = cronToTextLines(replicator.config.schedule ?? "");
  // with 4+ schedules only the first 2 show, then "+N"
  const lastShownSchedule =
    scheduleCrons.length > 3 ? 1 : scheduleCrons.length - 1;

  return (
    <section
      className="replicator-general"
      aria-labelledby="replicator-general-heading"
    >
      <h5 id="replicator-general-heading">General</h5>
      <DetailsTable
        caption="General"
        details={[
          {
            id: "replicator-mode",
            label: (
              <ExplanationTooltip
                explanation="A run in replicate mode starts a disaster recovery backup, while a run in restore mode synchronizes from the target to this project."
                docPath="/howto/disaster_recovery_replicators/#fail-over-to-the-secondary-cluster"
                docLabel="Learn more about replicator modes in the docs"
              >
                Replicator mode
              </ExplanationTooltip>
            ),
            value: getReplicatorMode(),
          },
          {
            label: "Cluster link used",
            value: replicator.config.cluster ? (
              <div className="u-flex">
                <ClusterLinkRichChip clusterLink={replicator.config.cluster} />
              </div>
            ) : (
              "-"
            ),
          },
          {
            label: "Description",
            value: replicator.description ? (
              <div className="description" title={replicator.description}>
                {replicator.description}
              </div>
            ) : (
              "-"
            ),
          },
          {
            id: "schedule",
            label: (
              <ExplanationTooltip explanation="Replicator run schedule from inputted cron expression, shown in server time.">
                Schedule
              </ExplanationTooltip>
            ),
            value: replicator.config.schedule ? (
              <OverflowList
                label="schedules"
                collapseAbove={3}
                items={scheduleCrons.map((cron, index) => ({
                  key: `${index}`,
                  content: (
                    <div title={cron}>
                      {scheduleLines[index]}
                      {index < lastShownSchedule && ";"}
                    </div>
                  ),
                }))}
              />
            ) : (
              "-"
            ),
          },
          {
            id: "ceph-rbd-mirroring",
            label: (
              <ExplanationTooltip
                explanation="Ceph RBD mirroring connects two Ceph clusters by a dedicated high-speed, low-latency link. To enable, set up Ceph RBD mirroring on all pools in this project on both clusters."
                docPath="/explanation/disaster_recovery/#replicators-with-ceph-rbd-mirroring"
                docLabel="Learn more about Ceph RBD mirroring in the docs"
              >
                Ceph RBD mirroring
              </ExplanationTooltip>
            ),
            value: getCephMirroring(),
          },
        ]}
      />
    </section>
  );
};

export default ReplicatorGeneralSection;
