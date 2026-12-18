import type { FC } from "react";
import {
  Button,
  EmptyState,
  List,
  MainTable,
  Row,
  ScrollableTable,
  Spinner,
  TablePagination,
  useNotify,
} from "@canonical/react-components";
import NotificationRow from "components/NotificationRow";
import BaseLayout from "components/BaseLayout";
import ClusterLinkExplanationTooltip from "pages/cluster/ClusterLinkExplanationTooltip";
import { DOC_BASE_PATH } from "context/DOC_BASE_PATH";
import useSortTableData from "util/useSortTableData";
import CreateClusterLinkBtn from "pages/cluster/actions/CreateClusterLinkBtn";
import DeleteClusterLinkBtn from "pages/cluster/actions/DeleteClusterLinkBtn";
import { useIdentities } from "context/useIdentities";
import usePanelParams, { panels } from "util/usePanelParams";
import { capitalizeFirstLetter } from "util/helpers";
import ClusterLinkStatus from "pages/cluster/ClusterLinkStatus";
import EditClusterLinkBtn from "pages/cluster/actions/EditClusterLinksBtn";
import EditClusterLinkPanel from "pages/cluster/panels/EditClusterLinkPanel";
import { useClusterLinks } from "context/useClusterLinks";
import ClusterLinkAddresses from "pages/cluster/ClusterLinkAddresses";
import CreateClusterLink from "pages/cluster/CreateClusterLink";
import { getLinkIdentity, isPendingPublicLink } from "util/clusterLink";
import VerifyClusterLinkBtn from "pages/cluster/actions/VerifyClusterLinkBtn";
import CreateClusterLinkPanel from "pages/cluster/panels/CreateClusterLinkPanel";
import DsIcon from "components/DsIcon";

const ClusterLinkList: FC = () => {
  const notify = useNotify();
  const panelParams = usePanelParams();
  const { data: identities = [] } = useIdentities();
  const { data: clusterLinks = [], error, isLoading } = useClusterLinks();

  if (error) {
    notify.failure("Loading cluster links failed", error);
  }

  const headers = [
    {
      content: "Name",
      sortKey: "name",
    },
    {
      content: "Status",
      className: "status-header",
    },
    {
      content: "Type",
      sortKey: "type",
    },
    {
      content: "Description",
      sortKey: "description",
    },
    {
      content: "Used by",
      sortKey: "usedBy",
      className: "u-align--right",
    },
    {
      content: "Addresses",
    },
    {
      content: "Auth groups",
      sortKey: "groups",
      className: "u-align--right",
    },
    { "aria-label": "Actions", className: "actions" },
  ];

  const rows = clusterLinks.map((clusterLink) => {
    const identity = getLinkIdentity(identities, clusterLink.name);
    const authGroupCount = identity?.groups?.length ?? 0;
    const openEditLinkPanel = () => {
      panelParams.openEditClusterLink(clusterLink.name);
    };

    return {
      key: clusterLink.name,
      className: "u-row",
      columns: [
        {
          content: clusterLink.name,
          title: clusterLink.name,
          className: "u-truncate",
          role: "rowheader",
          "aria-label": "Name",
        },
        {
          content: <ClusterLinkStatus link={clusterLink} />,
          role: "cell",
          "aria-label": "Status",
          className: "u-nowrap",
        },
        {
          content: capitalizeFirstLetter(clusterLink.type.toLowerCase()),
          role: "cell",
          "aria-label": "Type",
        },
        {
          content: clusterLink.description,
          role: "cell",
          "aria-label": "Description",
          className: "description",
          title: clusterLink.description,
        },
        {
          content: clusterLink.used_by?.length ?? 0,
          role: "cell",
          "aria-label": "Used by",
          className: "u-align--right",
        },
        {
          content: <ClusterLinkAddresses clusterLink={clusterLink} />,
          role: "cell",
          "aria-label": "Addresses",
        },
        {
          content: (
            <Button appearance="link" dense onClick={openEditLinkPanel}>
              {authGroupCount}
            </Button>
          ),
          role: "cell",
          "aria-label": "Auth groups",
          className: "u-align--right",
        },
        {
          content: (
            <List
              inline
              className="actions-list u-no-margin--bottom"
              items={[
                ...(isPendingPublicLink(clusterLink)
                  ? [
                      <VerifyClusterLinkBtn
                        clusterLink={clusterLink}
                        key="verify"
                      />,
                    ]
                  : []),
                <EditClusterLinkBtn clusterLink={clusterLink} key="edit" />,
                <DeleteClusterLinkBtn clusterLink={clusterLink} key="delete" />,
              ]}
            />
          ),
          role: "cell",
          "aria-label": "Actions",
          className: "u-align--right actions",
        },
      ],
      sortData: {
        name: clusterLink.name,
        description: clusterLink.description,
        type: clusterLink.type,
        groups: authGroupCount,
      },
    };
  });

  const { rows: sortedRows, updateSort } = useSortTableData({ rows });
  const isEmptyState = clusterLinks.length === 0 && !isLoading;
  const panelIdentity = getLinkIdentity(identities, panelParams.clusterLink);
  const panelLink = clusterLinks.find(
    (link) => link.name === panelParams.clusterLink,
  );

  if (isLoading) {
    return <Spinner className="u-loader" text="Loading cluster links..." />;
  }

  return (
    <>
      <BaseLayout
        title={
          <ClusterLinkExplanationTooltip>
            Cluster links
          </ClusterLinkExplanationTooltip>
        }
        controls={!isEmptyState && <CreateClusterLinkBtn />}
      >
        <NotificationRow />
        <Row>
          {!isEmptyState && (
            <>
              <ScrollableTable
                dependencies={[clusterLinks, notify.notification]}
                tableId="cluster-link-table-id"
                belowIds={["status-bar"]}
              >
                <TablePagination
                  data={sortedRows}
                  id="pagination"
                  itemName="cluster link"
                  className="u-no-margin--top"
                  aria-label="Table pagination control"
                >
                  <MainTable
                    id="cluster-link-table-id"
                    className="cluster-link-table"
                    headers={headers}
                    sortable
                    onUpdateSort={updateSort}
                  />
                </TablePagination>
              </ScrollableTable>
            </>
          )}
          {isEmptyState && (
            <EmptyState
              className="empty-state"
              image={
                <DsIcon icon="applications" className="empty-state-icon" />
              }
              title="No cluster links found"
            >
              <p>There are no cluster links on this server.</p>
              <p>
                <a
                  href={`${DOC_BASE_PATH}/explanation/clustering/`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Learn more about clustering
                  <DsIcon className="external-link-icon" icon="external-link" />
                </a>
              </p>
              <CreateClusterLinkBtn />
            </EmptyState>
          )}
        </Row>
      </BaseLayout>
      <CreateClusterLink />
      {panelParams.panel === panels.editClusterLink && panelLink && (
        <EditClusterLinkPanel
          identity={panelIdentity}
          clusterLink={panelLink}
        />
      )}
      {panelParams.panel === panels.verifyClusterLink &&
        panelLink &&
        isPendingPublicLink(panelLink) && (
          <CreateClusterLinkPanel pendingLink={panelLink} />
        )}
    </>
  );
};

export default ClusterLinkList;
