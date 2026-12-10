import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ALL_PROJECTS } from "util/projects";

export const PROJECT_FAVORITES_STORAGE_KEY = "lxdProjectFavorites";

interface ProjectFavorites {
  favorites: ReadonlySet<string>;
  isFavorite: (projectName: string) => boolean;
  toggleFavorite: (projectName: string) => void;
  setFavorite: (projectName: string, favorite: boolean) => void;
  setCreatedProjectFavorite: (projectName: string, favorite: boolean) => void;
  updateFavoriteName: (oldName: string, newName: string) => void;
  beginRename: (projectName: string) => void;
  finishRename: (projectName: string) => void;
}

export const ProjectFavoritesContext = createContext<ProjectFavorites | null>(
  null,
);

export const useSharedProjectFavorites = (): ProjectFavorites => {
  const context = useContext(ProjectFavoritesContext);
  if (!context) {
    throw new Error("Project favorites require AuthProvider");
  }
  return context;
};

const loadFavorites = (): string[] => {
  let saved: string | null;
  try {
    saved = localStorage.getItem(PROJECT_FAVORITES_STORAGE_KEY);
  } catch (error) {
    console.error("Failed to load project favorites", error);
    return [];
  }

  if (!saved) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(saved);
    if (
      !Array.isArray(parsed) ||
      !parsed.every((name: unknown) => typeof name === "string" && name !== "")
    ) {
      console.warn("Invalid project favorites in local storage");
      return [];
    }
    return [...new Set<string>(parsed)].filter((name) => name !== ALL_PROJECTS);
  } catch (error) {
    console.warn("Invalid project favorites in local storage", error);
    return [];
  }
};

/**
 * Pass undefined until the login project and authoritative project list are
 * loaded. Mount once and share the result if multiple components need it.
 * All projects is not a favorite; its fixed star is a UI concern.
 */
export const useProjectFavorites = (
  loginProject: string | undefined,
  validProjectNames: readonly string[] | undefined,
): ProjectFavorites => {
  const [favoriteNames, setFavoriteNames] = useState<string[]>(loadFavorites);
  const favorites = useMemo(() => new Set(favoriteNames), [favoriteNames]);
  const [pendingRenames, setPendingRenames] = useState<
    ReadonlyMap<string, string | undefined>
  >(new Map());
  const [pendingCreations, setPendingCreations] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const previousLoginProject = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (validProjectNames === undefined) {
      return;
    }

    const validNames = new Set(validProjectNames);
    // Protect unconfirmed creations and renames from stale project lists.
    const protectedNames = new Set([
      ...Array.from(pendingRenames, ([oldName, newName]) => newName ?? oldName),
      ...pendingCreations,
    ]);
    setFavoriteNames((current) => {
      const pruned = current.filter(
        (name) => validNames.has(name) || protectedNames.has(name),
      );
      return pruned.length === current.length ? current : pruned;
    });
    setPendingRenames((current) => {
      const remaining = new Map(current);
      for (const [oldName, newName] of current) {
        if (newName !== undefined && validNames.has(newName)) {
          remaining.delete(oldName);
        }
      }
      return remaining.size === current.size ? current : remaining;
    });
    setPendingCreations((current) => {
      const remaining = new Set(
        [...current].filter((name) => !validNames.has(name)),
      );
      return remaining.size === current.size ? current : remaining;
    });
  }, [validProjectNames, pendingRenames, pendingCreations]);

  useEffect(() => {
    if (
      validProjectNames === undefined ||
      (previousLoginProject.current !== undefined &&
        pendingRenames.has(previousLoginProject.current)) ||
      !loginProject ||
      (loginProject !== ALL_PROJECTS &&
        !validProjectNames.includes(loginProject)) ||
      previousLoginProject.current === loginProject
    ) {
      return;
    }

    previousLoginProject.current = loginProject;
    if (loginProject === ALL_PROJECTS) {
      return;
    }

    setFavoriteNames((current) => {
      if (current.includes(loginProject)) {
        return current;
      }
      return [...current, loginProject];
    });
  }, [loginProject, validProjectNames, pendingRenames]);

  useEffect(() => {
    try {
      localStorage.setItem(
        PROJECT_FAVORITES_STORAGE_KEY,
        JSON.stringify(favoriteNames),
      );
    } catch (error) {
      console.error("Failed to save project favorites", error);
    }
  }, [favoriteNames]);

  const isFavorite = (projectName: string): boolean =>
    favorites.has(projectName);

  const toggleFavorite = (projectName: string): void => {
    if (projectName === ALL_PROJECTS) {
      console.warn("All projects cannot be toggled as a favorite");
      return;
    }

    setFavoriteNames((current) =>
      current.includes(projectName)
        ? current.filter((name) => name !== projectName)
        : [...current, projectName],
    );
  };

  const setFavorite = (projectName: string, favorite: boolean): void => {
    if (projectName === ALL_PROJECTS) {
      console.warn("All projects cannot be set as a favorite");
      return;
    }

    setFavoriteNames((current) => {
      if (current.includes(projectName) === favorite) {
        return current;
      }
      return favorite
        ? [...current, projectName]
        : current.filter((name) => name !== projectName);
    });
  };

  const setCreatedProjectFavorite = (
    projectName: string,
    favorite: boolean,
  ): void => {
    if (projectName === ALL_PROJECTS) {
      console.warn("All projects cannot be set as a favorite");
      return;
    }

    setPendingCreations((current) => {
      const next = new Set(current);
      if (favorite) {
        next.add(projectName);
      } else {
        next.delete(projectName);
      }
      return next;
    });
    setFavoriteNames((current) => {
      if (favorite) {
        return current.includes(projectName)
          ? current
          : [...current, projectName];
      }
      return current.filter((name) => name !== projectName);
    });
  };

  const updateFavoriteName = (oldName: string, newName: string): void => {
    if (oldName === ALL_PROJECTS || newName === ALL_PROJECTS) {
      console.warn("All projects cannot be renamed as a favorite");
      return;
    }

    setPendingRenames((current) => {
      if (!current.has(oldName)) {
        return current;
      }
      const next = new Map(current);
      next.set(oldName, newName);
      return next;
    });
    setFavoriteNames((current) => {
      if (!current.includes(oldName) || oldName === newName) {
        return current;
      }
      return [
        ...new Set(current.map((name) => (name === oldName ? newName : name))),
      ];
    });
  };

  const beginRename = (projectName: string): void => {
    setPendingRenames((current) => {
      const next = new Map(current);
      next.set(projectName, undefined);
      return next;
    });
  };

  const finishRename = (projectName: string): void => {
    setPendingRenames((current) => {
      const next = new Map(current);
      next.delete(projectName);
      return next;
    });
  };

  return {
    favorites,
    isFavorite,
    toggleFavorite,
    setFavorite,
    setCreatedProjectFavorite,
    updateFavoriteName,
    beginRename,
    finishRename,
  };
};
