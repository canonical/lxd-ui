import { useEffect, useRef, useState, type FC } from "react";
import { Button, SearchBox } from "@canonical/react-components";
import { Link, useLocation } from "react-router-dom";
import classnames from "classnames";
import DsIcon from "components/DsIcon";
import { useProjectFavorites } from "context/useProjectFavorites";
import type { LxdProject } from "types/project";
import {
  getAllProjectsSwitchTarget,
  getInstanceCount,
  getInstancesUsedByProject,
  getProjectSwitchTarget,
  sortProjectsWithFavorites,
} from "util/projects";
import { pluralize } from "util/helpers";

interface Props {
  projects: LxdProject[];
  onSelect: () => void;
}

const NavigationProjectSelectorList: FC<Props> = ({
  projects,
  onSelect,
}): React.JSX.Element => {
  const location = useLocation();
  const [query, setQuery] = useState("");
  const { favorites, isFavorite, toggleFavorite } = useProjectFavorites();
  const listRef = useRef<HTMLDivElement>(null);
  const scrollPosition = useRef(0);
  const favoriteToggled = useRef(false);
  const focusedToggle = useRef<HTMLButtonElement | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const hasFocusedSearch = useRef(false);
  const hasSearch = projects.length >= 5;
  const instanceCount = projects.reduce(
    (total, project) => total + getInstancesUsedByProject(project).length,
    0,
  );

  useEffect(() => {
    if (listRef.current) {
      // Reattaching the contextual menu's portal resets the browser's scroll offset.
      listRef.current.scrollTop = scrollPosition.current;
      scrollPosition.current = listRef.current.scrollTop;
    }

    if (favoriteToggled.current) {
      focusedToggle.current?.focus({ preventScroll: true });
      favoriteToggled.current = false;
      focusedToggle.current = null;
      return;
    }

    const input = searchRef.current;
    if (!input) {
      hasFocusedSearch.current = false;
      return;
    }

    // Repositioning can reattach the portal and lose focus to the body.
    // Restore it without stealing focus from another control.
    if (!hasFocusedSearch.current || document.activeElement === document.body) {
      input.focus({ preventScroll: true });
      hasFocusedSearch.current = true;
    }
  });

  return (
    <>
      {hasSearch && (
        <SearchBox
          id="searchProjectSelector"
          className="project-search u-no-margin--bottom"
          ref={searchRef}
          autocomplete="off"
          name="query"
          label="Search projects"
          placeholder="Search"
          value={query}
          onChange={setQuery}
        />
      )}
      <div
        className="projects"
        ref={listRef}
        onScroll={(event) => {
          scrollPosition.current = event.currentTarget.scrollTop;
        }}
      >
        <div className="project-row all-projects">
          <span
            className="favorite-slot"
            title="All projects cannot be unstarred"
          >
            <DsIcon icon="starred" />
          </span>
          <Link
            to={getAllProjectsSwitchTarget(location.pathname)}
            className="p-contextual-menu__link link"
            onClick={onSelect}
          >
            <div className="project-summary">
              <div className="u-truncate name">All projects</div>
              <div className="p-text--x-small u-no-margin--bottom count">
                {instanceCount} {pluralize("instance", instanceCount)}
              </div>
            </div>
          </Link>
        </div>
        {sortProjectsWithFavorites(projects, favorites)
          .filter((project) => {
            if (!query) {
              return true;
            }
            const q = query.toLowerCase();
            if (project.name.toLowerCase().includes(q)) {
              return true;
            }
            if (project.description.toLowerCase().includes(q)) {
              return true;
            }
            return false;
          })
          .map((project) => (
            <div key={project.name} className="project-row">
              <Button
                type="button"
                appearance="base"
                className={classnames(
                  "favorite-slot favorite-toggle u-no-margin--bottom u-no-margin--right",
                  {
                    "is-favorite": isFavorite(project.name),
                  },
                )}
                aria-pressed={isFavorite(project.name)}
                aria-label={
                  isFavorite(project.name)
                    ? `Remove ${project.name} from favorites`
                    : `Add ${project.name} to favorites`
                }
                title={
                  isFavorite(project.name)
                    ? `Remove ${project.name} from favorites`
                    : `Add ${project.name} to favorites`
                }
                onClick={(event) => {
                  event.stopPropagation();
                  scrollPosition.current = listRef.current?.scrollTop ?? 0;
                  favoriteToggled.current = true;
                  focusedToggle.current =
                    document.activeElement === event.currentTarget
                      ? event.currentTarget
                      : null;
                  toggleFavorite(project.name);
                }}
              >
                <DsIcon
                  icon={isFavorite(project.name) ? "starred" : "starred-off"}
                />
              </Button>
              <Link
                to={getProjectSwitchTarget(location.pathname, project.name)}
                className="p-contextual-menu__link link"
                onClick={onSelect}
              >
                <div className="project-summary">
                  <div title={project.name} className="u-truncate name">
                    {project.name}
                  </div>
                  <div className="p-text--x-small u-no-margin--bottom count">
                    {getInstanceCount(project)}
                  </div>
                </div>
                <div
                  className="p-text--x-small u-no-margin--bottom u-truncate description"
                  title={project.description}
                >
                  {project.description || "-"}
                </div>
              </Link>
            </div>
          ))}
      </div>
    </>
  );
};

export default NavigationProjectSelectorList;
