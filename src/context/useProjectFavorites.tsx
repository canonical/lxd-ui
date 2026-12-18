import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from "react";
import { useAuth } from "context/auth";
import { ALL_PROJECTS } from "util/projects";

export const PROJECT_FAVORITES_STORAGE_KEY = "lxdProjectFavorites";

interface ProjectFavorites {
  favorites: ReadonlySet<string>;
  isFavorite: (projectName: string) => boolean;
  toggleFavorite: (projectName: string) => void;
  setFavorite: (projectName: string) => void;
  unsetFavorite: (projectName: string) => void;
  updateFavoriteName: (oldName: string, newName: string) => void;
}

export const ProjectFavoritesContext = createContext<ProjectFavorites | null>(
  null,
);

export const useProjectFavorites = (): ProjectFavorites => {
  const context = useContext(ProjectFavoritesContext);
  if (!context) {
    throw new Error("Project favorites require ProjectFavoritesProvider");
  }
  return context;
};

interface StoredFavorites {
  names: string[];
  needsLoginProjectDefault: boolean;
}

const loadFavorites = (): StoredFavorites => {
  let saved: string | null;
  try {
    saved = localStorage.getItem(PROJECT_FAVORITES_STORAGE_KEY);
  } catch (error) {
    console.error("Failed to load project favorites", error);
    return { names: [], needsLoginProjectDefault: false };
  }

  if (saved === null) {
    return { names: [], needsLoginProjectDefault: true };
  }

  try {
    const parsed: unknown = JSON.parse(saved);
    if (
      !Array.isArray(parsed) ||
      !parsed.every((name: unknown) => typeof name === "string" && name !== "")
    ) {
      console.warn("Invalid project favorites in local storage");
      return { names: [], needsLoginProjectDefault: false };
    }
    return {
      names: [...new Set<string>(parsed)].filter(
        (name) => name !== ALL_PROJECTS,
      ),
      needsLoginProjectDefault: false,
    };
  } catch (error) {
    console.warn("Invalid project favorites in local storage", error);
    return { names: [], needsLoginProjectDefault: false };
  }
};

interface Props {
  children: ReactNode;
}

export const ProjectFavoritesProvider: FC<Props> = ({ children }) => {
  const { defaultProject, isAuthenticated, isAuthLoading, authError } =
    useAuth();
  const [storedFavorites] = useState(loadFavorites);
  const [favoriteNames, setFavoriteNames] = useState<string[]>(
    storedFavorites.names,
  );
  const favorites = useMemo(() => new Set(favoriteNames), [favoriteNames]);
  const needsLoginProjectDefault = useRef(
    storedFavorites.needsLoginProjectDefault,
  );

  useEffect(() => {
    if (
      !needsLoginProjectDefault.current ||
      !isAuthenticated ||
      isAuthLoading ||
      authError
    ) {
      return;
    }

    needsLoginProjectDefault.current = false;
    if (defaultProject === ALL_PROJECTS) {
      return;
    }

    setFavoriteNames((current) => {
      if (current.includes(defaultProject)) {
        return current;
      }
      return [...current, defaultProject];
    });
  }, [defaultProject, isAuthenticated, isAuthLoading, authError]);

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

  const setFavorite = (projectName: string): void => {
    if (projectName === ALL_PROJECTS) {
      console.warn("All projects cannot be set as a favorite");
      return;
    }

    setFavoriteNames((current) =>
      current.includes(projectName) ? current : [...current, projectName],
    );
  };

  const unsetFavorite = (projectName: string): void => {
    if (projectName === ALL_PROJECTS) {
      console.warn("All projects cannot be removed from favorites");
      return;
    }

    setFavoriteNames((current) =>
      current.includes(projectName)
        ? current.filter((name) => name !== projectName)
        : current,
    );
  };

  const updateFavoriteName = (oldName: string, newName: string): void => {
    if (oldName === ALL_PROJECTS || newName === ALL_PROJECTS) {
      console.warn("All projects cannot be renamed as a favorite");
      return;
    }

    setFavoriteNames((current) => {
      if (!current.includes(oldName) || oldName === newName) {
        return current;
      }
      return [
        ...new Set(current.map((name) => (name === oldName ? newName : name))),
      ];
    });
  };

  return (
    <ProjectFavoritesContext.Provider
      value={{
        favorites,
        isFavorite,
        toggleFavorite,
        setFavorite,
        unsetFavorite,
        updateFavoriteName,
      }}
    >
      {children}
    </ProjectFavoritesContext.Provider>
  );
};
