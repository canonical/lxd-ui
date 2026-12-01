import type { LxdOperation, LxdOperationStatus } from "types/operation";
import type { LxdEvent } from "types/event";

// Extracts entity URLs from an operation, considering renaming operations where the original_entity_url is returned.
export const getOperationEntityUrls = (
  operation?: LxdOperation,
  entities: string[] = [],
): string[] => {
  const candidates = new Set<string>(entities);

  if (operation?.metadata?.original_entity_url) {
    candidates.add(operation.metadata.original_entity_url);
  } else if (operation?.metadata?.entity_url) {
    candidates.add(operation.metadata.entity_url);
  }
  return Array.from(candidates);
};

export const getInstanceName = (operation?: LxdOperation): string => {
  // the url can be one of below formats
  // /1.0/instances/<instance_name>
  // /1.0/instances/<instance_name>?project=<project_name>

  const resources = [
    ...(operation?.resources?.instances || []),
    ...(operation?.resources?.instance || []),
  ];
  const candidates = getOperationEntityUrls(operation, resources);

  return (
    candidates
      ?.filter((item) => item.startsWith("/1.0/instances/"))
      .map((item) => item.split("/")[3])
      .pop()
      ?.split("?")[0] ?? ""
  );
};

export const getInstanceSnapshotName = (operation?: LxdOperation): string => {
  // /1.0/instances/<instance_name>/snapshots/<snapshot_name>
  const instanceSnapshots = getOperationEntityUrls(
    operation,
    operation?.resources?.instances_snapshots,
  );
  if (instanceSnapshots.length) {
    return instanceSnapshots[0].split("/")[5].split("?")[0];
  }

  return "";
};

export const getVolumeSnapshotName = (operation?: LxdOperation): string => {
  // /1.0/storage-pools/<pool_name>/volumes/custom/<volume_name>/snapshots/<snapshot_name>
  const storageVolumeSnapshots = getOperationEntityUrls(
    operation,
    operation?.resources?.storage_volume_snapshots,
  );

  if (storageVolumeSnapshots.length) {
    return storageVolumeSnapshots[0].split("/")[8].split("?")[0];
  }

  return "";
};

const getProjectParam = (url?: string): string =>
  (url && new URL(url, "http://localhost").searchParams.get("project")) ||
  "default";

export const getProjectName = (operation?: LxdOperation): string => {
  const urls = getOperationEntityUrls(operation, [
    ...(operation?.resources?.instances || []),
    ...(operation?.resources?.images || []),
  ]);
  const imageUrl = urls.filter((url) => url.startsWith("/1.0/images/")).pop();
  const instanceUrl = urls
    .filter((url) => url.startsWith("/1.0/instances/"))
    .pop();

  return getProjectParam(imageUrl ?? instanceUrl);
};

export const getFingerprint = (result: LxdEvent | LxdOperation): string => {
  const event = result as LxdEvent;
  if (event.metadata?.metadata?.fingerprint) {
    return event.metadata.metadata.fingerprint;
  }
  const operation = result as LxdOperation;
  if (operation?.metadata?.fingerprint) {
    return operation.metadata.fingerprint;
  }
  return "";
};

export const isRestoringBackup = (operation: LxdOperation): boolean => {
  return operation.description === "Restoring backup";
};

// Since LXD 6.7, copying an instance or a snapshot into a new instance has its
// own operation description, before it was reported as "Creating instance".
const INSTANCE_CREATION_DESCRIPTIONS = [
  "Creating instance",
  "Copying instance",
  "Copying snapshot",
];

export const isCreatingInstance = (operation: LxdOperation): boolean => {
  return INSTANCE_CREATION_DESCRIPTIONS.includes(operation.description);
};

export const countByStatus = (
  children: LxdOperation[],
): Partial<Record<LxdOperationStatus, number>> => {
  return children.reduce<Partial<Record<LxdOperationStatus, number>>>(
    (statusCount, childOperation) => {
      statusCount[childOperation.status] =
        (statusCount[childOperation.status] ?? 0) + 1;
      return statusCount;
    },
    {},
  );
};

export const getToneForStatus = (status: LxdOperationStatus) => {
  return (
    {
      Cancelled: "negative",
      Failure: "negative",
      Running: "information",
      Success: "positive",
    } as const
  )[status];
};
