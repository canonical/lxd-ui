import type { FC } from "react";
import { Button, ContextualMenu } from "@canonical/react-components";
import { useNavigate } from "react-router-dom";
import NavigationProjectSelectorList from "pages/projects/NavigationProjectSelectorList";
import { ROOT_PATH } from "util/rootPath";
import { useProjects } from "context/useProjects";
import { useServerEntitlements } from "util/entitlements/server";
import DsIcon from "components/DsIcon";

interface Props {
  activeProject: string;
}

const NavigationProjectSelector: FC<Props> = ({
  activeProject,
}): React.JSX.Element => {
  const navigate = useNavigate();
  const { canCreateProjects } = useServerEntitlements();

  const { data: projects = [] } = useProjects();

  return (
    <>
      <div className="project-select-label">Project</div>
      <ContextualMenu
        dropdownProps={{ "aria-label": "select project" }}
        toggleClassName="toggle is-dark"
        toggleLabel={activeProject}
        hasToggleIcon
        title={`Select project (${activeProject})`}
        className="project-select is-dark"
      >
        {(closeMenu) => (
          <div className="list is-dark">
            <NavigationProjectSelectorList
              projects={projects}
              onSelect={closeMenu}
            />
            <hr className="is-dark create-project-separator u-no-margin--bottom u-no-margin--top" />
            <Button
              onClick={() => {
                closeMenu();
                navigate(`${ROOT_PATH}/ui/projects/create`);
              }}
              className="p-contextual-menu__link create-project u-no-margin--bottom"
              hasIcon
              disabled={!canCreateProjects()}
              title={
                canCreateProjects()
                  ? ""
                  : "You do not have permission to create projects"
              }
            >
              <DsIcon icon="plus" />
              <span>Create project</span>
            </Button>
          </div>
        )}
      </ContextualMenu>
    </>
  );
};

export default NavigationProjectSelector;
