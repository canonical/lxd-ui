import { checkDuplicateName, type AbortControllerState } from "util/helpers";
import type { AnyObject, TestFunction } from "yup";
import type { LxdConfigOptionsKeys } from "types/config";
import type { FormikProps } from "formik";
import type { StoragePoolFormValues } from "types/forms/storagePool";
import type { LxdStoragePool } from "types/storage";
import {
  alletraDriver,
  btrfsDriver,
  cephDriver,
  cephFSDriver,
  cephObject,
  dirDriver,
  lvmDriver,
  powerFlex,
  powerStore,
  pureStorage,
  zfsDriver,
} from "util/storageOptions";
import type { LxdOperation } from "types/operation";
import { getOperationEntityUrls } from "util/operations";
import { filterUsedByType } from "util/usedBy";

export const storagePoolFormFieldToPayloadName: Record<string, string> = {
  ceph_cluster_name: "ceph.cluster_name",
  ceph_osd_pg_num: "ceph.osd.pg_num",
  ceph_osd_pool_name: "ceph.osd.pool_name",
  ceph_rbd_clone_copy: "ceph.rbd.clone_copy",
  ceph_rbd_du: "ceph.rbd.du",
  ceph_replicators: "ceph.replicator.<project>",
  ceph_user_name: "ceph.user.name",
  ceph_rbd_features: "ceph.rbd.features",
  cephfs_cluster_name: "cephfs.cluster_name",
  cephfs_create_missing: "cephfs.create_missing",
  cephfs_fscache: "cephfs.fscache",
  cephfs_osd_pg_num: "cephfs.osd_pg_num",
  cephfs_path: "cephfs.path",
  cephfs_user_name: "cephfs.user.name",
  cephobject_radosgw_endpoint: "cephobject.radosgw.endpoint",
  cephobject_cluster_name: "cephobject.cluster_name",
  cephobject_user_name: "cephobject.user.name",
  cephobject_bucket_name_prefix: "cephobject.bucket.name_prefix",
  powerflex_clone_copy: "powerflex.clone_copy",
  powerflex_domain: "powerflex.domain",
  powerflex_gateway: "powerflex.gateway",
  powerflex_gateway_verify: "powerflex.gateway.verify",
  powerflex_mode: "powerflex.mode",
  powerflex_pool: "powerflex.pool",
  powerflex_sdt: "powerflex.sdt",
  powerflex_user_name: "powerflex.user.name",
  powerflex_user_password: "powerflex.user.password",
  powerflex_version: "volatile.powerflex.version",
  powerstore_gateway: "powerstore.gateway",
  powerstore_gateway_verify: "powerstore.gateway.verify",
  powerstore_mode: "powerstore.mode",
  powerstore_user_name: "powerstore.user.name",
  powerstore_user_password: "powerstore.user.password",
  pure_api_token: "pure.api.token",
  pure_gateway: "pure.gateway",
  pure_gateway_verify: "pure.gateway.verify",
  pure_mode: "pure.mode",
  pure_target: "pure.target",
  zfs_clone_copy: "zfs.clone_copy",
  zfs_export: "zfs.export",
  zfs_pool_name: "zfs.pool_name",
  alletra_target: "alletra.target",
  alletra_wsapi: "alletra.wsapi",
  alletra_user_name: "alletra.user.name",
  alletra_user_password: "alletra.user.password",
  alletra_wsapi_verify: "alletra.wsapi.verify",
  alletra_cpg: "alletra.cpg",
  alletra_mode: "alletra.mode",
};

export const isClusterLocalDriver = (poolDriver: string) => {
  const clusterLocalDrivers = [btrfsDriver, dirDriver, lvmDriver, zfsDriver];
  return clusterLocalDrivers.includes(poolDriver);
};

export const getPoolKey = (formField: string): string => {
  if (!(formField in storagePoolFormFieldToPayloadName)) {
    throw new Error(
      `Could not find ${formField} in storagePoolFormFieldToPayloadName`,
    );
  }
  return storagePoolFormFieldToPayloadName[formField];
};

export const getCephPoolFormFields = () => {
  return Object.keys(storagePoolFormFieldToPayloadName).filter((item) =>
    item.startsWith("ceph_"),
  );
};

export const getCephObjectPoolFormFields = () => {
  return Object.keys(storagePoolFormFieldToPayloadName).filter((item) =>
    item.startsWith("cephobject_"),
  );
};

export const getPowerflexPoolFormFields = () => {
  return Object.keys(storagePoolFormFieldToPayloadName).filter((item) =>
    item.startsWith("powerflex_"),
  );
};

export const getPowerStorePoolFormFields = () => {
  return Object.keys(storagePoolFormFieldToPayloadName).filter((item) =>
    item.startsWith("powerstore_"),
  );
};

export const getPureStoragePoolFormFields = () => {
  return Object.keys(storagePoolFormFieldToPayloadName).filter((item) =>
    item.startsWith("pure_"),
  );
};

export const getZfsStoragePoolFormFields = () => {
  return Object.keys(storagePoolFormFieldToPayloadName).filter((item) =>
    item.startsWith("zfs_"),
  );
};

export const getAlletraStoragePoolFormFields = () => {
  return Object.keys(storagePoolFormFieldToPayloadName).filter((item) =>
    item.startsWith("alletra_"),
  );
};

const storagePoolDriverToOptionKey: Record<string, LxdConfigOptionsKeys> = {
  [dirDriver]: "storage-dir",
  [btrfsDriver]: "storage-btrfs",
  [lvmDriver]: "storage-lvm",
  [zfsDriver]: "storage-zfs",
  [cephDriver]: "storage-ceph",
  [cephFSDriver]: "storage-cephfs",
  [powerFlex]: "storage-powerflex",
  [powerStore]: "storage-powerstore",
  [pureStorage]: "storage-pure",
  [cephObject]: "storage-cephobject",
  [alletraDriver]: "storage-alletra",
};

export const storagePoolFormDriverToOptionKey = (
  driver: string,
): LxdConfigOptionsKeys => {
  if (!(driver in storagePoolDriverToOptionKey)) {
    throw new Error(`Could not find ${driver} in storagePoolDriverToOptionKey`);
  }
  return storagePoolDriverToOptionKey[driver];
};

export const testDuplicateStoragePoolName = (
  project: string,
  controllerState: AbortControllerState,
): [string, string, TestFunction<string | undefined, AnyObject>] => {
  return [
    "deduplicate",
    "A storage pool with this name already exists",
    async (value?: string) => {
      return checkDuplicateName(
        value,
        project,
        controllerState,
        `storage-pools`,
      );
    },
  ];
};

export const isPowerflexIncomplete = (
  formik: FormikProps<StoragePoolFormValues>,
): boolean => {
  return (
    formik.values.driver === powerFlex &&
    (!formik.values.powerflex_pool ||
      !formik.values.powerflex_gateway ||
      !formik.values.powerflex_user_password)
  );
};

export const isPowerStoreIncomplete = (
  formik: FormikProps<StoragePoolFormValues>,
): boolean => {
  return (
    formik.values.driver === powerStore &&
    (!formik.values.powerstore_gateway ||
      !formik.values.powerstore_user_name ||
      !formik.values.powerstore_user_password)
  );
};

export const isPureStorageIncomplete = (
  formik: FormikProps<StoragePoolFormValues>,
): boolean => {
  return (
    formik.values.driver === pureStorage &&
    (!formik.values.pure_gateway || !formik.values.pure_api_token)
  );
};

export const isAlletraIncomplete = (
  formik: FormikProps<StoragePoolFormValues>,
): boolean => {
  return (
    formik.values.driver === alletraDriver &&
    (!formik.values.alletra_wsapi ||
      !formik.values.alletra_user_name ||
      !formik.values.alletra_user_password ||
      !formik.values.alletra_cpg)
  );
};

export const isCephObjectIncomplete = (
  formik: FormikProps<StoragePoolFormValues>,
): boolean => {
  return (
    formik.values.driver === cephObject &&
    !formik.values.cephobject_radosgw_endpoint
  );
};

export const isCephDriver = (values: StoragePoolFormValues) => {
  return values.driver === cephDriver;
};

export const isCephFSDriver = (values: StoragePoolFormValues) => {
  return values.driver === cephFSDriver;
};

export const hasSource = (driver: string): boolean => {
  const driversWithSource = [btrfsDriver, dirDriver, lvmDriver, zfsDriver];

  return driversWithSource.includes(driver);
};

export const getVolumeCount = (
  pool: LxdStoragePool,
  project: string,
  isAllProjects: boolean,
): number => {
  if (!pool.used_by) {
    return 0;
  }

  return (
    filterUsedByType("instance", pool.used_by).filter(
      (item) => item.project === project || isAllProjects,
    ).length +
    filterUsedByType("volume", pool.used_by).filter(
      (item) => item.project === project || isAllProjects,
    ).length +
    filterUsedByType("image", pool.used_by).filter(
      (item) => item.project === project || isAllProjects,
    ).length
  );
};

export const getPoolStatus = (
  pool?: LxdStoragePool,
  runningOperations?: LxdOperation[],
) => {
  const isCreating = runningOperations?.find((op) => {
    if (op.description !== "Creating storage pool") {
      return false;
    }
    return getOperationEntityUrls(op).some((url) => {
      return decodeURIComponent(url) === `/1.0/storage-pools/${pool?.name}`;
    });
  });

  if (isCreating) {
    return "Creating";
  }

  return pool?.status;
};
