import { useEffect, useState, type FC } from "react";
import {
  Button,
  useListener,
  useNotify,
  useToastNotification,
  CustomLayout,
} from "@canonical/react-components";
import { updateProject } from "api/projects";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "util/queryKeys";
import { PROJECT_DETAILS } from "pages/projects/forms/ProjectFormMenu";
import { useFormik } from "formik";
import type { ProjectFormValues } from "types/forms/project";
import * as Yup from "yup";
import type { LxdProject } from "types/project";
import { updateMaxHeight } from "util/updateMaxHeight";
import { getProjectEditValues, getProjectPayload } from "util/projectEdit";
import type { FormikProps } from "formik/dist/types";
import ProjectForm from "pages/projects/forms/ProjectForm";
import ProjectConfigurationHeader from "pages/projects/ProjectConfigurationHeader";
import { useAuth } from "context/auth";
import { useProjectFavorites } from "context/useProjectFavorites";
import FormFooterLayout from "components/forms/FormFooterLayout";
import { useNavigate, useParams } from "react-router-dom";
import { slugify } from "util/slugify";
import FormSubmitBtn from "components/forms/FormSubmitBtn";
import { useProfile } from "context/useProfiles";
import { useProjectEntitlements } from "util/entitlements/projects";
import { ROOT_PATH } from "util/rootPath";
import ProjectRichChip from "pages/projects/ProjectRichChip";
import { validateImageRestriction } from "pages/projects/forms/ImageRestrictionForm";
import { getFormChangeCount } from "util/formChangeCount";
import { ensureEditMode } from "util/editMode";

interface Props {
  project: LxdProject;
}

const EditProject: FC<Props> = ({ project }) => {
  const navigate = useNavigate();
  const { isRestricted } = useAuth();
  const notify = useNotify();
  const toastNotify = useToastNotification();
  const queryClient = useQueryClient();
  const { section } = useParams<{ section?: string }>();
  const { canEditProject } = useProjectEntitlements();
  const { isFavorite, setFavorite, unsetFavorite } = useProjectFavorites();
  const [favoriteDraft, setFavoriteDraft] = useState<boolean | undefined>();
  const currentFavorite = isFavorite(project.name);

  const { data: profile } = useProfile("default", project.name);
  const updateFormHeight = () => {
    updateMaxHeight("form-contents", "p-bottom-controls");
  };
  useEffect(updateFormHeight, [notify.notification?.message, section]);
  useListener(window, updateFormHeight, "resize", true);

  const ProjectSchema = Yup.object().shape({
    name: Yup.string().required(),
    replica_mode: Yup.string().oneOf(["", "leader", "standby"]).optional(),
    replica_cluster: Yup.string().optional(),
  });

  const editRestriction = canEditProject(project)
    ? undefined
    : "You do not have permission to edit this project";
  const initialValues = getProjectEditValues(project, profile, editRestriction);

  const formik: FormikProps<ProjectFormValues> = useFormik({
    initialValues: initialValues,
    validationSchema: ProjectSchema,
    validate: validateImageRestriction,
    enableReinitialize: true,
    onSubmit: (values) => {
      const projectChangeCount = getFormChangeCount(formik);
      if (isRestricted && projectChangeCount > 0) {
        notify.failure(
          "Project update failed",
          new Error("You do not have permission to edit this project."),
        );
        formik.setSubmitting(false);
        return;
      }

      const favoriteToSave =
        favoriteDraft !== currentFavorite ? favoriteDraft : undefined;
      const saveFavorite = () => {
        if (favoriteToSave !== undefined) {
          if (favoriteToSave) {
            setFavorite(project.name);
          } else {
            unsetFavorite(project.name);
          }
        }
        setFavoriteDraft(undefined);
      };

      if (projectChangeCount === 0) {
        if (favoriteToSave === undefined) {
          formik.setSubmitting(false);
          return;
        }
        saveFavorite();
        formik.setFieldValue("readOnly", true);
        formik.setSubmitting(false);
        toastNotify.success("Favorite projects updated.");
        return;
      }

      const projectPayload = getProjectPayload(project, values) as LxdProject;

      projectPayload.etag = project.etag;

      updateProject(projectPayload)
        .then(() => {
          saveFavorite();
          toastNotify.success(
            <>
              Project{" "}
              <ProjectRichChip
                projectName={project.name}
                urlSuffix="/instances"
              />{" "}
              updated.
            </>,
          );
          formik.setFieldValue("readOnly", true);
        })
        .catch((e: Error) => {
          notify.failure("Project update failed", e);
        })
        .finally(() => {
          formik.setSubmitting(false);
          queryClient.invalidateQueries({
            queryKey: [queryKeys.projects],
          });
        });
    },
  });

  const baseUrl = `${ROOT_PATH}/ui/project/${encodeURIComponent(project.name)}/configuration`;
  const favoriteChanged =
    favoriteDraft !== undefined && favoriteDraft !== currentFavorite;

  const setSection = (newSection: string) => {
    if (newSection === PROJECT_DETAILS) {
      navigate(baseUrl);
    } else {
      navigate(`${baseUrl}/${slugify(newSection)}`);
    }
  };

  return (
    <CustomLayout
      header={<ProjectConfigurationHeader project={project} />}
      contentClassName="edit-project"
    >
      <ProjectForm
        formik={formik}
        project={project}
        section={section ?? slugify(PROJECT_DETAILS)}
        updateSection={setSection}
        isEdit={true}
        isFavorite={favoriteDraft ?? currentFavorite}
        onFavoriteChange={(favorite) => {
          setFavoriteDraft(favorite === currentFavorite ? undefined : favorite);
          ensureEditMode(formik);
        }}
      />
      {(!isRestricted || favoriteDraft !== undefined) && (
        <FormFooterLayout>
          {formik.values.readOnly ? null : (
            <>
              <Button
                appearance="base"
                disabled={formik.isSubmitting}
                onClick={async () => {
                  setFavoriteDraft(undefined);
                  await formik.setValues(initialValues);
                }}
              >
                Cancel
              </Button>
              <FormSubmitBtn
                formik={formik}
                baseUrl={baseUrl}
                disabled={
                  !formik.values.name ||
                  (isRestricted && getFormChangeCount(formik) > 0)
                }
                additionalChangeCount={favoriteChanged ? 1 : 0}
              />
            </>
          )}
        </FormFooterLayout>
      )}
    </CustomLayout>
  );
};

export default EditProject;
