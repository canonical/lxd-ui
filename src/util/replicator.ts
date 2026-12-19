import type { FormikProps } from "formik";
import type { ReplicatorFormValues } from "types/forms/replicator";
import type { LxdOperation, LxdOperationStatus } from "types/operation";
import type { LxdReplicator } from "types/replicator";
import type { LxdInstance } from "types/instance";
import type { LxdProject } from "types/project";
import type { LxdStoragePool } from "types/storage";
import { isDiskDevice } from "util/devices";
import { getInstanceName, getOperationEntityUrls } from "util/operations";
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

export const getReplicatorKey = ({
  name,
  project,
}: Pick<LxdReplicator, "name" | "project">) => `${project}/${name}`;

export const parseReplicatorKeyFromUrl = (url: string): string | null => {
  try {
    const parsed = new URL(url, "http://localhost");
    const pathParts = parsed.pathname.split("/").filter(Boolean);
    const replicatorIndex = pathParts.indexOf("replicators");

    if (replicatorIndex === -1 || !pathParts[replicatorIndex + 1]) {
      return null;
    }

    const name = decodeURIComponent(pathParts[replicatorIndex + 1]);
    const project = parsed.searchParams.get("project") || "default";

    return getReplicatorKey({ name, project });
  } catch {
    return null;
  }
};

export const getOperationReplicatorKeys = (
  operation: LxdOperation,
): string[] => {
  return getOperationEntityUrls(operation, [])
    .map(parseReplicatorKeyFromUrl)
    .filter((key): key is string => Boolean(key));
};

export const isRunningReplicatorOperation = (
  operation: LxdOperation,
): boolean => {
  return operation.description === "Running replicator";
};

export type ReplicatorRunStep = "snapshot" | "copy" | "restore";

// LXD lists every step of a run up front, as Pending until it starts.
export type ReplicatorRunStepStatus =
  | LxdOperationStatus
  | "Pending"
  | "Skipped";

export interface ReplicatorRunStepResult {
  status: ReplicatorRunStepStatus;
  error?: string;
}

export interface ReplicatorRunInstance {
  name: string;
  status: "Success" | "Failure" | "Pending";
  steps: Partial<Record<ReplicatorRunStep, ReplicatorRunStepResult>>;
}

const RUN_STEPS: ReplicatorRunStep[] = ["snapshot", "copy", "restore"];

const STEP_DESCRIPTIONS: Partial<Record<string, ReplicatorRunStep>> = {
  "Snapshotting instance for replication": "snapshot",
  "Replicating instance": "copy",
  "Restoring replicated instance": "restore",
};

const isFailedStatus = (status?: ReplicatorRunStepStatus) =>
  status === "Failure" || status === "Cancelled";

export const isUnfinishedStatus = (status?: ReplicatorRunStepStatus) =>
  status === "Pending" || status === "Running";

// LXD records the run's start in last_run_at just before it creates the run
// operation. A run that fails before that has no operation, and operations
// are only kept for 24 hours.
export const getLatestReplicatorRunOperation = (
  operations: LxdOperation[],
  replicator: LxdReplicator,
): LxdOperation | undefined => {
  const key = getReplicatorKey(replicator);
  const runStart = Date.parse(replicator.last_run_at);
  return operations.find(
    (operation) =>
      isRunningReplicatorOperation(operation) &&
      getOperationReplicatorKeys(operation).includes(key) &&
      Date.parse(operation.created_at) >= runStart,
  );
};

export const getCurrentReplicatorRunOperation = (
  operations: LxdOperation[],
  replicator: LxdReplicator,
): LxdOperation | undefined => {
  const key = getReplicatorKey(replicator);
  return operations.find(
    (operation) =>
      isRunningReplicatorOperation(operation) &&
      operation.status === "Running" &&
      getOperationReplicatorKeys(operation).includes(key),
  );
};

// Finished steps out of all instance steps. Steps that belong to no instance
// are left out, so the bar doesn't wait at 99%.
export const getReplicatorRunProgress = (
  instances: ReplicatorRunInstance[],
): number => {
  const results = instances.flatMap((instance) =>
    Object.values(instance.steps),
  );
  if (results.length === 0) {
    return 0;
  }
  const finished = results.filter(
    (result) => !isUnfinishedStatus(result.status),
  ).length;
  return Math.round((finished / results.length) * 100);
};

export const getReplicatorRunSteps = (
  instances: ReplicatorRunInstance[],
): ReplicatorRunStep[] =>
  RUN_STEPS.filter((step) =>
    instances.some((instance) => instance.steps[step]),
  );

export const countFailedSteps = (
  instances: ReplicatorRunInstance[],
  step: ReplicatorRunStep,
): number =>
  instances.filter((instance) => isFailedStatus(instance.steps[step]?.status))
    .length;

// LXD fails the copy of an instance whose snapshot failed without trying it.
export const getReplicatorRunInstances = (
  runOperation: LxdOperation,
): ReplicatorRunInstance[] => {
  const instances = new Map<string, ReplicatorRunInstance>();

  (runOperation.children ?? []).forEach((child) => {
    const step = STEP_DESCRIPTIONS[child.description];
    const name = getInstanceName(child);
    if (!step || !name) {
      return;
    }
    const instance = instances.get(name) ?? {
      name,
      status: "Success",
      steps: {},
    };
    instance.steps[step] = {
      status: child.status,
      error: child.err || undefined,
    };
    instances.set(name, instance);
  });

  return [...instances.values()].map((instance) => {
    const { snapshot, copy } = instance.steps;
    if (isFailedStatus(snapshot?.status) && isFailedStatus(copy?.status)) {
      instance.steps.copy = { status: "Skipped" };
    }
    const results = Object.values(instance.steps);
    const getStatus = () => {
      if (results.some((result) => isFailedStatus(result.status))) {
        return "Failure";
      }
      if (results.some((result) => isUnfinishedStatus(result.status))) {
        return "Pending";
      }
      return "Success";
    };
    return { ...instance, status: getStatus() };
  });
};

// A run can fail in a step that belongs to no instance, like mirroring
// volumes or finalizing the run.
// The run's own error only repeats instance errors, so it's skipped when an instance failed.
export const getReplicatorRunError = (
  runOperation: LxdOperation,
  hasFailedInstances: boolean,
): string | undefined => {
  const failedRunStep = (runOperation.children ?? []).find(
    (child) =>
      !STEP_DESCRIPTIONS[child.description] &&
      isFailedStatus(child.status) &&
      child.err,
  );
  if (failedRunStep?.err) {
    return failedRunStep.err;
  }
  return hasFailedInstances ? undefined : runOperation.err || undefined;
};
