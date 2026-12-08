import type { FC, ReactNode } from "react";
import { Link } from "react-router-dom";
import { Spinner } from "@canonical/react-components";
import ExplanationTooltip from "components/ExplanationTooltip";
import { useProject } from "context/useProjects";
import type { LxdReplicator } from "types/replicator";
import { capitalizeFirstLetter } from "util/helpers";
import { ROOT_PATH } from "util/rootPath";

interface Props {
  replicator: LxdReplicator;
}

const ReplicatorProjectSection: FC<Props> = ({ replicator }) => {
  const { data: project, error: projectError } = useProject(replicator.project);

  const getLinkLabel = (): string => {
    if (project?.replica_mode === "leader") {
      return "Demote to standby in project configuration";
    }
    if (project?.replica_mode === "standby") {
      return "Promote to leader in project configuration";
    }
    return "Set project replica mode to leader or standby in project configuration";
  };

  const getReplicaMode = (): ReactNode => {
    if (projectError) {
      return (
        <ExplanationTooltip explanation="Project failed to load.">
          Unknown
        </ExplanationTooltip>
      );
    }
    if (!project) {
      return <Spinner />;
    }
    return (
      <>
        <div>{capitalizeFirstLetter(project.replica_mode ?? "") || "None"}</div>
        <Link
          to={`${ROOT_PATH}/ui/project/${encodeURIComponent(replicator.project)}/configuration/replication`}
        >
          {getLinkLabel()}
        </Link>
      </>
    );
  };

  return (
    <section className="u-sv3" aria-labelledby="replicator-project-heading">
      <h5 id="replicator-project-heading">Project replication information</h5>
      <dl className="details-list replicator-project-list">
        <div className="details-list-row">
          <dt className="u-text--muted u-no-padding u-no-margin">
            Project name
          </dt>
          <dd className="u-no-padding u-no-margin">{replicator.project}</dd>
        </div>
        <div className="details-list-row">
          <dt className="u-text--muted u-no-padding u-no-margin">
            Project replica mode
          </dt>
          <dd className="u-no-padding u-no-margin">{getReplicaMode()}</dd>
        </div>
      </dl>
    </section>
  );
};

export default ReplicatorProjectSection;
