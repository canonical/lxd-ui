import { useEffect, type FC } from "react";
import {
  Col,
  Form,
  Input,
  Notification,
  Row,
  useListener,
  useNotify,
} from "@canonical/react-components";
import type { FormikProps } from "formik";
import StoragePoolFormMain from "./StoragePoolFormMain";
import StoragePoolFormMenu, {
  ALLETRA_CONFIGURATION,
  CEPH_CONFIGURATION,
  CEPHFS_CONFIGURATION,
  CEPHOBJECT_CONFIGURATION,
  MAIN_CONFIGURATION,
  POWERFLEX,
  POWERSTORE,
  PURE_STORAGE,
  YAML_CONFIGURATION,
  ZFS_CONFIGURATION,
} from "./StoragePoolFormMenu";
import { updateMaxHeight } from "util/updateMaxHeight";
import type { LxdStoragePool } from "types/storage";
import {
  alletraDriver,
  cephObject,
  getSupportedStorageDrivers,
  powerFlex,
  powerStore,
  pureStorage,
  zfsDriver,
} from "util/storageOptions";
import {
  getPoolKey,
  hasSource,
  isCephDriver,
  isCephFSDriver,
} from "util/storagePool";
import { slugify } from "util/slugify";
import YamlForm from "components/forms/YamlForm";
import {
  cephReplicatorConfigPrefix,
  handleConfigKeys,
} from "util/storagePoolForm";
import DocLink from "components/DocLink";
import StoragePoolFormCeph from "./StoragePoolFormCeph";
import StoragePoolFormPowerflex from "./StoragePoolFormPowerflex";
import StoragePoolFormPowerStore from "./StoragePoolFormPowerStore";
import StoragePoolFormZFS from "./StoragePoolFormZFS";
import { useSettings } from "context/useSettings";
import { ensureEditMode } from "util/editMode";
import StoragePoolFormCephFS from "pages/storage/forms/StoragePoolFormCephFS";
import StoragePoolFormPure from "pages/storage/forms/StoragePoolFormPure";
import StoragePoolFormCephObject from "./StoragePoolFormCephObject";
import { objectToYaml } from "util/yaml";
import StoragePoolFormAlletra from "./StoragePoolFormAlletra";
import type { StoragePoolFormValues } from "types/forms/storagePool";

interface Props {
  formik: FormikProps<StoragePoolFormValues>;
  section: string;
  setSection: (section: string) => void;
  version?: number;
}

export const toStoragePool = (
  values: StoragePoolFormValues,
): LxdStoragePool => {
  const isPowerFlexDriver = values.driver === powerFlex;
  const isPowerStoreDriver = values.driver === powerStore;
  const isPureDriver = values.driver === pureStorage;
  const isZFSDriver = values.driver === zfsDriver;
  const isCephObjectDriver = values.driver === cephObject;
  const isAlletraDriver = values.driver === alletraDriver;
  const hasValidSize = values.size?.match(/^\d/);

  const getConfig = () => {
    if (isCephDriver(values)) {
      return {
        [getPoolKey("ceph_cluster_name")]: values.ceph_cluster_name,
        [getPoolKey("ceph_osd_pg_num")]: values.ceph_osd_pg_num?.toString(),
        [getPoolKey("ceph_rbd_clone_copy")]: values.ceph_rbd_clone_copy,
        [getPoolKey("ceph_rbd_du")]: values.ceph_rbd_du,
        [getPoolKey("ceph_user_name")]: values.ceph_user_name,
        [getPoolKey("ceph_rbd_features")]: values.ceph_rbd_features,
        [getPoolKey("ceph_osd_pool_name")]: values.ceph_osd_pool_name,
        ...Object.fromEntries(
          (values.ceph_replicators ?? [])
            .filter(
              ({ project, peerSite }) =>
                project.trim() !== "" && peerSite.trim() !== "",
            )
            .map(({ project, peerSite }) => [
              `${cephReplicatorConfigPrefix}${project.trim()}`,
              peerSite.trim(),
            ]),
        ),
      };
    }
    if (isCephFSDriver(values)) {
      return {
        [getPoolKey("cephfs_cluster_name")]: values.cephfs_cluster_name,
        [getPoolKey("cephfs_create_missing")]: values.cephfs_create_missing,
        [getPoolKey("cephfs_fscache")]: values.cephfs_fscache,
        [getPoolKey("cephfs_osd_pg_num")]: values.cephfs_osd_pg_num?.toString(),
        [getPoolKey("cephfs_path")]: values.cephfs_path,
        [getPoolKey("cephfs_user_name")]: values.cephfs_user_name,
      };
    }
    if (isCephObjectDriver) {
      return {
        [getPoolKey("cephobject_radosgw_endpoint")]:
          values.cephobject_radosgw_endpoint,
        [getPoolKey("cephobject_cluster_name")]: values.cephobject_cluster_name,
        [getPoolKey("cephobject_user_name")]: values.cephobject_user_name,
        [getPoolKey("cephobject_bucket_name_prefix")]:
          values.cephobject_bucket_name_prefix,
      };
    }
    if (isPowerFlexDriver) {
      return {
        [getPoolKey("powerflex_clone_copy")]: values.powerflex_clone_copy,
        [getPoolKey("powerflex_domain")]: values.powerflex_domain,
        [getPoolKey("powerflex_gateway")]: values.powerflex_gateway,
        [getPoolKey("powerflex_gateway_verify")]:
          values.powerflex_gateway_verify,
        [getPoolKey("powerflex_mode")]: values.powerflex_mode,
        [getPoolKey("powerflex_pool")]: values.powerflex_pool,
        [getPoolKey("powerflex_sdt")]: values.powerflex_sdt,
        [getPoolKey("powerflex_user_name")]: values.powerflex_user_name,
        [getPoolKey("powerflex_user_password")]: values.powerflex_user_password,
      };
    }
    if (isPowerStoreDriver) {
      return {
        [getPoolKey("powerstore_gateway")]: values.powerstore_gateway,
        [getPoolKey("powerstore_gateway_verify")]:
          values.powerstore_gateway_verify,
        [getPoolKey("powerstore_mode")]: values.powerstore_mode,
        [getPoolKey("powerstore_user_name")]: values.powerstore_user_name,
        [getPoolKey("powerstore_user_password")]:
          values.powerstore_user_password,
      };
    }
    if (isPureDriver) {
      return {
        [getPoolKey("pure_api_token")]: values.pure_api_token,
        [getPoolKey("pure_gateway")]: values.pure_gateway,
        [getPoolKey("pure_gateway_verify")]: values.pure_gateway_verify,
        [getPoolKey("pure_mode")]: values.pure_mode,
        [getPoolKey("pure_target")]: values.pure_target,
      };
    }
    if (isZFSDriver) {
      return {
        [getPoolKey("zfs_clone_copy")]: values.zfs_clone_copy ?? "",
        [getPoolKey("zfs_export")]: values.zfs_export ?? "",
        [getPoolKey("zfs_pool_name")]: values.zfs_pool_name,
        size: hasValidSize ? values.size : undefined,
      };
    }
    if (isAlletraDriver) {
      return {
        [getPoolKey("alletra_target")]: values.alletra_target,
        [getPoolKey("alletra_wsapi")]: values.alletra_wsapi,
        [getPoolKey("alletra_user_name")]: values.alletra_user_name,
        [getPoolKey("alletra_user_password")]: values.alletra_user_password,
        [getPoolKey("alletra_wsapi_verify")]: values.alletra_wsapi_verify,
        [getPoolKey("alletra_cpg")]: values.alletra_cpg,
        [getPoolKey("alletra_mode")]: values.alletra_mode,
      };
    }
    return {
      size: hasValidSize ? values.size : undefined,
    };
  };

  const excludeMainKeys = new Set([
    "access_entitlements",
    "used_by",
    "etag",
    "status",
    "locations",
    "config",
    "name",
    "description",
    "driver",
    "source",
  ]);
  const missingMainFields = Object.fromEntries(
    Object.entries(values.barePool ?? {}).filter(
      (e) => !excludeMainKeys.has(e[0]),
    ),
  );

  const excludeConfigKeys = new Set(handleConfigKeys);
  const missingConfigFields = Object.fromEntries(
    Object.entries(values.barePool?.config ?? {}).filter(
      ([key]) =>
        !excludeConfigKeys.has(key) &&
        !key.startsWith(cephReplicatorConfigPrefix),
    ),
  );

  return {
    ...missingMainFields,
    name: values.name,
    description: values.description,
    driver: values.driver,
    config: {
      ...missingConfigFields,
      ...getConfig(),
      source: hasSource(values.driver) ? values.source : undefined,
    },
  };
};

const StoragePoolForm: FC<Props> = ({
  formik,
  section,
  setSection,
  version = 0,
}) => {
  const { data: settings } = useSettings();
  const notify = useNotify();

  const updateFormHeight = () => {
    updateMaxHeight("form-contents", "p-bottom-controls");
  };
  useEffect(updateFormHeight, [notify.notification?.message, section]);
  useListener(window, updateFormHeight, "resize", true);

  const getYaml = () => {
    const payload = toStoragePool(formik.values);
    return objectToYaml(payload);
  };

  const supportedStorageDrivers = getSupportedStorageDrivers(settings);
  const isSupportedStorageDriver = supportedStorageDrivers.has(
    formik.values.driver,
  );

  return (
    <Form className="form storage-pool-form" onSubmit={formik.handleSubmit}>
      {/* hidden submit to enable enter key in inputs */}
      <Input type="submit" hidden value="Hidden input" />
      {section !== slugify(YAML_CONFIGURATION) && (
        <StoragePoolFormMenu
          active={section}
          setActive={setSection}
          formik={formik}
          isSupportedStorageDriver={isSupportedStorageDriver}
        />
      )}
      <Row className="form-contents" key={section}>
        <Col size={12}>
          {section === slugify(MAIN_CONFIGURATION) && (
            <StoragePoolFormMain formik={formik} />
          )}
          {section === slugify(CEPH_CONFIGURATION) && (
            <StoragePoolFormCeph formik={formik} />
          )}
          {section === slugify(CEPHFS_CONFIGURATION) && (
            <StoragePoolFormCephFS formik={formik} />
          )}
          {section === slugify(CEPHOBJECT_CONFIGURATION) && (
            <StoragePoolFormCephObject formik={formik} />
          )}
          {section === slugify(POWERFLEX) && (
            <StoragePoolFormPowerflex formik={formik} />
          )}
          {section === slugify(POWERSTORE) && (
            <StoragePoolFormPowerStore formik={formik} />
          )}
          {section === slugify(PURE_STORAGE) && (
            <StoragePoolFormPure formik={formik} />
          )}
          {section === slugify(ZFS_CONFIGURATION) && (
            <StoragePoolFormZFS formik={formik} />
          )}
          {section === slugify(ALLETRA_CONFIGURATION) && (
            <StoragePoolFormAlletra formik={formik} />
          )}
          {section === slugify(YAML_CONFIGURATION) && (
            <YamlForm
              key={`yaml-form-${version}`}
              yaml={getYaml()}
              setYaml={(yaml) => {
                ensureEditMode(formik);
                formik.setFieldValue("yaml", yaml);
              }}
              readOnly={!!formik.values.editRestriction}
              readOnlyMessage={formik.values.editRestriction}
            >
              <Notification severity="information" title="YAML configuration">
                {`${isSupportedStorageDriver ? "" : `The ${formik.values.driver} driver is not fully supported in the web interface. `}This is the YAML representation of the storage pool.`}
                <br />
                <DocLink docPath="/explanation/storage/#storage-pools">
                  Learn more about storage pools
                </DocLink>
              </Notification>
            </YamlForm>
          )}
        </Col>
      </Row>
    </Form>
  );
};

export default StoragePoolForm;
