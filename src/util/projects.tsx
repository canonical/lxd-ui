import { updateProjectReplicaMode } from "api/projects";
import { waitForOperation } from "api/operations";
import { ALL_INSTANCES_LIST_URL } from "util/instances";
import { pluralize } from "util/helpers";
import { ROOT_PATH } from "util/rootPath";
import { slugify } from "util/slugify";
import type { LxdProject, ProjectReplicaMode } from "types/project";

export const ALL_PROJECTS = "All projects";
export const ALL_PROJECTS_OVERVIEW_PATH = `${ROOT_PATH}/ui/all-projects/overview`;
export const ALL_STORAGE_POOLS_LIST_URL = `${ROOT_PATH}/ui/all-projects/storage/pools`;

export const sortProjectsWithFavorites = <T extends { name: string }>(
  projects: readonly T[],
  favorites: ReadonlySet<string>,
): T[] =>
  [...projects].sort((a, b) => {
    if (a.name === ALL_PROJECTS || b.name === ALL_PROJECTS) {
      return Number(b.name === ALL_PROJECTS) - Number(a.name === ALL_PROJECTS);
    }

    return (
      Number(favorites.has(b.name)) - Number(favorites.has(a.name)) ||
      a.name.localeCompare(b.name)
    );
  });

export const addProjectOrAllProjects = (
  params: URLSearchParams,
  project: string,
): void => {
  if (project === ALL_PROJECTS) {
    params.set("all-projects", "true");
  } else {
    params.set("project", project);
  }
};

export const ALL_NETWORKS_LIST_URL = `${ROOT_PATH}/ui/all-projects/networks`;
export const ALL_NETWORK_ACLS_LIST_URL = `${ROOT_PATH}/ui/all-projects/network-acls`;
export const ALL_NETWORK_IPAM_URL = `${ROOT_PATH}/ui/all-projects/network-ipam`;

export const storageTabs: string[] = [
  "Pools",
  "Volumes",
  "Custom ISOs",
  "Buckets",
];
export const storageTabPaths = storageTabs.map((tab) => slugify(tab));
export const projectSubpages = [
  "instances",
  "profiles",
  "network-acls",
  "network-ipam",
  "networks",
  "local-images",
  "storage",
  "operations",
  "configuration",
  "overview",
];

export const getOverviewUrl = (projectName: string): string => {
  if (projectName === ALL_PROJECTS) {
    return ALL_PROJECTS_OVERVIEW_PATH;
  }
  return `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/overview`;
};

export const getInstancesUrl = (projectName: string): string => {
  if (projectName === ALL_PROJECTS) {
    return ALL_INSTANCES_LIST_URL;
  }
  return `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/instances`;
};

export const getSubpageFromUrl = (url: string): string | undefined => {
  const urlWithoutQuery = url.split("?")[0];
  const normalizedPath = urlWithoutQuery.replace(ROOT_PATH, "");
  const parts = normalizedPath.split("/");

  const subpageIndex = parts[2] === "all-projects" ? 3 : 4;
  const mainSubpage = parts[subpageIndex];
  const tabSubpage = parts[subpageIndex + 1];

  if (mainSubpage === "storage" && storageTabPaths.includes(tabSubpage)) {
    return `${encodeURIComponent(mainSubpage)}/${encodeURIComponent(tabSubpage)}`;
  }

  if (mainSubpage === "network") {
    return "networks";
  }

  if (mainSubpage === "storage") {
    return "storage/pools";
  }

  if (projectSubpages.includes(mainSubpage)) {
    return encodeURIComponent(mainSubpage);
  }

  return undefined;
};

export const getProjectSwitchTarget = (
  url: string,
  projectName: string,
): string => {
  const urlWithoutQuery = url.split("?")[0];

  if (
    urlWithoutQuery.includes("/ui/image-registry/") ||
    urlWithoutQuery.includes("/ui/image-registries")
  ) {
    return `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/instances`;
  }

  const targetSection = getSubpageFromUrl(url) ?? "instances";
  return `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/${targetSection}`;
};

export const getAllProjectsSwitchTarget = (url: string): string => {
  const targetSection = getSubpageFromUrl(url);

  if (targetSection === "overview") {
    return ALL_PROJECTS_OVERVIEW_PATH;
  }

  if (targetSection === "instances") {
    return ALL_INSTANCES_LIST_URL;
  }

  if (targetSection === "storage/pools") {
    return ALL_STORAGE_POOLS_LIST_URL;
  }

  if (targetSection === "networks") {
    return ALL_NETWORKS_LIST_URL;
  }

  if (targetSection === "network-ipam") {
    return ALL_NETWORK_IPAM_URL;
  }

  if (targetSection === "network-acls") {
    return ALL_NETWORK_ACLS_LIST_URL;
  }

  return getOverviewUrl(ALL_PROJECTS);
};

export const isProjectEmpty = (project: LxdProject): boolean => {
  if (!project.used_by) {
    return true;
  }

  const defaultProfile = `/1.0/profiles/default?project=${project.name}`;
  return !project.used_by.some((item) => item !== defaultProfile);
};

export const isProjectWithProfiles = (project?: LxdProject): boolean =>
  project?.config["features.profiles"] === "true";

export const isProjectWithVolumes = (project?: LxdProject): boolean =>
  project?.config["features.storage.volumes"] === "true";

export const isProjectReplicaModeStandby = (project?: LxdProject): boolean =>
  project?.replica_mode === "standby";

export const getInstancesUsedByProject = (project: LxdProject): string[] => {
  if (!project.used_by) {
    return [];
  }

  return project.used_by.filter((item) => item.startsWith("/1.0/instances/"));
};

export const getInstanceCount = (project: LxdProject): string => {
  const count = getInstancesUsedByProject(project).length;
  return `${count} ${pluralize("instance", count)}`;
};

export const updateReplicaMode = async (
  project: string,
  mode: ProjectReplicaMode,
  onSuccess: () => void,
  onFailure: (e: unknown) => void,
  force?: boolean,
) => {
  try {
    const operation = await updateProjectReplicaMode(project, mode, force);
    const operationId = operation?.metadata?.id;
    if (!operationId) {
      onFailure(new Error("Operation id missing"));
      return;
    }
    await waitForOperation(operationId);
    onSuccess();
  } catch (e) {
    onFailure(e as Error);
  }
};

interface CreateRestrictionOptions {
  canCreate: boolean;
  isAllProjects: boolean;
  noPermissionMessage: string;
  selectProjectMessage: string;
}

export const getCreateRestriction = ({
  canCreate,
  isAllProjects,
  noPermissionMessage,
  selectProjectMessage,
}: CreateRestrictionOptions): string => {
  if (isAllProjects) {
    return selectProjectMessage;
  }
  if (!canCreate) {
    return noPermissionMessage;
  }
  return "";
};
