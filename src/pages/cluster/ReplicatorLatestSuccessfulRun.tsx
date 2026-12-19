import { useId, type FC } from "react";
import { Chip } from "@canonical/react-components";
import DetailsList from "components/DetailsList";
import { detailsListBreakpoint } from "components/DetailsTable";
import ExplanationTooltip from "components/ExplanationTooltip";
import { useIsScreenBelow } from "context/useIsScreenBelow";
import ReplicatorRunHeader from "pages/cluster/ReplicatorRunHeader";
import type { LxdReplicator } from "types/replicator";
import { isoTimeToString } from "util/helpers";
import { getLastSuccessStartedAt } from "util/replicator";

interface Props {
  replicator: LxdReplicator;
}

const ReplicatorLatestSuccessfulRun: FC<Props> = ({ replicator }) => {
  const titleId = useId();
  // narrow screens show "Started" as a row, like the general section above
  const isListView = useIsScreenBelow(detailsListBreakpoint);
  const completedAt = isoTimeToString(replicator.last_success_at ?? "");

  if (!completedAt) {
    const hasRun = Boolean(isoTimeToString(replicator.last_run_at));
    return (
      <p className="u-align-text--center">
        {hasRun
          ? "No successful run found for this replicator."
          : "No run history found for this replicator."}
      </p>
    );
  }

  const startedAt = isoTimeToString(getLastSuccessStartedAt(replicator) ?? "");
  const recoveryPoint = isoTimeToString(
    replicator.last_success_oldest_snapshot_at ?? "",
  );

  return (
    <section className="replicator-run" aria-labelledby={titleId}>
      <h5 className="replicator-run-heading">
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
          startedAt={isListView ? undefined : startedAt}
        />
      </h5>
      <DetailsList
        caption="Latest successful run"
        className="replicator-run-list u-no-margin--bottom"
        details={[
          { label: "Completed", value: completedAt },
          {
            id: "recovery-point",
            label: (
              <ExplanationTooltip explanation="Your recovery point is the oldest snapshot in your last successful replication.">
                Recovery point
              </ExplanationTooltip>
            ),
            value: recoveryPoint || "-",
          },
          ...(isListView && startedAt
            ? [{ label: "Started", value: startedAt }]
            : []),
        ]}
      />
    </section>
  );
};

export default ReplicatorLatestSuccessfulRun;
