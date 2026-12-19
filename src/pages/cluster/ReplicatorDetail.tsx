import { type FC } from "react";
import { useParams } from "react-router-dom";
import { Col, CustomLayout, Row, Spinner } from "@canonical/react-components";
import NotFound from "components/NotFound";
import NotificationRow from "components/NotificationRow";
import { useReplicatorLoading } from "context/replicatorLoading";
import { useReplicator } from "context/useReplicators";
import ReplicatorCurrentRun from "pages/cluster/ReplicatorCurrentRun";
import ReplicatorDetailHeader from "pages/cluster/ReplicatorDetailHeader";
import ReplicatorGeneralSection from "pages/cluster/ReplicatorGeneralSection";
import ReplicatorLatestRun from "pages/cluster/ReplicatorLatestRun";
import ReplicatorLatestSuccessfulRun from "pages/cluster/ReplicatorLatestSuccessfulRun";
import ReplicatorRunTime from "pages/cluster/ReplicatorRunTime";
import ReplicatorStatus from "pages/cluster/ReplicatorStatus";
import { isoTimeToString } from "util/helpers";
import EditReplicatorPanel from "pages/cluster/panels/EditReplicatorPanel";
import usePanelParams, { panels } from "util/usePanelParams";

const ReplicatorDetail: FC = () => {
  const { project, name } = useParams<{
    project: string;
    name: string;
  }>();

  const panelParams = usePanelParams();

  if (!name) {
    return <>Missing name</>;
  }

  const {
    data: replicator,
    error,
    isLoading,
  } = useReplicator(name, project || "default");
  const replicatorRunning = useReplicatorLoading();

  const status = replicator
    ? replicatorRunning.getStatus(replicator)
    : undefined;
  const isLatestRunFailed = status === "Failed";
  const isRunning = status === "Running";

  const lastRunError = replicator
    ? replicatorRunning.getLastRunError(replicator)
    : undefined;

  if (isLoading) {
    return <Spinner className="u-loader" text="Loading..." isMainComponent />;
  }

  if (!replicator) {
    return (
      <NotFound
        entityType="replicator"
        entityName={name}
        errorMessage={error?.message}
      />
    );
  }

  // The failed or current run replaces the empty state when nothing succeeded yet.
  const showLatestSuccessfulRun =
    !!isoTimeToString(replicator.last_success_at ?? "") ||
    (!isLatestRunFailed && !isRunning);

  return (
    <>
      <CustomLayout header={<ReplicatorDetailHeader replicator={replicator} />}>
        <NotificationRow />
        <Row className="replicator-detail">
          <ReplicatorGeneralSection replicator={replicator} />
          <h5>Runs</h5>
          <div className="replicator-runs">
            {showLatestSuccessfulRun && (
              <ReplicatorLatestSuccessfulRun replicator={replicator} />
            )}
            {isLatestRunFailed && (
              <ReplicatorLatestRun replicator={replicator} />
            )}
            {isRunning && <ReplicatorCurrentRun replicator={replicator} />}
          </div>

          <Row className="section replicator-sync">
            <Col size={3}>
              <h2 className="p-heading--5">Sync</h2>
            </Col>
            <Col size={7}>
              <table>
                <tbody>
                  <tr>
                    <th className="u-text--muted">Last run at</th>
                    <td>
                      <ReplicatorRunTime replicator={replicator} />
                    </td>
                  </tr>
                  <tr>
                    <th className="u-text--muted">Status</th>
                    <td className="status-cell">
                      <ReplicatorStatus replicator={replicator} />
                    </td>
                  </tr>
                  <tr>
                    <th className="u-text--muted">Last error</th>
                    <td>{lastRunError ?? "-"}</td>
                  </tr>
                </tbody>
              </table>
            </Col>
          </Row>
        </Row>
      </CustomLayout>
      {panelParams.panel === panels.editReplicator && <EditReplicatorPanel />}
    </>
  );
};

export default ReplicatorDetail;
