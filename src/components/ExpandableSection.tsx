import { useId, useState, type FC, type ReactNode } from "react";
import { Button } from "@canonical/react-components";
import classnames from "classnames";
import DsIcon from "components/DsIcon";

type Heading = "h2" | "h3" | "h4" | "h5" | "h6";

interface Props {
  title: ReactNode;
  titleElement: Heading;
  titleClassName?: string;
  // Stays visible when the section is closed.
  summary?: ReactNode;
  // Without children there is nothing to open, so the title has no arrow.
  children?: ReactNode;
  isDefaultExpanded?: boolean;
  className?: string;
}

// An accordion that keeps a summary visible between its title and its content.
const ExpandableSection: FC<Props> = ({
  title,
  titleElement: Title,
  titleClassName,
  summary,
  children,
  isDefaultExpanded = false,
  className,
}) => {
  const contentId = useId();
  const [isExpanded, setExpanded] = useState(isDefaultExpanded);

  return (
    <div className={classnames("expandable-section", className)}>
      <Title className={classnames("expandable-section-title", titleClassName)}>
        {children ? (
          <Button
            type="button"
            appearance="base"
            className="expandable-section-toggle"
            aria-expanded={isExpanded}
            aria-controls={contentId}
            onClick={() => {
              setExpanded(!isExpanded);
            }}
          >
            <DsIcon
              icon={isExpanded ? "chevron-down" : "chevron-right"}
              className="expandable-section-chevron"
            />
            {title}
          </Button>
        ) : (
          title
        )}
      </Title>
      {summary && (
        <div
          className={classnames("expandable-section-summary", {
            "expandable-section-indented": !!children,
          })}
        >
          {summary}
        </div>
      )}
      {children && (
        <div
          id={contentId}
          className="expandable-section-content expandable-section-indented"
          hidden={!isExpanded}
        >
          {children}
        </div>
      )}
    </div>
  );
};

export default ExpandableSection;
