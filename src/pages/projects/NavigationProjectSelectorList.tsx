import { useLayoutEffect, useRef, useState, type FC } from "react";
import { Button, SearchBox } from "@canonical/react-components";
import { Link, useLocation } from "react-router-dom";
import classnames from "classnames";
import DsIcon from "components/DsIcon";
import { useSharedProjectFavorites } from "context/useProjectFavorites";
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
  const { favorites, isFavorite, toggleFavorite } = useSharedProjectFavorites();
  const listRef = useRef<HTMLDivElement>(null);
  const scrollPosition = useRef<number | null>(null);
  const focusedToggle = useRef<HTMLButtonElement | null>(null);
  const instanceCount = projects.reduce(
    (total, project) => total + getInstancesUsedByProject(project).length,
    0,
  );

  useLayoutEffect(() => {
    if (listRef.current && scrollPosition.current !== null) {
      focusedToggle.current?.focus({ preventScroll: true });
      listRef.current.scrollTop = scrollPosition.current;
      scrollPosition.current = null;
      focusedToggle.current = null;
    }
  }, [favorites]);

  return (
    <>
      {projects.length >= 5 && (
        <SearchBox
          id="searchProjectSelector"
          className="project-search u-no-margin--bottom"
          autoFocus
          autocomplete="off"
          name="query"
          placeholder="Search"
          value={query}
          onChange={setQuery}
        />
      )}
      <div className="projects" ref={listRef}>
        <div
          className="project-row all-projects"
          title="All projects cannot be unstarred"
        >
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
                    ? "Remove from favorites"
                    : "Add to favorites"
                }
                title={
                  isFavorite(project.name)
                    ? "Remove from favorites"
                    : "Add to favorites"
                }
                onClick={(event) => {
                  event.stopPropagation();
                  scrollPosition.current = listRef.current?.scrollTop ?? 0;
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
