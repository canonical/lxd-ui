import { useId, type FC } from "react";
import { Chip } from "@canonical/react-components";
import ExplanationTooltip from "components/ExplanationTooltip";
import ReplicatorRunHeader from "pages/cluster/ReplicatorRunHeader";
import type { LxdReplicator } from "types/replicator";
import { isoTimeToString } from "util/helpers";
import { getLastSuccessStartedAt } from "util/replicator";

interface Props {
  replicator: LxdReplicator;
}

const ReplicatorLatestSuccessfulRun: FC<Props> = ({ replicator }) => {
  const titleId = useId();
  const completedAt = isoTimeToString(replicator.last_success_at ?? "");

  if (!completedAt) {
    return (
      <p className="u-align-text--center">
        No run history found for this replicator.
      </p>
    );
  }

  const startedAt = isoTimeToString(getLastSuccessStartedAt(replicator) ?? "");
  const recoveryPoint = isoTimeToString(
    replicator.last_success_oldest_snapshot_at ?? "",
  );

  return (
    <section
      className="replicator-run replicator-run--static"
      aria-labelledby={titleId}
    >
      <h3 className="p-heading--5 u-no-margin--bottom u-no-max-width">
        <ReplicatorRunHeader
          title="Latest successful run"
          titleId={titleId}
          status={
            <Chip
              value="Completed"
              appearance="positive"
              isDense
              isReadOnly
              className="u-no-margin--bottom"
            />
          }
          startedAt={startedAt}
        />
      </h3>
      <table>
        <tbody>
          <tr>
            <th className="u-text--muted">Completed</th>
            <td>{completedAt}</td>
          </tr>
          <tr>
            <th className="u-text--muted">
              <ExplanationTooltip explanation="Your recovery point is the oldest snapshot in your last successful replication.">
                Recovery point
              </ExplanationTooltip>
            </th>
            <td>{recoveryPoint || "-"}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
};

export default ReplicatorLatestSuccessfulRun;
