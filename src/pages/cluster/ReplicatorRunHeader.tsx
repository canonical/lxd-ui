import type { FC, ReactNode } from "react";

interface Props {
  title: string;
  titleId?: string;
  status: ReactNode;
  startedAt?: string;
}

const ReplicatorRunHeader: FC<Props> = ({
  title,
  titleId,
  status,
  startedAt,
}) => {
  return (
    <span className="replicator-run-header">
      <span id={titleId} className="replicator-run-title">
        {title}
      </span>
      {status}
      {startedAt && (
        <span className="replicator-run-started u-text--muted">
          Started {startedAt}
        </span>
      )}
    </span>
  );
};

export default ReplicatorRunHeader;
