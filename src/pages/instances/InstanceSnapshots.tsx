import { useEffect, useState, type ReactNode } from "react";
import {
  EmptyState,
  ScrollableTable,
  SearchBox,
  Spinner,
  useListener,
  useNotify,
  useToastNotification,
  type NotificationAction,
} from "@canonical/react-components";
import { isoTimeToString } from "util/helpers";
import type { LxdInstance } from "types/instance";
import InstanceSnapshotActions from "./actions/snapshots/InstanceSnapshotActions";
import ItemName from "components/ItemName";
import SelectableMainTable from "components/SelectableMainTable";
import InstanceSnapshotBulkDelete from "pages/instances/actions/snapshots/InstanceSnapshotBulkDelete";
import { useCurrentProject } from "context/useCurrentProject";
import SelectedTableNotification from "components/SelectedTableNotification";
import InstanceConfigureSnapshotsBtn from "./actions/snapshots/InstanceConfigureSnapshotsBtn";
import InstanceAddSnapshotBtn from "./actions/snapshots/InstanceAddSnapshotBtn";
import { isSnapshotsDisabled } from "util/snapshots";
import useSortTableData from "util/useSortTableData";
import HighlightedSnapshotPagination from "components/HighlightedSnapshotPagination";
import NotificationRow from "components/NotificationRow";
import DocLink from "components/DocLink";
import ProjectRichChip from "pages/projects/ProjectRichChip";
import DsIcon from "components/DsIcon";
import { useSupportedFeatures } from "context/useSupportedFeatures";
import { useLoadVolumes } from "context/useVolumes";
import {
  getCustomVolumeSnapshotDevices,
  getCustomVolumeSnapshotLinks,
  getVolumeSnapshotsByUuid,
} from "util/instanceSnapshots";
import CustomVolumeSnapshotLinks from "./CustomVolumeSnapshotLinks";

const collapsedViewMaxWidth = 1250;
export const figureCollapsedScreen = (): boolean =>
  window.innerWidth <= collapsedViewMaxWidth;

interface Props {
  instance: LxdInstance;
}

const InstanceSnapshots = (props: Props) => {
  const { instance } = props;
  const [query, setQuery] = useState<string>("");
  const notify = useNotify();
  const toastNotify = useToastNotification();
  const [selectedNames, setSelectedNames] = useState<string[]>([]);
  const [processingNames, setProcessingNames] = useState<string[]>([]);
  const [isSmallScreen, setSmallScreen] = useState(figureCollapsedScreen());
  const { project } = useCurrentProject();
  const snapshotsDisabled = isSnapshotsDisabled(project);
  const { hasInstanceSnapshotsMultiVolume } = useSupportedFeatures();
  const hasCustomVolumeSnapshots =
    hasInstanceSnapshotsMultiVolume &&
    !!instance.snapshots?.some(
      (snapshot) => getCustomVolumeSnapshotDevices(snapshot).length > 0,
    );
  const { data: volumes = [], isLoading: isVolumesLoading } = useLoadVolumes(
    instance.project,
    { enabled: hasCustomVolumeSnapshots },
  );
  const volumeSnapshots = getVolumeSnapshotsByUuid(volumes);

  const onSuccess = (message: ReactNode, actions?: NotificationAction[]) => {
    toastNotify.success(message, actions);
  };

  const onFailure = (
    title: string,
    e: unknown,
    message?: ReactNode,
    actions?: NotificationAction[],
  ) => {
    notify.failure(title, e, message, actions);
  };

  useEffect(() => {
    const validNames = new Set(
      instance.snapshots?.map((snapshot) => snapshot.name),
    );
    const validSelections = selectedNames.filter((name) =>
      validNames.has(name),
    );
    if (validSelections.length !== selectedNames.length) {
      setSelectedNames(validSelections);
    }
  }, [instance.snapshots]);

  const filteredSnapshots =
    instance.snapshots?.filter((item) => {
      if (query) {
        if (!item.name.toLowerCase().includes(query.toLowerCase())) {
          return false;
        }
      }
      return true;
    }) ?? [];

  const hasSnapshots = instance.snapshots && instance.snapshots.length > 0;

  const headers = [
    {
      content: isSmallScreen ? (
        <>
          Name
          <br />
          <div className="header-second-row">Date created</div>
        </>
      ) : (
        "Name"
      ),
      sortKey: isSmallScreen ? "created_at" : "name",
      className: "name",
    },
    ...(isSmallScreen
      ? []
      : [
          {
            content: "Date created",
            sortKey: "created_at",
            className: "created",
          },
        ]),
    {
      content: "Expiration date",
      sortKey: "expires_at",
      className: "expiration",
    },
    { content: "Stateful", sortKey: "stateful", className: "stateful" },
    ...(hasInstanceSnapshotsMultiVolume
      ? [
          {
            content: "Custom disk snapshots",
            className: "custom-disk-snapshots",
          },
        ]
      : []),
    { "aria-label": "Actions", className: "actions" },
  ];

  const rows = filteredSnapshots.map((snapshot) => {
    const actions = (
      <InstanceSnapshotActions
        instance={instance}
        snapshot={snapshot}
        onSuccess={onSuccess}
        onFailure={onFailure}
      />
    );

    return {
      key: snapshot.name,
      className: "u-row",
      name: snapshot.name,
      columns: [
        {
          content: (
            <>
              <div className="u-truncate" title={`Snapshot ${snapshot.name}`}>
                <ItemName item={snapshot} />
              </div>
              {isSmallScreen && (
                <div className="u-text--muted">
                  {isoTimeToString(snapshot.created_at)}
                </div>
              )}
            </>
          ),
          role: "rowheader",
          "aria-label": "Name",
          className: "name",
        },
        ...(isSmallScreen
          ? []
          : [
              {
                content: isoTimeToString(snapshot.created_at),
                role: "cell",
                "aria-label": "Created at",
                className: "created",
              },
            ]),
        {
          content: isoTimeToString(snapshot.expires_at),
          role: "cell",
          "aria-label": "Expires at",
          className: "expiration",
        },
        {
          content: snapshot.stateful ? "Yes" : "No",
          role: "cell",
          "aria-label": "Stateful",
          className: "stateful",
        },
        ...(hasInstanceSnapshotsMultiVolume
          ? [
              {
                content:
                  isVolumesLoading &&
                  getCustomVolumeSnapshotDevices(snapshot).length > 0 ? (
                    <Spinner />
                  ) : (
                    <CustomVolumeSnapshotLinks
                      links={getCustomVolumeSnapshotLinks(
                        snapshot,
                        volumeSnapshots,
                      )}
                    />
                  ),
                role: "cell",
                "aria-label": "Custom disk snapshots",
                className: "custom-disk-snapshots",
              },
            ]
          : []),
        {
          content: actions,
          role: "cell",
          "aria-label": "Actions",
          className: "u-align--right actions",
        },
      ],
      sortData: {
        name: snapshot.name.toLowerCase(),
        created_at: snapshot.created_at,
        expires_at: snapshot.expires_at,
        stateful: snapshot.stateful,
      },
    };
  });

  const { rows: sortedRows, updateSort } = useSortTableData({
    rows,
    defaultSort: "created_at",
    defaultSortDirection: "descending",
  });

  const resize = () => {
    setSmallScreen(figureCollapsedScreen());
  };
  useListener(window, resize, "resize", true);

  return (
    <div className="snapshot-list">
      {hasSnapshots && (
        <div className="upper-controls-bar">
          {selectedNames.length === 0 ? (
            <>
              <div className="search-box-wrapper">
                <SearchBox
                  name="search-snapshot"
                  className="search-box margin-right--large"
                  type="text"
                  onChange={(value) => {
                    setQuery(value);
                  }}
                  placeholder="Search for snapshots"
                  value={query}
                  aria-label="Search for snapshots"
                />
              </div>
              <InstanceConfigureSnapshotsBtn
                instance={instance}
                className="u-no-margin--right"
                onFailure={onFailure}
                onSuccess={onSuccess}
                isDisabled={snapshotsDisabled}
              />
              <InstanceAddSnapshotBtn
                instance={instance}
                onSuccess={onSuccess}
                onFailure={onFailure}
                className="u-float-right"
                isDisabled={snapshotsDisabled}
              />
            </>
          ) : (
            <div className="p-panel__controls">
              <InstanceSnapshotBulkDelete
                instance={instance}
                snapshotNames={selectedNames}
                onStart={() => {
                  setProcessingNames(selectedNames);
                }}
                onFinish={() => {
                  setProcessingNames([]);
                }}
                onSuccess={onSuccess}
                onFailure={onFailure}
              />
            </div>
          )}
        </div>
      )}
      <NotificationRow />
      {hasSnapshots ? (
        <>
          <ScrollableTable
            dependencies={[filteredSnapshots, notify.notification]}
            tableId="instance-snapshot-table"
            belowIds={["status-bar"]}
          >
            <HighlightedSnapshotPagination
              rows={sortedRows}
              description={
                selectedNames.length > 0 && (
                  <SelectedTableNotification
                    totalCount={instance.snapshots?.length ?? 0}
                    itemName="snapshot"
                    parentName="instance"
                    selectedNames={selectedNames}
                    setSelectedNames={setSelectedNames}
                    filteredNames={filteredSnapshots.map((item) => item.name)}
                  />
                )
              }
            >
              <SelectableMainTable
                id="instance-snapshot-table"
                className="instance-snapshot-table"
                headers={headers}
                rows={sortedRows}
                responsive
                sortable
                emptyStateMsg="No snapshot found matching this search"
                itemName="snapshot"
                parentName="instance"
                selectedNames={selectedNames}
                setSelectedNames={setSelectedNames}
                disabledNames={processingNames}
                filteredNames={filteredSnapshots.map(
                  (snapshot) => snapshot.name,
                )}
                onUpdateSort={updateSort}
                defaultSort="created_at"
                defaultSortDirection="descending"
              />
            </HighlightedSnapshotPagination>
          </ScrollableTable>
        </>
      ) : (
        <EmptyState
          className="empty-state"
          image={<DsIcon icon="snapshot" className="empty-state-icon" />}
          title="No snapshots found"
        >
          <p>
            {project && snapshotsDisabled ? (
              <>
                Snapshots are disabled for project{" "}
                <ProjectRichChip
                  projectName={project.name}
                  urlSuffix="/configuration"
                />
                .
              </>
            ) : (
              "There are no snapshots of this instance."
            )}
          </p>
          <p>
            <DocLink
              docPath="/howto/storage_backup_volume/#storage-backup-snapshots"
              hasExternalIcon
            >
              Learn more about snapshots
            </DocLink>
          </p>
          <InstanceConfigureSnapshotsBtn
            instance={instance}
            onFailure={onFailure}
            onSuccess={onSuccess}
            isDisabled={snapshotsDisabled}
          />
          <InstanceAddSnapshotBtn
            instance={instance}
            onSuccess={onSuccess}
            onFailure={onFailure}
            className="empty-state-button"
            isDisabled={snapshotsDisabled}
          />
        </EmptyState>
      )}
    </div>
  );
};

export default InstanceSnapshots;
