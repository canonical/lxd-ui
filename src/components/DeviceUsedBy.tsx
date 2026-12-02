import type { FC } from "react";
import { Spinner } from "@canonical/react-components";
import OverflowList from "components/OverflowList";
import UsedByItem from "components/UsedByItem";
import { useLoadVolumes } from "context/useVolumes";
import { useProjectsProfiles } from "context/useProfiles";
import type { LxdDiskDevice } from "types/device";
import { getLinkTarget } from "util/usedBy";
import {
  getDeviceVolumes,
  getVolumeInstances,
  getVolumeProfiles,
} from "util/volumeUsage";

export const UNKNOWN_USED_BY = <span className="u-text--muted">Unknown</span>;

interface Props {
  device: LxdDiskDevice;
  project: string;
  location?: string;
  instanceName?: string;
}

const DeviceUsedBy: FC<Props> = ({
  device,
  project,
  location,
  instanceName,
}) => {
  const {
    data: volumes = [],
    isLoading: isVolumesLoading,
    error: volumesError,
  } = useLoadVolumes(project);
  const deviceVolumes = getDeviceVolumes(device, volumes, location);
  const usedByProfiles = getVolumeProfiles(deviceVolumes);
  const profileProjects = [
    ...new Set(usedByProfiles.map((profile) => profile.project)),
  ];
  const profileQueries = useProjectsProfiles(profileProjects);

  if (isVolumesLoading || profileQueries.some((query) => query.isLoading)) {
    return <Spinner />;
  }

  if (
    volumesError ||
    profileQueries.some((query) => query.error) ||
    deviceVolumes.length === 0
  ) {
    return UNKNOWN_USED_BY;
  }

  const profiles = profileQueries.flatMap((query, index) =>
    (query.data ?? []).filter((profile) =>
      usedByProfiles.some(
        (item) =>
          item.name === profile.name && item.project === profileProjects[index],
      ),
    ),
  );
  const sortedInstances = getVolumeInstances(deviceVolumes, profiles);
  const current = sortedInstances.find(
    (instance) =>
      instance.name === instanceName && instance.project === project,
  );
  const instances = current
    ? [current, ...sortedInstances.filter((instance) => instance !== current)]
    : sortedInstances;

  if (instances.length === 0) {
    return "-";
  }

  return (
    <OverflowList
      label="instances"
      collapseAbove={2}
      items={instances.map((instance) => ({
        key: `${instance.project}/${instance.name}`,
        content: (
          <UsedByItem
            item={instance}
            activeProject={project}
            type="instance"
            to={getLinkTarget(instance, "instance")}
          />
        ),
      }))}
    />
  );
};

export default DeviceUsedBy;
