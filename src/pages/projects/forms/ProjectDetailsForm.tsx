import type { FC } from "react";
import {
  CheckboxInput,
  Col,
  Input,
  Label,
  Row,
  Tooltip,
  OutputField,
} from "@canonical/react-components";
import type { FormikProps } from "formik/dist/types";
import { getProjectKey } from "util/projectConfigFields";
import { isProjectEmpty } from "util/projects";
import type { LxdProject } from "types/project";
import AutoExpandingTextArea from "components/AutoExpandingTextArea";
import ScrollableForm from "components/ScrollableForm";
import type { LxdConfigPair } from "types/config";
import { ensureEditMode } from "util/editMode";
import StoragePoolSelector from "pages/storage/StoragePoolSelector";
import NetworkSelector from "./NetworkSelector";
import { useNetworks } from "context/useNetworks";
import type { ProjectDetailsFormValues } from "types/forms/project";
import ProfileRichChip from "pages/profiles/ProfileRichChip";
import StoragePoolExplanationTooltip from "pages/storage/StoragePoolExplanationTooltip";
import NetworkExplanationTooltip from "pages/networks/NetworkExplanationTooltip";
import DsIcon from "components/DsIcon";

export const projectDetailPayload = (
  values: ProjectDetailsFormValues,
): Partial<LxdProject> => {
  return {
    name: values.name,
    description: values.description,
  };
};

export const projectDetailRestrictionPayload = (
  values: ProjectDetailsFormValues,
): LxdConfigPair => {
  const boolToPayload = (value?: boolean) => {
    if (value === undefined) {
      return undefined;
    }
    return value ? "true" : "false";
  };

  return {
    [getProjectKey("restricted")]: boolToPayload(values.restricted),
    [getProjectKey("features_images")]: boolToPayload(values.features_images),
    [getProjectKey("features_profiles")]: boolToPayload(
      values.features_profiles,
    ),
    [getProjectKey("features_networks")]: boolToPayload(
      values.features_networks,
    ),
    [getProjectKey("features_networks_zones")]: boolToPayload(
      values.features_networks_zones,
    ),
    [getProjectKey("features_storage_buckets")]: boolToPayload(
      values.features_storage_buckets,
    ),
    [getProjectKey("features_storage_volumes")]: boolToPayload(
      values.features_storage_volumes,
    ),
  };
};

interface Props {
  formik: FormikProps<ProjectDetailsFormValues>;
  project?: LxdProject;
  isEdit: boolean;
  isFavorite: boolean;
  onFavoriteChange: (favorite: boolean) => void;
}

const ProjectDetailsForm: FC<Props> = ({
  formik,
  project,
  isEdit,
  isFavorite,
  onFavoriteChange,
}) => {
  const { data: networks = [] } = useNetworks(project?.name || "default");
  const managedNetworks = networks.filter((network) => network.managed);
  const isDefaultProject = formik.values.name === "default";
  const isNonEmpty = project ? !isProjectEmpty(project) : false;
  const hadFeaturesNetworkZones =
    project?.config["features.networks.zones"] === "true";
  const hasNoProfiles = !formik.values.features_profiles;
  const hasIsolatedNetworks = formik.values.features_networks;

  return (
    <ScrollableForm>
      <Row>
        <Col size={12}>
          {isEdit ? (
            <OutputField
              id="name"
              label="Project name"
              value={formik.values.name}
              help={
                !isDefaultProject
                  ? "Click the name in the header to rename the project."
                  : "Default project cannot be renamed."
              }
            />
          ) : (
            <Input
              id="name"
              name="name"
              type="text"
              label="Project name"
              placeholder="Enter name"
              onBlur={formik.handleBlur}
              onChange={formik.handleChange}
              value={formik.values.name}
              error={formik.touched.name ? formik.errors.name : null}
              required
            />
          )}

          <CheckboxInput
            id="favorite"
            name="favorite"
            label="Include in my favorite projects"
            checked={isFavorite}
            disabled={isEdit && formik.isSubmitting}
            onChange={(event) => {
              onFavoriteChange(event.currentTarget.checked);
            }}
          />

          <AutoExpandingTextArea
            id="description"
            name="description"
            label="Description"
            placeholder="Enter description"
            onBlur={formik.handleBlur}
            onChange={(e) => {
              ensureEditMode(formik);
              formik.handleChange(e);
            }}
            value={formik.values.description}
            disabled={!!formik.values.editRestriction}
            title={formik.values.editRestriction}
          />
          {isEdit ? (
            <>
              <Label forId="default_instance_storage_pool">
                <StoragePoolExplanationTooltip>
                  Default instance storage pool
                </StoragePoolExplanationTooltip>
              </Label>
              <OutputField
                id="default_instance_storage_pool"
                label=""
                value={formik.values.default_instance_storage_pool}
                help={
                  <>
                    Edit the storage pool in the{" "}
                    <ProfileRichChip
                      profileName="default"
                      projectName={project?.name ?? ""}
                    />{" "}
                    {" profile"}
                  </>
                }
              />
            </>
          ) : (
            <StoragePoolSelector
              value={formik.values.default_instance_storage_pool}
              setValue={(value) =>
                void formik.setFieldValue(
                  "default_instance_storage_pool",
                  value,
                )
              }
              selectProps={{
                label: (
                  <StoragePoolExplanationTooltip>
                    Default instance storage pool
                  </StoragePoolExplanationTooltip>
                ),
                disabled: !formik.values.features_profiles,
              }}
            />
          )}

          {isEdit ? (
            <>
              <Label forId="default_instance_network">
                <NetworkExplanationTooltip>
                  Default instance network
                </NetworkExplanationTooltip>
              </Label>
              <OutputField
                id="default_instance_network"
                label=""
                value={formik.values.default_project_network}
                help={
                  <>
                    Configure networks in the{" "}
                    <ProfileRichChip
                      profileName="default"
                      projectName={project?.name ?? ""}
                    />{" "}
                    profile
                  </>
                }
              />
            </>
          ) : (
            <NetworkSelector
              value={formik.values.default_project_network}
              setValue={(value) =>
                void formik.setFieldValue("default_project_network", value)
              }
              hasNoneOption
              label={
                <NetworkExplanationTooltip>
                  Default instance network
                </NetworkExplanationTooltip>
              }
              disabled={hasNoProfiles || hasIsolatedNetworks}
              networkList={managedNetworks}
            />
          )}
          <div
            title={
              formik.values.editRestriction ??
              (isDefaultProject
                ? "Custom features are immutable on the default project"
                : "")
            }
          >
            Isolate the following features:
            {!isDefaultProject && (
              <>
                {" "}
                <Tooltip message="Unselected features will be shared with the default project">
                  <DsIcon icon="information" />
                </Tooltip>
              </>
            )}
            <CheckboxInput
              id="features_images"
              name="features_images"
              label="Images"
              onChange={() => {
                ensureEditMode(formik);
                formik.setFieldValue(
                  "features_images",
                  !formik.values.features_images,
                );
              }}
              checked={formik.values.features_images}
              disabled={
                !!formik.values.editRestriction ||
                isDefaultProject ||
                isNonEmpty
              }
            />
            <CheckboxInput
              id="features_profiles"
              name="features_profiles"
              label="Profiles"
              onChange={() => {
                ensureEditMode(formik);
                const newValue = !formik.values.features_profiles;
                formik.setFieldValue("features_profiles", newValue);
                if (!newValue) {
                  formik.setFieldValue("restricted", false);
                }
              }}
              checked={formik.values.features_profiles}
              disabled={
                !!formik.values.editRestriction ||
                isDefaultProject ||
                isNonEmpty
              }
            />
            <CheckboxInput
              id="features_networks"
              name="features_networks"
              label="Networks"
              onChange={() => {
                ensureEditMode(formik);
                formik.setFieldValue(
                  "features_networks",
                  !formik.values.features_networks,
                );
                const featuresNetworks = !formik.values.features_networks;
                formik.setFieldValue("features_networks", featuresNetworks);
                if (featuresNetworks && !isEdit) {
                  formik.setFieldValue("default_project_network", "none");
                }
              }}
              checked={formik.values.features_networks}
              disabled={
                !!formik.values.editRestriction ||
                isDefaultProject ||
                isNonEmpty
              }
            />
            <CheckboxInput
              id="features_networks_zones"
              name="features_networks_zones"
              label="Network zones"
              onChange={() => {
                ensureEditMode(formik);
                formik.setFieldValue(
                  "features_networks_zones",
                  !formik.values.features_networks_zones,
                );
              }}
              checked={formik.values.features_networks_zones}
              disabled={
                !!formik.values.editRestriction ||
                isDefaultProject ||
                (isNonEmpty && hadFeaturesNetworkZones)
              }
            />
            <CheckboxInput
              id="features_storage_buckets"
              name="features_storage_buckets"
              label="Storage buckets"
              onChange={() => {
                ensureEditMode(formik);
                formik.setFieldValue(
                  "features_storage_buckets",
                  !formik.values.features_storage_buckets,
                );
              }}
              checked={formik.values.features_storage_buckets}
              disabled={
                !!formik.values.editRestriction ||
                isDefaultProject ||
                isNonEmpty
              }
            />
            <CheckboxInput
              id="features_storage_volumes"
              name="features_storage_volumes"
              label="Storage volumes"
              onChange={() => {
                ensureEditMode(formik);
                formik.setFieldValue(
                  "features_storage_volumes",
                  !formik.values.features_storage_volumes,
                );
              }}
              checked={formik.values.features_storage_volumes}
              disabled={
                !!formik.values.editRestriction ||
                isDefaultProject ||
                isNonEmpty
              }
            />
          </div>

          <hr />
          <div title={formik.values.editRestriction}>
            <CheckboxInput
              id="custom_restrictions"
              name="custom_restrictions"
              label={
                <>
                  Allow custom restrictions on a project level
                  <Tooltip
                    className="checkbox-label-tooltip"
                    message={`Custom restrictions are only available${"\n"}to projects with isolated profiles`}
                  >
                    <DsIcon icon="information" />
                  </Tooltip>
                </>
              }
              onChange={() => {
                ensureEditMode(formik);
                formik.setFieldValue("restricted", !formik.values.restricted);
              }}
              checked={formik.values.restricted}
              disabled={
                !!formik.values.editRestriction ||
                formik.values.features_profiles === false
              }
            />
          </div>
        </Col>
      </Row>
    </ScrollableForm>
  );
};

export default ProjectDetailsForm;
