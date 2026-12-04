import type { FC, ReactNode } from "react";
import type { LxdInstance } from "types/instance";
import { Button } from "@canonical/react-components";
import classnames from "classnames";
import { useInstanceStart } from "util/instanceStart";
import { useInstanceEntitlements } from "util/entitlements/instances";
import { isInstanceRunning } from "util/instanceStatus";
import DsIcon from "components/DsIcon";

interface Props {
  instance: LxdInstance;
  instanceLink: ReactNode;
  hasLabel?: boolean;
  appearance?: "base" | "positive";
  dense?: boolean;
  iconClassname?: string;
  showBooting?: boolean;
}

const StartInstanceBtn: FC<Props> = ({
  instance,
  instanceLink,
  hasLabel = false,
  appearance = "base",
  dense = true,
  iconClassname,
  showBooting = false,
}) => {
  const { handleStart, isLoading, isDisabled } = useInstanceStart(
    instance,
    instanceLink,
  );
  const isRunning = isInstanceRunning(instance);
  const isBooting = isRunning && (instance.state?.processes ?? 0) < 1;
  const showSpinner = showBooting ? isLoading || isBooting : isLoading;
  const { canUpdateInstanceState } = useInstanceEntitlements();

  return (
    <Button
      appearance={appearance}
      hasIcon
      dense={dense}
      disabled={isDisabled || !canUpdateInstanceState(instance) || isBooting}
      onClick={handleStart}
      type="button"
      aria-label={showSpinner ? "Starting" : "Start"}
      title={
        canUpdateInstanceState(instance)
          ? "Start"
          : "You do not have permission to start this instance"
      }
    >
      <DsIcon
        className={classnames(iconClassname, {
          "u-animation--spin": showSpinner,
        })}
        icon={showSpinner ? "spinner" : "stream-start"}
      />
      {hasLabel && <span>Start instance</span>}
    </Button>
  );
};

export default StartInstanceBtn;
