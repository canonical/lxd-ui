import {
  ActionButton,
  Button,
  failure,
  Notification,
  type NotificationType,
  Row,
  ScrollableContainer,
  SidePanel,
  useToastNotification,
} from "@canonical/react-components";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type FC } from "react";
import usePanelParams from "util/usePanelParams";
import { useFormik } from "formik";
import { queryKeys } from "util/queryKeys";
import { updateClusterLink } from "api/cluster-links";
import type { LxdIdentity } from "types/permissions";
import { updateIdentity } from "api/auth-identities";
import ClusterLinkForm from "pages/cluster/ClusterLinkForm";
import ClusterLinkRichChip from "../ClusterLinkRichChip";
import type { LxdClusterLink } from "types/cluster";
import type { ClusterLinkFormValues } from "types/forms/clusterLink";
import { useEscCallback } from "context/useEscCallback";
import { isBidirectional } from "util/clusterLink";
import ClusterLinkExplanationTooltip from "pages/cluster/ClusterLinkExplanationTooltip";

interface Props {
  identity?: LxdIdentity;
  clusterLink: LxdClusterLink;
}

const EditClusterLinkPanel: FC<Props> = ({ identity, clusterLink }) => {
  const panelParams = usePanelParams();
  const [error, setError] = useState<NotificationType | null>(null);
  const toastNotify = useToastNotification();
  const queryClient = useQueryClient();

  const closePanel = () => {
    panelParams.clear();
    setError(null);
  };

  useEscCallback(() => {
    if (!formik.isSubmitting) {
      closePanel();
    }
  });

  const formik = useFormik<ClusterLinkFormValues>({
    initialValues: {
      name: clusterLink.name,
      description: clusterLink.description,
      authGroups: identity?.groups ?? [],
      isCreating: false,
      initialAuthGroups: identity?.groups ?? [],
      type: clusterLink.type,
    },
    enableReinitialize: true,
    onSubmit: (values) => {
      const payload = {
        ...clusterLink,
        description: values.description,
      };

      if (isBidirectional(clusterLink.type) && !identity) {
        setError(
          failure(
            "Cluster link update failed",
            new Error("Identity not found"),
          ),
        );
        formik.setSubmitting(false);
        return;
      }

      updateClusterLink(clusterLink.name ?? "", JSON.stringify(payload))
        .then(async () => {
          if (isBidirectional(clusterLink.type) && identity) {
            const payloadIdentity = {
              ...identity,
              groups: values.authGroups,
            };
            await updateIdentity(payloadIdentity);
          }
          closePanel();
          toastNotify.success(
            <>
              Cluster link{" "}
              <ClusterLinkRichChip clusterLink={clusterLink.name ?? ""} />{" "}
              saved.
            </>,
          );
        })
        .catch((e) => {
          setError(failure("Cluster link update failed", e));
        })
        .finally(() => {
          formik.setSubmitting(false);
          queryClient.invalidateQueries({
            queryKey: [queryKeys.cluster, queryKeys.links],
          });
          queryClient.invalidateQueries({
            queryKey: [queryKeys.identities],
          });
        });
    },
  });

  return (
    <SidePanel>
      <SidePanel.Header>
        <h2
          className="p-panel__title u-truncate"
          aria-label="Edit cluster link"
        >
          <ClusterLinkExplanationTooltip>
            <span title={`Edit cluster link ${clusterLink.name}`}>
              Edit cluster link
            </span>
          </ClusterLinkExplanationTooltip>
        </h2>
      </SidePanel.Header>
      <Row className="u-no-padding">
        {error && (
          <Notification
            title={error.title}
            severity="negative"
            onDismiss={() => {
              setError(null);
            }}
          >
            {error.message}
          </Notification>
        )}
      </Row>
      <SidePanel.Content className="u-no-padding cluster-link-panel">
        <ScrollableContainer dependencies={[error]} belowIds={["panel-footer"]}>
          <ClusterLinkForm formik={formik} />
        </ScrollableContainer>
      </SidePanel.Content>
      <SidePanel.Footer className="u-align--right">
        <Button
          appearance="base"
          onClick={closePanel}
          className="u-no-margin--bottom"
          disabled={formik.isSubmitting}
        >
          Cancel
        </Button>
        <ActionButton
          appearance="positive"
          loading={formik.isSubmitting}
          onClick={() => void formik.submitForm()}
          className="u-no-margin--bottom"
          disabled={!formik.isValid || formik.isSubmitting}
        >
          Save
        </ActionButton>
      </SidePanel.Footer>
    </SidePanel>
  );
};

export default EditClusterLinkPanel;
