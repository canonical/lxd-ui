import type { FC, ReactNode } from "react";
import ExpandableSection from "components/ExpandableSection";

interface Props {
  header: ReactNode;
  summary?: ReactNode;
  children?: ReactNode;
  isDefaultExpanded?: boolean;
}

// Runs open into their details while LXD keeps them. After that only the
// header and summary are left, without the arrow, as in the design.
const ReplicatorRunAccordion: FC<Props> = ({
  header,
  summary,
  children,
  isDefaultExpanded = true,
}) => (
  <ExpandableSection
    className="replicator-run-accordion"
    title={header}
    titleElement="h5"
    titleClassName="replicator-run-heading"
    summary={summary}
    isDefaultExpanded={isDefaultExpanded}
  >
    {children}
  </ExpandableSection>
);

export default ReplicatorRunAccordion;
