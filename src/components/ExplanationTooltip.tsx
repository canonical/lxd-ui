import { type FC, type ReactNode } from "react";
import classNames from "classnames";
import { Tooltip } from "@canonical/react-components";
import DocLink from "components/DocLink";
import DsIcon from "components/DsIcon";
import LabelWithIcon from "components/LabelWithIcon";

interface Props {
  explanation: ReactNode;
  docPath?: string;
  docLabel?: string;
  className?: string;
  children?: ReactNode;
}

const ExplanationTooltip: FC<Props> = ({
  explanation,
  docPath,
  docLabel = "Learn more",
  className,
  children,
}) => {
  return (
    <span className={classNames("explanation-tooltip-wrapper", className)}>
      <LabelWithIcon
        icon={
          <Tooltip
            zIndex={1000}
            tooltipClassName="explanation-tooltip-portal"
            position="top-center"
            message={
              <span className="explanation-tooltip">
                <span>{explanation}</span>
                {docPath && (
                  <DocLink docPath={docPath} hasExternalIcon>
                    {docLabel}
                  </DocLink>
                )}
              </span>
            }
          >
            <DsIcon
              icon="help"
              aria-label="Help"
              tabIndex={0}
              className={classNames("explanation-tooltip-icon", {
                "explanation-tooltip-icon--with-label": children,
              })}
            />
          </Tooltip>
        }
      >
        {children}
      </LabelWithIcon>
    </span>
  );
};

export default ExplanationTooltip;
