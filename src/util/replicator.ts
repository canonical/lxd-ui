import type { FormikProps } from "formik";
import type { ReplicatorFormValues } from "types/forms/replicator";
import type { LxdReplicator } from "types/replicator";
import type { LxdInstance } from "types/instance";
import type { LxdProject } from "types/project";
import type { LxdStoragePool } from "types/storage";
import { isDiskDevice } from "util/devices";
import { cephReplicatorConfigPrefix } from "util/storagePoolForm";

export const getPayload = (
  formik: FormikProps<ReplicatorFormValues>,
): Partial<LxdReplicator> => {
  return {
    name: formik.values.name,
    description: formik.values.description,
    config: {
      cluster: formik.values.cluster,
      schedule: formik.values.schedule,
    },
  };
};

// Pools that must carry the project's key: those of the root disks and, when
// the project has its own volumes, of the volumes attached to one instance.
// Returns undefined when an instance has no devices, as LXD lists instances on
// offline members without them.
const getRequiredPoolNames = (
  instances: LxdInstance[],
  hasVolumes: boolean,
): string[] | undefined => {
  if (instances.some((instance) => !instance.expanded_devices)) {
    return undefined;
  }
  const poolNames: string[] = [];
  const attachments = new Map<string, { pool: string; count: number }>();

  instances.forEach((instance) => {
    Object.values(instance.expanded_devices ?? {}).forEach((device) => {
      if (!isDiskDevice(device) || !device.pool) {
        return;
      }
      if (device.path === "/" && !device.source) {
        poolNames.push(device.pool);
      } else if (hasVolumes && device.source && device.path !== "/") {
        const volume = `${device.pool}/${device.source}`;
        const count = attachments.get(volume)?.count ?? 0;
        attachments.set(volume, { pool: device.pool, count: count + 1 });
      }
    });
  });

  attachments.forEach(({ pool, count }) => {
    if (count === 1) {
      poolNames.push(pool);
    }
  });

  return [...new Set(poolNames)];
};

export type CephMirroringState = "mirrored" | "incomplete" | "not-configured";

// LXD mirrors a project once any pool has its key, and then refuses to run
// while a used pool lacks it. Returns undefined when a used pool, a pool's
// config or an instance's devices are hidden and could change the result.
// LXD hides the config of pools the user can't edit.
export const getCephMirroringState = (
  pools: LxdStoragePool[],
  instances: LxdInstance[],
  project: LxdProject,
): CephMirroringState | undefined => {
  const key = `${cephReplicatorConfigPrefix}${project.name}`;
  // LXD only checks that the key is there, so a blank value counts too.
  const hasKey = (pool: LxdStoragePool) => pool.config?.[key] !== undefined;
  const hasVolumes = !["", "false", "0", "off", "no"].includes(
    project.config["features.storage.volumes"]?.toLowerCase() ?? "",
  );
  const poolNames = getRequiredPoolNames(instances, hasVolumes);
  if (!poolNames) {
    return undefined;
  }

  const usedPools = poolNames.map((name) =>
    pools.find((pool) => pool.name === name),
  );
  if (usedPools.some((pool) => !pool)) {
    return undefined;
  }
  // Only Ceph pools can carry the key.
  const isHidden = (pool?: LxdStoragePool) =>
    pool?.driver === "ceph" && !pool.config;
  if (!pools.some(hasKey)) {
    return pools.some(isHidden) ? undefined : "not-configured";
  }
  if (usedPools.some((pool) => pool && !isHidden(pool) && !hasKey(pool))) {
    return "incomplete";
  }
  return usedPools.some(isHidden) ? undefined : "mirrored";
};

// LXD reports when the latest run started, but not when the latest successful
// run started. They are the same run only while the latest run is completed.
export const getLastSuccessStartedAt = (
  replicator: LxdReplicator,
): string | undefined =>
  replicator.last_run_status === "Completed"
    ? replicator.last_run_at
    : undefined;
