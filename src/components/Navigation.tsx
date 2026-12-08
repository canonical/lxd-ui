import { useEffect, useState, type FC, type MouseEvent } from "react";
import {
  Button,
  Icon,
  isDarkTheme,
  loadTheme,
  SideNavigationItem,
  useListener,
} from "@canonical/react-components";
import { useAuth } from "context/auth";
import classnames from "classnames";
import Logo from "./Logo";
import NavigationProjectSelector from "pages/projects/NavigationProjectSelector";
import {
  capitalizeFirstLetter,
  getElementAbsoluteHeight,
  logoutBearerToken,
  logoutOidc,
} from "util/helpers";
import { ROOT_PATH } from "util/rootPath";
import { useCurrentProject } from "context/useCurrentProject";
import { useMenuCollapsed } from "context/menuCollapsed";
import NavLink from "components/NavLink";
import { useSupportedFeatures } from "context/useSupportedFeatures";
import NavAccordion, { type AccordionNavMenu } from "./NavAccordion";
import { useLocation, type Location } from "react-router-dom";
import { useLoggedInUser } from "context/useLoggedInUser";
import { useSettings } from "context/useSettings";
import { useIsScreenBelow } from "context/useIsScreenBelow";
import { useIsClustered } from "context/useIsClustered";
import { AUTH_METHOD, authIcon } from "util/authentication";
import { unmanagedNetworkDetailRoute } from "util/networks";
import {
  ALL_PROJECTS,
  ALL_STORAGE_POOLS_LIST_URL,
  ALL_NETWORK_ACLS_LIST_URL,
  ALL_NETWORK_IPAM_URL,
  ALL_NETWORKS_LIST_URL,
  getInstancesUrl,
  getOverviewUrl,
} from "util/projects";
import { getReportBugURL } from "util/reportBug";
import DocLink from "components/DocLink";
import AuthenticationTlsStepper from "./AuthenticationTlsStepper";
import DsIcon from "components/DsIcon";

const initialiseOpenNavMenus = (location: Location) => {
  const openPermissions = location.pathname.includes("/permissions/");
  const openStorage = location.pathname.includes("/storage/");
  const openNetwork = location.pathname.includes("/network");
  const openCluster =
    location.pathname.includes("/cluster/") ||
    location.pathname.includes("/placement-groups") ||
    location.pathname.includes("/replicator/");
  const openImages =
    location.pathname.includes("ui/image-registries") ||
    location.pathname.includes("ui/image-registry/") ||
    location.pathname.includes("/local-images");

  const initialOpenMenus: AccordionNavMenu[] = [];
  if (openPermissions) {
    initialOpenMenus.push("permissions");
  }

  if (openStorage) {
    initialOpenMenus.push("storage");
  }

  if (openNetwork) {
    initialOpenMenus.push("networking");
  }

  if (openCluster) {
    initialOpenMenus.push("clustering");
  }

  if (openImages) {
    initialOpenMenus.push("images");
  }

  return initialOpenMenus;
};

const Navigation: FC = () => {
  const { isRestricted, authMethod, isAuthenticated } = useAuth();
  const { menuCollapsed, updateMenuCollapsed } = useMenuCollapsed();
  const {
    project,
    isAllProjects: isAllProjectsFromUrl,
    canViewProject,
    projectName,
    setProjectName,
  } = useCurrentProject();

  const isSmallScreen = useIsScreenBelow();
  const isAllProjects = projectName === ALL_PROJECTS;
  const { hasImageRegistries } = useSupportedFeatures();
  const { loggedInUserName, loggedInUserID } = useLoggedInUser();
  const [scroll, setScroll] = useState(false);
  const location = useLocation();
  const [openNavMenus, setOpenNavMenus] = useState<AccordionNavMenu[]>(() =>
    initialiseOpenNavMenus(location),
  );

  const onGenerate = location.pathname.includes("certificate-generate");
  const onTrustToken = location.pathname.includes("certificate-add");
  const { data: settings } = useSettings();
  const hasOidc = settings?.auth_methods?.includes(AUTH_METHOD.OIDC);
  const isOidc = authMethod === AUTH_METHOD.OIDC;
  const isBearerToken = authMethod === AUTH_METHOD.BEARER;
  const isClustered = useIsClustered();
  const loggedInUserIcon = authIcon(authMethod);

  useEffect(() => {
    const isAllProjects = isAllProjectsFromUrl || !canViewProject;
    if (isAllProjects && projectName !== ALL_PROJECTS) {
      setProjectName(ALL_PROJECTS);
      setOpenNavMenus([]);
      return;
    }

    if (project && project.name !== projectName) {
      setProjectName(project.name);
    }
  }, [project?.name, isAllProjectsFromUrl, projectName]);

  useEffect(() => {
    if (!menuCollapsed) {
      adjustNavigationScrollForOverflow();
      return;
    }

    if (scroll && !menuCollapsed) {
      setScroll(false);
    }
  }, [menuCollapsed, scroll, openNavMenus]);

  useEffect(() => {
    adjustNavigationScrollForOverflow();
  }, [
    openNavMenus,
    isAuthenticated,
    loggedInUserID,
    loggedInUserName,
    authMethod,
  ]);

  const softToggleMenu = () => {
    if (isSmallScreen) {
      updateMenuCollapsed(!menuCollapsed);
    }
  };

  const hardToggleMenu = (e: MouseEvent<HTMLElement>) => {
    updateMenuCollapsed(!menuCollapsed);
    e.stopPropagation();
  };

  const adjustNavigationScrollForOverflow = () => {
    const navHeader = document.querySelector(".l-navigation .p-panel__header");
    const navContent = document.querySelector(
      ".l-navigation .p-panel__content",
    );
    const navBottom = document.querySelector(
      ".l-navigation .sidenav-bottom-container",
    );
    const navHeaderHeight = getElementAbsoluteHeight(navHeader as HTMLElement);
    const navContentHeight = navContent?.scrollHeight ?? 0;
    const navBottomHeight = getElementAbsoluteHeight(navBottom as HTMLElement);

    const totalNavHeight = navHeaderHeight + navContentHeight + navBottomHeight;

    const isNavigationPanelOverflow = totalNavHeight >= window.innerHeight;

    const targetNavContentHeight =
      window.innerHeight - navHeaderHeight - navBottomHeight;

    if (isNavigationPanelOverflow) {
      const style = `height: ${targetNavContentHeight}px`;
      navContent?.setAttribute("style", style);
      setScroll(true);
    } else {
      const style = `height: auto`;
      navContent?.setAttribute("style", style);
      setScroll(false);
    }
  };

  const toggleAccordionNav = (feature: AccordionNavMenu) => {
    if (menuCollapsed) {
      updateMenuCollapsed(false);
    }

    const newOpenMenus = openNavMenus.includes(feature)
      ? openNavMenus.filter((navMenu) => navMenu !== feature)
      : [...openNavMenus, feature];

    setOpenNavMenus(newOpenMenus);
  };

  useListener(window, adjustNavigationScrollForOverflow, "resize", true);

  const getNavTitle = (title: string) => {
    if (isAllProjects) {
      return `Select a project to explore ${title}`;
    }

    return `${capitalizeFirstLetter(title)} (${projectName})`;
  };

  const isDark = isAuthenticated || isDarkTheme(loadTheme());
  const isLight = !isDark;

  return (
    <>
      <header className="l-navigation-bar">
        <div
          className={classnames("p-panel", {
            "is-light": isLight,
            "is-dark": isDark,
          })}
        >
          <div className="p-panel__header">
            <Logo light={isLight} />
            <div className="p-panel__controls">
              <Button
                dense
                className="p-panel__toggle"
                onClick={hardToggleMenu}
              >
                Menu
              </Button>
            </div>
          </div>
        </div>
      </header>
      <nav
        aria-label="main navigation"
        className={classnames("l-navigation", {
          "is-collapsed": menuCollapsed,
          "is-pinned": !menuCollapsed,
          "is-scroll": scroll,
        })}
      >
        <div className="l-navigation__drawer">
          <div
            className={classnames("p-panel", {
              "is-light": isLight,
              "is-dark": isDark,
            })}
          >
            <div className="p-panel__header is-sticky">
              <Logo light={isLight} />
              <div className="p-panel__controls u-hide--medium u-hide--large">
                <Button
                  appearance="base"
                  hasIcon
                  className="u-no-margin"
                  aria-label="close navigation"
                  onClick={hardToggleMenu}
                >
                  <DsIcon icon="close" />
                </Button>
              </div>
            </div>
            <div className="p-panel__content">
              <div
                className={classnames(
                  "p-side-navigation--icons sidenav-top-container",
                  { "is-light": isLight },
                )}
              >
                <ul className="p-side-navigation__list sidenav-top-ul">
                  {isAuthenticated && (
                    <>
                      <li
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        <NavigationProjectSelector
                          key={location.pathname}
                          activeProject={projectName}
                        />
                      </li>
                      <SideNavigationItem>
                        <NavLink
                          to={getOverviewUrl(projectName)}
                          title={`Overview (${projectName})`}
                          onClick={softToggleMenu}
                        >
                          <DsIcon
                            className="is-light p-side-navigation__icon"
                            icon="switcher-dashboard"
                          />{" "}
                          Overview
                        </NavLink>
                      </SideNavigationItem>
                      <SideNavigationItem>
                        <NavLink
                          to={getInstancesUrl(projectName)}
                          title={`Instances (${projectName})`}
                          onClick={softToggleMenu}
                        >
                          <DsIcon
                            className="is-light p-side-navigation__icon"
                            icon="pods"
                          />{" "}
                          Instances
                        </NavLink>
                      </SideNavigationItem>

                      <SideNavigationItem>
                        <NavLink
                          to={`${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/profiles`}
                          title={getNavTitle("profiles")}
                          disabled={isAllProjects}
                          onClick={softToggleMenu}
                        >
                          <DsIcon
                            className="is-light p-side-navigation__icon"
                            icon="repository"
                          />{" "}
                          Profiles
                        </NavLink>
                      </SideNavigationItem>

                      <SideNavigationItem>
                        <NavAccordion
                          baseUrls={[
                            `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/network`,
                            `${ROOT_PATH}/ui/all-projects/network`,
                            unmanagedNetworkDetailRoute,
                          ]}
                          title={
                            isAllProjects
                              ? "Networking"
                              : getNavTitle("networking")
                          }
                          iconName="exposed"
                          label="Networking"
                          onOpen={() => {
                            toggleAccordionNav("networking");
                          }}
                          open={
                            openNavMenus.includes("networking") &&
                            !menuCollapsed
                          }
                        >
                          {[
                            <SideNavigationItem
                              key={`/ui/project/${encodeURIComponent(projectName)}/networks`}
                            >
                              <NavLink
                                to={
                                  isAllProjects
                                    ? ALL_NETWORKS_LIST_URL
                                    : `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/networks`
                                }
                                title={
                                  isAllProjects
                                    ? "Networks"
                                    : `Networks (${projectName})`
                                }
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                                activeUrlMatches={[unmanagedNetworkDetailRoute]}
                                ignoreUrlMatches={[
                                  "network-acl",
                                  "network-acls",
                                  "network-ipam",
                                ]}
                              >
                                Networks
                              </NavLink>
                            </SideNavigationItem>,
                            <SideNavigationItem
                              key={`/ui/project/${encodeURIComponent(projectName)}/network-acls`}
                            >
                              <NavLink
                                to={
                                  isAllProjects
                                    ? ALL_NETWORK_ACLS_LIST_URL
                                    : `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/network-acls`
                                }
                                title={
                                  isAllProjects
                                    ? "ACLs"
                                    : `ACLs (${projectName})`
                                }
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                              >
                                ACLs
                              </NavLink>
                            </SideNavigationItem>,
                            <SideNavigationItem
                              key={`/ui/project/${encodeURIComponent(projectName)}/network-ipam`}
                            >
                              <NavLink
                                to={
                                  isAllProjects
                                    ? ALL_NETWORK_IPAM_URL
                                    : `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/network-ipam`
                                }
                                title={
                                  isAllProjects
                                    ? "IPAM"
                                    : `IPAM (${projectName})`
                                }
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                              >
                                IPAM
                              </NavLink>
                            </SideNavigationItem>,
                          ]}
                        </NavAccordion>
                      </SideNavigationItem>
                      <SideNavigationItem>
                        <NavAccordion
                          baseUrls={[
                            `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/storage`,
                            `${ROOT_PATH}/ui/all-projects/storage`,
                          ]}
                          title={
                            isAllProjects ? "Storage" : getNavTitle("storage")
                          }
                          iconName="storage-pool"
                          label="Storage"
                          onOpen={() => {
                            toggleAccordionNav("storage");
                          }}
                          open={
                            openNavMenus.includes("storage") && !menuCollapsed
                          }
                        >
                          {[
                            <SideNavigationItem
                              key={`/ui/project/${encodeURIComponent(projectName)}/storage/pools`}
                            >
                              <NavLink
                                to={
                                  isAllProjects
                                    ? ALL_STORAGE_POOLS_LIST_URL
                                    : `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/storage/pools`
                                }
                                title="Pools"
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                                ignoreUrlMatches={[
                                  "volumes/custom",
                                  "/bucket/",
                                ]}
                              >
                                Pools
                              </NavLink>
                            </SideNavigationItem>,
                            <SideNavigationItem
                              key={`/ui/project/${encodeURIComponent(projectName)}/storage/volumes`}
                            >
                              <NavLink
                                to={`${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/storage/volumes`}
                                disabled={isAllProjects}
                                title={
                                  isAllProjects
                                    ? getNavTitle("volumes")
                                    : "Volumes"
                                }
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                                activeUrlMatches={["volumes/custom"]}
                              >
                                Volumes
                              </NavLink>
                            </SideNavigationItem>,
                            <SideNavigationItem
                              key={`/ui/project/${encodeURIComponent(projectName)}/storage/buckets`}
                            >
                              <NavLink
                                to={`${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/storage/buckets`}
                                disabled={isAllProjects}
                                title={
                                  isAllProjects
                                    ? getNavTitle("buckets")
                                    : "Buckets"
                                }
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                                activeUrlMatches={["/bucket/"]}
                              >
                                Buckets
                              </NavLink>
                            </SideNavigationItem>,
                            <SideNavigationItem
                              key={`/ui/project/${encodeURIComponent(projectName)}/storage/custom-isos`}
                            >
                              <NavLink
                                to={`${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/storage/custom-isos`}
                                disabled={isAllProjects}
                                title={
                                  isAllProjects
                                    ? getNavTitle("custom ISOs")
                                    : "Custom ISOs"
                                }
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                              >
                                Custom ISOs
                              </NavLink>
                            </SideNavigationItem>,
                          ]}
                        </NavAccordion>
                      </SideNavigationItem>
                      <SideNavigationItem>
                        <NavAccordion
                          baseUrls={[
                            `${ROOT_PATH}/ui/image-registries`,
                            `${ROOT_PATH}/ui/image-registry/`,
                            `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/local-images`,
                          ]}
                          title={getNavTitle("image")}
                          iconName="image"
                          label="Images"
                          onOpen={() => {
                            toggleAccordionNav("images");
                          }}
                          open={
                            openNavMenus.includes("images") && !menuCollapsed
                          }
                          disabled={isAllProjects && !hasImageRegistries}
                        >
                          <NavLink
                            to={`${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/local-images`}
                            title={getNavTitle("local images")}
                            disabled={isAllProjects}
                            onClick={softToggleMenu}
                          >
                            Local images
                          </NavLink>
                          {hasImageRegistries && (
                            <NavLink
                              to={`${ROOT_PATH}/ui/image-registries`}
                              title={getNavTitle("image registries")}
                              activeUrlMatches={["ui/image-registry/"]}
                              onClick={softToggleMenu}
                            >
                              Image registries
                            </NavLink>
                          )}
                        </NavAccordion>
                      </SideNavigationItem>
                      <SideNavigationItem>
                        <NavLink
                          to={`${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/configuration`}
                          title={getNavTitle("configuration")}
                          disabled={isAllProjects}
                          onClick={softToggleMenu}
                        >
                          <DsIcon
                            className="is-light p-side-navigation__icon"
                            icon="switcher-environments"
                          />{" "}
                          Configuration
                        </NavLink>
                      </SideNavigationItem>
                    </>
                  )}
                </ul>
                {isAuthenticated && (
                  <hr
                    className={classnames("navigation-hr", {
                      "is-light": isLight,
                    })}
                  />
                )}
                <ul className="p-side-navigation__list sidenav-top-ul">
                  {isAuthenticated && (
                    <>
                      <SideNavigationItem>
                        <NavAccordion
                          baseUrls={[
                            `${ROOT_PATH}/ui/cluster`,
                            `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/placement-groups`,
                            `${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/replicator/`,
                          ]}
                          title={getNavTitle("clustering")}
                          iconName="cluster-host"
                          label="Clustering"
                          onOpen={() => {
                            toggleAccordionNav("clustering");
                          }}
                          open={
                            openNavMenus.includes("clustering") &&
                            !menuCollapsed
                          }
                        >
                          {[
                            {
                              ...(isClustered ? (
                                <SideNavigationItem key="members">
                                  <NavLink
                                    to={`${ROOT_PATH}/ui/cluster/members`}
                                    title="Members"
                                    onClick={softToggleMenu}
                                    className="accordion-nav-secondary"
                                  >
                                    Members
                                  </NavLink>
                                </SideNavigationItem>
                              ) : (
                                <SideNavigationItem key="server">
                                  <NavLink
                                    to={`${ROOT_PATH}/ui/cluster/server`}
                                    title="Server"
                                    onClick={softToggleMenu}
                                    className="accordion-nav-secondary"
                                  >
                                    Server
                                  </NavLink>
                                </SideNavigationItem>
                              )),
                            },
                            <SideNavigationItem key="groups">
                              <NavLink
                                to={`${ROOT_PATH}/ui/cluster/groups`}
                                title="Cluster groups"
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                              >
                                Cluster groups
                              </NavLink>
                            </SideNavigationItem>,
                            <SideNavigationItem key="links">
                              <NavLink
                                to={`${ROOT_PATH}/ui/cluster/links`}
                                title="Links"
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                              >
                                Links
                              </NavLink>
                            </SideNavigationItem>,
                            <SideNavigationItem key="placement">
                              <NavLink
                                to={`${ROOT_PATH}/ui/project/${encodeURIComponent(projectName)}/placement-groups`}
                                title={`Placement groups (${projectName})`}
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                              >
                                Placement groups
                              </NavLink>
                            </SideNavigationItem>,
                            <SideNavigationItem key="replicators">
                              <NavLink
                                to={`${ROOT_PATH}/ui/cluster/replicators`}
                                title="Replicators"
                                onClick={softToggleMenu}
                                activeUrlMatches={["/replicator/"]}
                                className="accordion-nav-secondary"
                              >
                                Replicators
                              </NavLink>
                            </SideNavigationItem>,
                          ]}
                        </NavAccordion>
                      </SideNavigationItem>
                      <SideNavigationItem>
                        <NavLink
                          to={`${ROOT_PATH}/ui/operations`}
                          title={`Operations (${projectName})`}
                          onClick={softToggleMenu}
                        >
                          <DsIcon
                            className="is-light p-side-navigation__icon"
                            icon="status"
                          />{" "}
                          Operations
                        </NavLink>
                      </SideNavigationItem>
                      {!isRestricted && (
                        <SideNavigationItem>
                          <NavLink
                            to={`${ROOT_PATH}/ui/warnings?status=new`}
                            title="Warnings"
                            onClick={softToggleMenu}
                            activeUrlMatches={[`${ROOT_PATH}/ui/warnings`]}
                          >
                            <DsIcon
                              className="is-light p-side-navigation__icon"
                              icon="warning"
                            />{" "}
                            Warnings
                          </NavLink>
                        </SideNavigationItem>
                      )}
                      <SideNavigationItem>
                        <NavAccordion
                          baseUrls={[`${ROOT_PATH}/ui/permissions`]}
                          title={`Permissions`}
                          iconName="user"
                          label="Permissions"
                          onOpen={() => {
                            toggleAccordionNav("permissions");
                          }}
                          open={
                            openNavMenus.includes("permissions") &&
                            !menuCollapsed
                          }
                        >
                          {[
                            <SideNavigationItem key="/ui/permissions/identities">
                              <NavLink
                                to={`${ROOT_PATH}/ui/permissions/identities?system-identities=hide`}
                                title="Identities"
                                onClick={softToggleMenu}
                                activeUrlMatches={[
                                  `${ROOT_PATH}/ui/permissions/identities`,
                                ]}
                                className="accordion-nav-secondary"
                              >
                                Identities
                              </NavLink>
                            </SideNavigationItem>,
                            <SideNavigationItem key="/ui/permissions/groups">
                              <NavLink
                                to={`${ROOT_PATH}/ui/permissions/groups`}
                                title="Auth groups"
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                              >
                                Auth groups
                              </NavLink>
                            </SideNavigationItem>,
                            <SideNavigationItem key="/ui/permissions/idp-groups">
                              <NavLink
                                to={`${ROOT_PATH}/ui/permissions/idp-groups`}
                                title="Identity provider groups"
                                onClick={softToggleMenu}
                                className="accordion-nav-secondary"
                              >
                                IDP groups
                              </NavLink>
                            </SideNavigationItem>,
                          ]}
                        </NavAccordion>
                      </SideNavigationItem>
                      <SideNavigationItem>
                        <NavLink
                          to={`${ROOT_PATH}/ui/settings`}
                          title="Settings"
                          onClick={softToggleMenu}
                        >
                          <DsIcon
                            className="is-light p-side-navigation__icon"
                            icon="settings"
                          />{" "}
                          Settings
                        </NavLink>
                      </SideNavigationItem>
                    </>
                  )}
                  {!isAuthenticated && (onGenerate || onTrustToken) && (
                    <div
                      className={classnames("login-navigation", {
                        "is-collapsed": menuCollapsed,
                      })}
                    >
                      {hasOidc && !menuCollapsed && (
                        <a
                          className="p-button has-icon sso-login-button"
                          href={`${ROOT_PATH}/oidc/login`}
                        >
                          <DsIcon icon="security" />
                          <span>Log in with SSO instead</span>
                        </a>
                      )}
                      <AuthenticationTlsStepper />
                    </div>
                  )}
                </ul>
              </div>
              <div
                className={classnames(
                  "p-side-navigation--icons sidenav-bottom-container",
                  { "is-light": isLight },
                )}
              >
                <hr
                  className={classnames("navigation-hr", {
                    "is-light": isLight,
                  })}
                />
                <ul
                  className={classnames(
                    "p-side-navigation__list sidenav-bottom-ul",
                    {
                      "authenticated-nav": isAuthenticated,
                    },
                  )}
                >
                  {isAuthenticated && (
                    <SideNavigationItem>
                      <NavLink
                        to={`${ROOT_PATH}/ui/identity`}
                        title={`${loggedInUserName} (${loggedInUserID})`}
                        onClick={softToggleMenu}
                      >
                        {loggedInUserIcon && (
                          <DsIcon
                            className="p-side-navigation__icon is-dark"
                            icon={loggedInUserIcon}
                          />
                        )}
                        <div className="u-truncate">{loggedInUserName}</div>
                      </NavLink>
                    </SideNavigationItem>
                  )}
                  <SideNavigationItem>
                    <DocLink
                      className="p-side-navigation__link"
                      title="Documentation"
                      docPath="/"
                    >
                      <DsIcon
                        className={classnames("p-side-navigation__icon", {
                          "is-light": isAuthenticated,
                        })}
                        icon="book"
                      />
                      Documentation
                    </DocLink>
                  </SideNavigationItem>
                  <SideNavigationItem>
                    <a
                      className="p-side-navigation__link"
                      href="https://discourse.ubuntu.com/c/lxd/126"
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Discussion"
                    >
                      <DsIcon
                        className={classnames("p-side-navigation__icon", {
                          "is-light": isAuthenticated,
                        })}
                        icon="share"
                      />
                      Discussion
                    </a>
                  </SideNavigationItem>
                  <SideNavigationItem>
                    <a
                      className="p-side-navigation__link"
                      href={getReportBugURL()}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Report a bug"
                    >
                      <DsIcon
                        className={classnames("p-side-navigation__icon", {
                          "is-light": isAuthenticated,
                        })}
                        icon="bug"
                      />
                      Report a bug
                    </a>
                  </SideNavigationItem>
                  {(isOidc || isBearerToken) && (
                    <SideNavigationItem>
                      <a
                        className="p-side-navigation__link"
                        title="Log out"
                        onClick={() => {
                          if (isBearerToken) {
                            logoutBearerToken();
                          } else {
                            logoutOidc();
                          }

                          softToggleMenu();
                        }}
                      >
                        <DsIcon
                          className="is-light p-side-navigation__icon p-side-logout"
                          icon="export"
                        />
                        Log out
                      </a>
                    </SideNavigationItem>
                  )}
                </ul>
                <div
                  className={classnames("sidenav-toggle-wrapper", {
                    "authenticated-nav": isAuthenticated,
                    "is-light": isLight,
                  })}
                >
                  <Button
                    appearance="base"
                    aria-label={`${
                      menuCollapsed ? "expand" : "collapse"
                    } main navigation`}
                    hasIcon
                    dense
                    className={classnames(
                      "sidenav-toggle u-no-margin l-navigation-collapse-toggle u-hide--small",
                      { "is-light": isLight },
                    )}
                    onClick={hardToggleMenu}
                  >
                    <Icon
                      name="sidebar-toggle"
                      className={classnames({ "is-light": isLight })}
                    />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
};

export default Navigation;
