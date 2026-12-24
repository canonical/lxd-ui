import {
  addProjectOrAllProjects,
  ALL_PROJECTS,
  getAllProjectsSwitchTarget,
  getInstancesUrl,
  getOverviewUrl,
  getProjectSwitchTarget,
  getSubpageFromUrl,
  isProjectEmpty,
  sortProjectsWithFavorites,
} from "./projects";
import type { LxdProject } from "types/project";
import { ROOT_PATH } from "util/rootPath";

describe("getOverviewUrl", () => {
  it("returns the all-projects overview url", () => {
    expect(getOverviewUrl(ALL_PROJECTS)).toBe(
      `${ROOT_PATH}/ui/all-projects/overview`,
    );
  });

  it("returns the project overview url", () => {
    expect(getOverviewUrl("my-project")).toBe(
      `${ROOT_PATH}/ui/project/my-project/overview`,
    );
  });

  it("encodes special characters in the project name", () => {
    expect(getOverviewUrl("my project")).toBe(
      `${ROOT_PATH}/ui/project/my%20project/overview`,
    );
  });
});

describe("getInstancesUrl", () => {
  it("returns the all-projects instances url", () => {
    expect(getInstancesUrl(ALL_PROJECTS)).toBe(
      `${ROOT_PATH}/ui/all-projects/instances`,
    );
  });

  it("returns the project instances url", () => {
    expect(getInstancesUrl("my-project")).toBe(
      `${ROOT_PATH}/ui/project/my-project/instances`,
    );
  });
});

describe("getSubpageFromUrl", () => {
  it("returns undefined for the project root path", () => {
    expect(
      getSubpageFromUrl(`${ROOT_PATH}/ui/project/my-project`),
    ).toBeUndefined();
  });

  it("returns the subpage for the all-projects overview page", () => {
    expect(getSubpageFromUrl(`${ROOT_PATH}/ui/all-projects/overview`)).toBe(
      "overview",
    );
  });

  it("returns the subpage for a known project subpage", () => {
    expect(
      getSubpageFromUrl(`${ROOT_PATH}/ui/project/my-project/instances`),
    ).toBe("instances");
  });

  it("ignores query params", () => {
    expect(
      getSubpageFromUrl(`${ROOT_PATH}/ui/project/my-project/instances?query=1`),
    ).toBe("instances");
  });

  it("returns storage/pools for the storage list page", () => {
    expect(
      getSubpageFromUrl(`${ROOT_PATH}/ui/project/my-project/storage`),
    ).toBe("storage/pools");
  });

  it("returns the storage tab subpage for a storage tab page", () => {
    expect(
      getSubpageFromUrl(`${ROOT_PATH}/ui/project/my-project/storage/volumes`),
    ).toBe("storage/volumes");
  });

  it("returns networks for a network detail page", () => {
    expect(
      getSubpageFromUrl(`${ROOT_PATH}/ui/project/my-project/network/mybr0`),
    ).toBe("networks");
  });

  it("returns undefined for an unknown subpage", () => {
    expect(
      getSubpageFromUrl(`${ROOT_PATH}/ui/project/my-project/unknown`),
    ).toBeUndefined();
  });
});

describe("getProjectSwitchTarget", () => {
  it("keeps the overview subpage when switching from all projects", () => {
    expect(
      getProjectSwitchTarget(
        `${ROOT_PATH}/ui/all-projects/overview`,
        "my-project",
      ),
    ).toBe(`${ROOT_PATH}/ui/project/my-project/overview`);
  });
});

describe("getAllProjectsSwitchTarget", () => {
  it("keeps the overview section", () => {
    expect(
      getAllProjectsSwitchTarget(`${ROOT_PATH}/ui/project/my-project/overview`),
    ).toBe(`${ROOT_PATH}/ui/all-projects/overview`);
  });

  it("keeps the instances section", () => {
    expect(
      getAllProjectsSwitchTarget(
        `${ROOT_PATH}/ui/project/my-project/instances`,
      ),
    ).toBe(`${ROOT_PATH}/ui/all-projects/instances`);
  });

  it("keeps the storage pools section", () => {
    expect(
      getAllProjectsSwitchTarget(
        `${ROOT_PATH}/ui/project/my-project/storage/pools`,
      ),
    ).toBe(`${ROOT_PATH}/ui/all-projects/storage/pools`);
  });

  it("falls back to the all-projects home page for other storage sections", () => {
    expect(
      getAllProjectsSwitchTarget(
        `${ROOT_PATH}/ui/project/my-project/storage/volumes`,
      ),
    ).toBe(`${ROOT_PATH}/ui/all-projects/overview`);
  });

  it("keeps the networking sections", () => {
    const base = `${ROOT_PATH}/ui/project/my-project`;
    expect(getAllProjectsSwitchTarget(`${base}/networks`)).toBe(
      `${ROOT_PATH}/ui/all-projects/networks`,
    );
    expect(getAllProjectsSwitchTarget(`${base}/network-acls`)).toBe(
      `${ROOT_PATH}/ui/all-projects/network-acls`,
    );
    expect(getAllProjectsSwitchTarget(`${base}/network-ipam`)).toBe(
      `${ROOT_PATH}/ui/all-projects/network-ipam`,
    );
  });

  it("falls back to the all-projects home page for project-only sections", () => {
    expect(
      getAllProjectsSwitchTarget(`${ROOT_PATH}/ui/project/my-project/profiles`),
    ).toBe(`${ROOT_PATH}/ui/all-projects/overview`);
  });
});

describe("addProjectOrAllProjects", () => {
  it("sets the project param for a single project", () => {
    const params = new URLSearchParams();
    addProjectOrAllProjects(params, "my-project");
    expect(params.toString()).toBe("project=my-project");
  });

  it("sets the all-projects param for all projects", () => {
    const params = new URLSearchParams();
    addProjectOrAllProjects(params, ALL_PROJECTS);
    expect(params.toString()).toBe("all-projects=true");
  });
});

describe("sortProjectsWithFavorites", () => {
  it.each([false, true])(
    "keeps ALL_PROJECTS first whether or not it is a favorite (in favorites: %s)",
    (isFavorite) => {
      const projects = [
        { name: "zulu" },
        { name: "alpha" },
        { name: ALL_PROJECTS },
      ];
      const favorites = new Set(["alpha"]);
      if (isFavorite) {
        favorites.add(ALL_PROJECTS);
      }

      const sorted = sortProjectsWithFavorites(projects, favorites);

      expect(sorted.map((project) => project.name)).toEqual([
        ALL_PROJECTS,
        "alpha",
        "zulu",
      ]);
    },
  );

  it("sorts favorites and non-favorites alphabetically without prioritizing default", () => {
    const projects = [
      { name: "zulu" },
      { name: "default" },
      { name: "charlie" },
      { name: "bravo" },
      { name: "alpha" },
      { name: "echo" },
    ];
    const favorites = new Set(["echo", "bravo", "default"]);

    const sorted = sortProjectsWithFavorites(projects, favorites);

    expect(sorted.map((project) => project.name)).toEqual([
      "bravo",
      "default",
      "echo",
      "alpha",
      "charlie",
      "zulu",
    ]);
  });

  it("sorts non-favorite default alphabetically after favorites", () => {
    const projects = [
      { name: "default" },
      { name: "zulu" },
      { name: "alpha" },
      { name: "bravo" },
    ];

    const sorted = sortProjectsWithFavorites(projects, new Set(["zulu"]));

    expect(sorted.map((project) => project.name)).toEqual([
      "zulu",
      "alpha",
      "bravo",
      "default",
    ]);
  });

  it("sorts alphabetically with no favorites", () => {
    const projects = [
      { name: "zulu" },
      { name: ALL_PROJECTS },
      { name: "default" },
      { name: "alpha" },
    ];

    const sorted = sortProjectsWithFavorites(projects, new Set());

    expect(sorted.map((project) => project.name)).toEqual([
      ALL_PROJECTS,
      "alpha",
      "default",
      "zulu",
    ]);
  });

  it("returns an empty array for no projects", () => {
    const projects: readonly { name: string }[] = [];

    const sorted = sortProjectsWithFavorites(projects, new Set(["missing"]));

    expect(sorted).toEqual([]);
  });

  it("does not mutate the input and preserves project objects", () => {
    const zulu = Object.freeze({ name: "zulu", description: "last" });
    const alpha = Object.freeze({ name: "alpha", description: "first" });
    const projects = Object.freeze([zulu, alpha]);
    const favorites: ReadonlySet<string> = new Set(["alpha"]);

    const sorted = sortProjectsWithFavorites(projects, favorites);

    expect(projects).toEqual([zulu, alpha]);
    expect(sorted).not.toBe(projects);
    expect(sorted).toEqual([alpha, zulu]);
    expect(sorted[0]).toBe(alpha);
    expect(sorted[1]).toBe(zulu);
    expect(favorites).toEqual(new Set(["alpha"]));
  });
});

describe("isProjectEmpty", () => {
  const craftProject = (name: string, usedBy?: string[] | null) =>
    ({ name, used_by: usedBy }) as LxdProject;

  it.each([
    ["ab", "/1.0/profiles/default?project=ab"],
    ["a&b", "/1.0/profiles/default?project=a%26b"],
    ["a:b", "/1.0/profiles/default?project=a%3Ab"],
    ["a+b", "/1.0/profiles/default?project=a%2Bb"],
    ["a@b", "/1.0/profiles/default?project=a%40b"],
    ["50%", "/1.0/profiles/default?project=50%25"],
    ["a(b)!*", "/1.0/profiles/default?project=a%28b%29%21%2A"],
    ["a#b?c=d", "/1.0/profiles/default?project=a%23b%3Fc%3Dd"],
    ["a b", "/1.0/profiles/default?project=a+b"],
    ["caf\u00e9", "/1.0/profiles/default?project=caf%C3%A9"],
    ["default", "/1.0/profiles/default"],
  ])("is empty for project %s used only by %s", (name, defaultProfile) => {
    expect(isProjectEmpty(craftProject(name, [defaultProfile]))).toBe(true);
  });

  it.each([[undefined], [null], [[]]])(
    "is empty when used_by is %s",
    (usedBy) => {
      expect(isProjectEmpty(craftProject("a&b", usedBy))).toBe(true);
    },
  );

  it.each([
    "/1.0/profiles/web?project=a%26b",
    "/1.0/profiles/default-2?project=a%26b",
    "/1.0/profiles/default%3Fx?project=a%26b",
    "/1.0/instances/default?project=a%26b",
    "/1.0/images/b5509ae406f4?project=a%26b",
    "/1.0/networks/default?project=a%26b",
    "/1.0/storage-pools/default/volumes/custom/default?project=a%26b",
  ])("is not empty when used by %s", (resource) => {
    const defaultProfile = "/1.0/profiles/default?project=a%26b";

    expect(isProjectEmpty(craftProject("a&b", [resource]))).toBe(false);
    expect(
      isProjectEmpty(craftProject("a&b", [defaultProfile, resource])),
    ).toBe(false);
    expect(
      isProjectEmpty(craftProject("a&b", [resource, defaultProfile])),
    ).toBe(false);
  });
});
