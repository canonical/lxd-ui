import type { LxdProject } from "types/project";
import { useSyncExternalStore } from "react";
import { ALL_PROJECTS } from "util/projects";

export const LOCAL_STORAGE_KEY = "lxdLoginProject";
const LOGIN_PROJECT_CHANGED = "lxd-login-project-changed";

export const loadLoginProject = (): string | undefined => {
  const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
  return saved || undefined;
};

export const saveLoginProject = (project: string): void => {
  localStorage.setItem(LOCAL_STORAGE_KEY, project);
  window.dispatchEvent(new Event(LOGIN_PROJECT_CHANGED));
};

const subscribeLoginProject = (onChange: () => void): (() => void) => {
  const onStorage = (event: StorageEvent) => {
    if (event.key === LOCAL_STORAGE_KEY || event.key === null) {
      onChange();
    }
  };
  window.addEventListener(LOGIN_PROJECT_CHANGED, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(LOGIN_PROJECT_CHANGED, onChange);
    window.removeEventListener("storage", onStorage);
  };
};

export const useLoginProject = (): string | undefined =>
  useSyncExternalStore(subscribeLoginProject, loadLoginProject);

export const getDefaultProject = (projects: LxdProject[]) => {
  const project =
    projects.length < 1 || projects.find((p) => p.name === "default")
      ? "default"
      : projects[0].name;

  return project;
};

export const getLoginProject = (projects: LxdProject[]) => {
  const savedProject = loadLoginProject();
  if (savedProject === ALL_PROJECTS) {
    return ALL_PROJECTS;
  }
  if (savedProject && projects.find((p) => p.name === savedProject)) {
    return savedProject;
  }

  return getDefaultProject(projects);
};
