import type { FC, ReactNode } from "react";

interface Props {
  title: string;
  titleId?: string;
  status: ReactNode;
  startedAt?: string;
}

// Only inline elements, so it can also sit inside a button.
const ReplicatorRunHeader: FC<Props> = ({
  title,
  titleId,
  status,
  startedAt,
}) => {
  return (
    <span className="replicator-run__header">
      <span id={titleId} className="p-heading--5 u-no-margin--bottom">
        {title}
      </span>
      {status}
      {startedAt && (
        <span className="replicator-run__started u-text--muted">
          Started {startedAt}
        </span>
      )}
    </span>
  );
};

export default ReplicatorRunHeader;
