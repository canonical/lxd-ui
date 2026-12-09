import type { FC } from "react";
import { Button, usePortal } from "@canonical/react-components";
import VolumeConfigureSnapshotModal from "./VolumeConfigureSnapshotModal";
import type { LxdStorageVolume } from "types/storage";
import { useStorageVolumeEntitlements } from "util/entitlements/storage-volumes";

interface Props {
  volume: LxdStorageVolume;
  isDisabled?: boolean;
  className?: string;
}

const VolumeConfigureSnapshotBtn: FC<Props> = ({
  volume,
  isDisabled,
  className,
}) => {
  const { openPortal, closePortal, isOpen, Portal } = usePortal();
  const { canEditVolume } = useStorageVolumeEntitlements();

  const getDisabledReason = () => {
    if (!canEditVolume(volume)) {
      return "You do not have permission to configure this volume";
    }
    if (isDisabled) {
      return `Snapshots are disabled for project ${volume.project}`;
    }
    return "";
  };

  return (
    <>
      {isOpen && (
        <Portal>
          <div className="snapshot-list">
            <VolumeConfigureSnapshotModal close={closePortal} volume={volume} />
          </div>
        </Portal>
      )}
      <Button
        onClick={openPortal}
        className={className}
        disabled={!canEditVolume(volume) || isDisabled}
        title={getDisabledReason()}
      >
        Configure snapshots
      </Button>
    </>
  );
};

export default VolumeConfigureSnapshotBtn;
