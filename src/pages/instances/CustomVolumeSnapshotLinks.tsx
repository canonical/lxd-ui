import type { FC } from "react";
import OverflowList from "components/OverflowList";
import VolumeSnapshotLinkChip from "pages/storage/VolumeSnapshotLinkChip";
import type { CustomVolumeSnapshotLink } from "util/instanceSnapshots";

interface Props {
  links: CustomVolumeSnapshotLink[];
}

const CustomVolumeSnapshotLinks: FC<Props> = ({ links }) => {
  if (links.length === 0) {
    return "-";
  }

  return (
    <OverflowList
      className="snapshot-link"
      label="custom disk snapshots"
      items={links.map((link) => ({
        key: `${link.volume.pool}/${link.volume.name}/${link.snapshotName}/${link.deviceLabel}`,
        content: (
          <>
            <span>{link.deviceLabel}</span>
            <VolumeSnapshotLinkChip
              name={link.snapshotName}
              volume={link.volume}
            />
          </>
        ),
      }))}
    />
  );
};

export default CustomVolumeSnapshotLinks;
