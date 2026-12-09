import { useEffect, useState, type FC } from "react";
import {
  EmptyState,
  ScrollableTable,
  SearchBox,
  useListener,
  useNotify,
  Spinner,
} from "@canonical/react-components";
import { isoTimeToString } from "util/helpers";
import VolumeSnapshotActions from "./actions/snapshots/VolumeSnapshotActions";
import ItemName from "components/ItemName";
import SelectableMainTable from "components/SelectableMainTable";
import { useCurrentProject } from "context/useCurrentProject";
import SelectedTableNotification from "components/SelectedTableNotification";
import type { LxdStorageVolume } from "types/storage";
import VolumeSnapshotBulkDelete from "./actions/snapshots/VolumeSnapshotBulkDelete";
import VolumeAddSnapshotBtn from "./actions/snapshots/VolumeAddSnapshotBtn";
import VolumeConfigureSnapshotBtn from "./actions/snapshots/VolumeConfigureSnapshotBtn";
import { fetchStorageVolumeSnapshots } from "api/volume-snapshots";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "util/queryKeys";
import { isSnapshotsDisabled } from "util/snapshots";
import { figureCollapsedScreen } from "util/storageVolume";
import useSortTableData from "util/useSortTableData";
import HighlightedSnapshotPagination from "components/HighlightedSnapshotPagination";
import DocLink from "components/DocLink";
import ProjectRichChip from "pages/projects/ProjectRichChip";
import DsIcon from "components/DsIcon";
import { useSupportedFeatures } from "context/useSupportedFeatures";
import { useInstances } from "context/useInstances";
import { getInstanceSnapshotsByVolumeSnapshotUuid } from "util/instanceSnapshots";
import InstanceSnapshotLinkChip from "pages/instances/InstanceSnapshotLinkChip";

interface Props {
  volume: LxdStorageVolume;
}

const StorageVolumeSnapshots: FC<Props> = ({ volume }) => {
  const [query, setQuery] = useState<string>("");
  const [selectedNames, setSelectedNames] = useState<string[]>([]);
  const [processingNames, setProcessingNames] = useState<string[]>([]);
  const [isSmallScreen, setSmallScreen] = useState(figureCollapsedScreen());
  const notify = useNotify();
  const { project, isLoading: isProjectLoading } = useCurrentProject();

  const {
    data: volumeSnapshots,
    error,
    isLoading: isSnapshotsLoading,
  } = useQuery({
    queryKey: [
      queryKeys.storage,
      queryKeys.snapshots,
      volume.pool,
      volume.project,
      volume.type,
      volume.name,
      volume.location,
    ],
    queryFn: async () => fetchStorageVolumeSnapshots(volume),
  });

  const snapshotsDisabled = isSnapshotsDisabled(project);
  const { hasInstanceSnapshotsMultiVolume } = useSupportedFeatures();
  // instance snapshots only include volumes of their own project
  const { data: instances = [], isPending: isInstancesPending } = useInstances(
    volume.project,
    hasInstanceSnapshotsMultiVolume && !!volumeSnapshots?.length,
  );
  const instanceSnapshots = getInstanceSnapshotsByVolumeSnapshotUuid(instances);

  useEffect(() => {
    const validNames = new Set(
      volumeSnapshots?.map((snapshot) => snapshot.name),
    );
    const validSelections = selectedNames.filter((name) =>
      validNames.has(name),
    );
    if (validSelections.length !== selectedNames.length) {
      setSelectedNames(validSelections);
    }
  }, [volumeSnapshots, selectedNames]);

  const filteredSnapshots =
    volumeSnapshots?.filter((item) => {
      if (query) {
        if (!item.name.toLowerCase().includes(query.toLowerCase())) {
          return false;
        }
      }
      return true;
    }) ?? [];

  const hasSnapshots = volumeSnapshots && volumeSnapshots.length > 0;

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
    ...(hasInstanceSnapshotsMultiVolume
      ? [{ content: "Instance snapshot", className: "instance-snapshot" }]
      : []),
    { "aria-label": "Actions", className: "actions" },
  ];

  const rows = filteredSnapshots.map((snapshot) => {
    const actions = (
      <VolumeSnapshotActions volume={volume} snapshot={snapshot} />
    );
    const uuid = snapshot.config["volatile.uuid"];
    const link = uuid ? instanceSnapshots.get(uuid) : undefined;

    return {
      key: snapshot.name,
      className: "u-row",
      name: snapshot.name,
      columns: [
        {
          content: (
            <>
              <div className="u-truncate" title={snapshot.name}>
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
          content: isoTimeToString(snapshot.expires_at ?? ""),
          role: "cell",
          "aria-label": "Expires at",
          className: "expiration",
        },
        ...(hasInstanceSnapshotsMultiVolume
          ? [
              {
                content: isInstancesPending ? (
                  <Spinner />
                ) : link ? (
                  <div className="snapshot-link">
                    <span className="u-truncate" title={link.instance.name}>
                      {link.instance.name} /
                    </span>
                    <InstanceSnapshotLinkChip
                      name={link.snapshot.name}
                      instance={link.instance}
                    />
                  </div>
                ) : (
                  "-"
                ),
                role: "cell",
                "aria-label": "Instance snapshot",
                className: "instance-snapshot",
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

  if (error) {
    notify.failure("Loading storage volume snapshots failed", error);
  }

  if (isSnapshotsLoading || isProjectLoading) {
    return <Spinner className="u-loader" text="Loading..." isMainComponent />;
  } else if (!volumeSnapshots) {
    return <>Loading storage volume snapshots failed</>;
  }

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
              <VolumeConfigureSnapshotBtn
                volume={volume}
                className="u-no-margin--right"
                isDisabled={snapshotsDisabled}
              />
              <VolumeAddSnapshotBtn
                volume={volume}
                className="u-float-right"
                isDisabled={snapshotsDisabled}
              />
            </>
          ) : (
            <div className="p-panel__controls">
              <VolumeSnapshotBulkDelete
                volume={volume}
                snapshotNames={selectedNames}
                onStart={() => {
                  setProcessingNames(selectedNames);
                }}
                onFinish={() => {
                  setProcessingNames([]);
                }}
              />
            </div>
          )}
        </div>
      )}

      {hasSnapshots ? (
        <>
          <ScrollableTable
            dependencies={[filteredSnapshots]}
            tableId="volume-snapshot-table"
            belowIds={["status-bar"]}
          >
            <HighlightedSnapshotPagination
              rows={sortedRows}
              description={
                selectedNames.length > 0 && (
                  <SelectedTableNotification
                    totalCount={volumeSnapshots.length ?? 0}
                    itemName="snapshot"
                    parentName="volume"
                    selectedNames={selectedNames}
                    setSelectedNames={setSelectedNames}
                    filteredNames={filteredSnapshots.map((item) => item.name)}
                  />
                )
              }
            >
              <SelectableMainTable
                id="volume-snapshot-table"
                className="volume-snapshot-table"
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
              "There are no snapshots for this volume."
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
          <VolumeConfigureSnapshotBtn
            volume={volume}
            isDisabled={snapshotsDisabled}
          />
          <VolumeAddSnapshotBtn
            volume={volume}
            className="empty-state-button"
            isDisabled={snapshotsDisabled}
          />
        </EmptyState>
      )}
    </div>
  );
};

export default StorageVolumeSnapshots;
