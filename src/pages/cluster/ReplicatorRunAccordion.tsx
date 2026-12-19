import type { FC, ReactNode } from "react";
import { Accordion } from "@canonical/react-components";

interface Props {
  header: ReactNode;
  children?: ReactNode;
}

const SECTION_KEY = "run";

// Runs open into their details while LXD keeps them (24 hours). After that
// only the header is left, without the arrow, as in the design.
const ReplicatorRunAccordion: FC<Props> = ({ header, children }) => {
  if (!children) {
    return <h5 className="replicator-run-heading">{header}</h5>;
  }

  return (
    <Accordion
      className="replicator-run-accordion u-no-margin--bottom"
      titleElement="h5"
      expanded={SECTION_KEY}
      sections={[{ key: SECTION_KEY, title: header, content: children }]}
    />
  );
};

export default ReplicatorRunAccordion;
