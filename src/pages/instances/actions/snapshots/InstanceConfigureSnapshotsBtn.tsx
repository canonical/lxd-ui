import type { FC, ReactNode } from "react";
import InstanceConfigureSnapshotModal from "./InstanceConfigureSnapshotModal";
import { Button, usePortal } from "@canonical/react-components";
import type { LxdInstance } from "types/instance";
import { useInstanceEntitlements } from "util/entitlements/instances";

interface Props {
  instance: LxdInstance;
  onSuccess: (message: ReactNode) => void;
  onFailure: (title: string, e: unknown, message?: ReactNode) => void;
  isDisabled?: boolean;
  className?: string;
}

const InstanceConfigureSnapshotsBtn: FC<Props> = ({
  instance,
  onSuccess,
  onFailure,
  isDisabled,
  className,
}) => {
  const { openPortal, closePortal, isOpen, Portal } = usePortal();
  const { canEditInstance } = useInstanceEntitlements();

  const getDisabledReason = () => {
    if (!canEditInstance(instance)) {
      return "You do not have permission to configure this instance";
    }
    if (isDisabled) {
      return `Snapshots are disabled for project ${instance.project}`;
    }
    return "";
  };

  return (
    <>
      {isOpen && (
        <Portal>
          <div className="snapshot-list">
            <InstanceConfigureSnapshotModal
              close={closePortal}
              instance={instance}
              onSuccess={onSuccess}
              onFailure={onFailure}
            />
          </div>
        </Portal>
      )}
      <Button
        onClick={openPortal}
        className={className}
        disabled={isDisabled || !canEditInstance(instance)}
        title={getDisabledReason()}
      >
        Configure snapshots
      </Button>
    </>
  );
};

export default InstanceConfigureSnapshotsBtn;
