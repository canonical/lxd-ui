import {
  countFailedSteps,
  getCephMirroringState,
  getCurrentReplicatorRunOperation,
  getLastSuccessStartedAt,
  getLatestReplicatorRunOperation,
  getReplicatorRunError,
  getReplicatorRunInstances,
  getReplicatorRunProgress,
  getReplicatorRunSteps,
  parseReplicatorKeyFromUrl,
  type ReplicatorRunInstance,
} from "./replicator";
import type { LxdInstance } from "types/instance";
import type { LxdOperation, LxdOperationStatus } from "types/operation";
import type { LxdProject } from "types/project";
import type { LxdReplicator, LxdReplicatorStatus } from "types/replicator";
import type { LxdStoragePool } from "types/storage";

const pool = (
  name: string,
  config: Record<string, string>,
  driver = "ceph",
): LxdStoragePool => ({ name, driver, config }) as unknown as LxdStoragePool;

const localPool = (name: string): LxdStoragePool =>
  ({ name, driver: "zfs", config: {} }) as unknown as LxdStoragePool;

const instance = (rootPool: string, volumes: string[] = []): LxdInstance =>
  ({
    expanded_devices: {
      root: { type: "disk", path: "/", pool: rootPool },
      ...Object.fromEntries(
        volumes.map((volume) => {
          const [pool, source] = volume.split("/");
          return [source, { type: "disk", path: `/${source}`, pool, source }];
        }),
      ),
    },
  }) as unknown as LxdInstance;

const mirrored = { "ceph.replicator.rep-demo": "site-b" };

const project = {
  name: "rep-demo",
  config: { "features.storage.volumes": "true" },
} as unknown as LxdProject;

describe("getCephMirroringState", () => {
  it("is mirrored when every pool used by the instances has the key", () => {
    const pools = [pool("ceph1", mirrored), pool("ceph2", mirrored)];
    const instances = [instance("ceph1"), instance("ceph1", ["ceph2/data"])];
    expect(getCephMirroringState(pools, instances, project)).toBe("mirrored");
  });

  it("is incomplete when one pool used by the instances lacks the key", () => {
    const pools = [pool("ceph1", mirrored), pool("ceph2", {})];
    const instances = [instance("ceph1"), instance("ceph2")];
    expect(getCephMirroringState(pools, instances, project)).toBe("incomplete");
  });

  it("is incomplete when a volume attached to one instance lacks the key", () => {
    const pools = [pool("ceph1", mirrored), pool("ceph2", {})];
    const instances = [instance("ceph1", ["ceph2/data"])];
    expect(getCephMirroringState(pools, instances, project)).toBe("incomplete");
  });

  it("ignores volumes shared by several instances", () => {
    const pools = [pool("ceph1", mirrored), pool("ceph2", {})];
    const instances = [
      { ...instance("ceph1", ["ceph2/shared"]), location: "member1" },
      { ...instance("ceph1", ["ceph2/shared"]), location: "member2" },
    ] as LxdInstance[];
    expect(getCephMirroringState(pools, instances, project)).toBe("mirrored");
  });

  it("ignores volumes shared by several instances on a pure pool", () => {
    const pools = [pool("ceph1", mirrored), pool("pure1", {}, "pure")];
    const instances = [
      { ...instance("ceph1", ["pure1/shared"]), location: "member1" },
      { ...instance("ceph1", ["pure1/shared"]), location: "member2" },
    ] as LxdInstance[];
    expect(getCephMirroringState(pools, instances, project)).toBe("mirrored");
  });

  it("counts ISO volumes attached to one instance", () => {
    const pools = [pool("ceph1", mirrored), pool("ceph2", {})];
    const iso = instance("ceph1");
    iso.expanded_devices = {
      ...iso.expanded_devices,
      "iso-volume": { type: "disk", pool: "ceph2", source: "ubuntu.iso" },
    };
    expect(getCephMirroringState(pools, [iso], project)).toBe("incomplete");
  });

  it("counts local volumes with the same name on different members as shared", () => {
    const pools = [pool("ceph1", mirrored), localPool("zfs1")];
    const instances = [
      { ...instance("ceph1", ["zfs1/data"]), location: "member1" },
      { ...instance("ceph1", ["zfs1/data"]), location: "member2" },
    ] as LxdInstance[];
    expect(getCephMirroringState(pools, instances, project)).toBe("mirrored");
  });

  it("is unknown when a used pool is not visible", () => {
    const pools = [pool("ceph1", mirrored)];
    const instances = [instance("ceph1"), instance("hidden")];
    expect(getCephMirroringState(pools, instances, project)).toBeUndefined();
  });

  it("is unknown when a volume pool is not visible", () => {
    const pools = [pool("ceph1", mirrored)];
    const instances = [instance("ceph1", ["hidden/data"])];
    expect(getCephMirroringState(pools, instances, project)).toBeUndefined();
  });

  it("ignores pools that no instance uses", () => {
    const pools = [pool("ceph1", mirrored), pool("ceph2", {})];
    expect(getCephMirroringState(pools, [instance("ceph1")], project)).toBe(
      "mirrored",
    );
  });

  it("is mirrored without instances when a pool has the key", () => {
    const pools = [pool("ceph2", {}), pool("ceph1", mirrored)];
    expect(getCephMirroringState(pools, [], project)).toBe("mirrored");
  });

  it("is not configured when only another project has a key", () => {
    const pools = [pool("ceph1", { "ceph.replicator.other": "site-b" })];
    expect(getCephMirroringState(pools, [instance("ceph1")], project)).toBe(
      "not-configured",
    );
  });

  it("is mirrored when the key is only whitespace", () => {
    const pools = [pool("ceph1", { "ceph.replicator.rep-demo": " " })];
    expect(getCephMirroringState(pools, [instance("ceph1")], project)).toBe(
      "mirrored",
    );
  });

  it("is not configured without pools", () => {
    expect(getCephMirroringState([], [], project)).toBe("not-configured");
  });

  it("ignores volumes when the project uses the default project's volumes", () => {
    const pools = [pool("ceph1", mirrored), pool("ceph2", {})];
    const instances = [instance("ceph1", ["ceph2/data"])];
    const inherited = {
      ...project,
      config: { "features.storage.volumes": "false" },
    } as LxdProject;
    expect(getCephMirroringState(pools, instances, inherited)).toBe("mirrored");
  });

  it("accepts other true values for the project's own volumes", () => {
    const pools = [pool("ceph1", mirrored), pool("ceph2", {})];
    const instances = [instance("ceph1", ["ceph2/data"])];
    const owned = {
      ...project,
      config: { "features.storage.volumes": "on" },
    } as LxdProject;
    expect(getCephMirroringState(pools, instances, owned)).toBe("incomplete");
  });

  it("is unknown when an instance's devices are missing", () => {
    const pools = [pool("ceph1", mirrored)];
    const offline = { name: "offline" } as LxdInstance;
    expect(
      getCephMirroringState(pools, [instance("ceph1"), offline], project),
    ).toBeUndefined();
  });

  it("is unknown when a used pool's config is hidden", () => {
    const hidden = { name: "ceph2", driver: "ceph" } as LxdStoragePool;
    const pools = [pool("ceph1", mirrored), hidden];
    const instances = [instance("ceph1"), instance("ceph2")];
    expect(getCephMirroringState(pools, instances, project)).toBeUndefined();
  });

  it("is unknown instead of not configured when a pool's config is hidden", () => {
    const hidden = { name: "ceph1", driver: "ceph" } as LxdStoragePool;
    expect(
      getCephMirroringState([hidden], [instance("ceph1")], project),
    ).toBeUndefined();
  });

  it("ignores hidden config on pools that aren't Ceph", () => {
    const hidden = { name: "zfs1", driver: "zfs" } as LxdStoragePool;
    expect(getCephMirroringState([hidden], [instance("zfs1")], project)).toBe(
      "not-configured",
    );
  });

  it("is incomplete when a visible used pool lacks the key next to a hidden one", () => {
    const hidden = { name: "ceph3", driver: "ceph" } as LxdStoragePool;
    const pools = [pool("ceph1", mirrored), pool("ceph2", {}), hidden];
    const instances = [instance("ceph2"), instance("ceph3")];
    expect(getCephMirroringState(pools, instances, project)).toBe("incomplete");
  });
});

describe("getLastSuccessStartedAt", () => {
  const replicator = (last_run_status: LxdReplicatorStatus) =>
    ({
      last_run_at: "2026-09-04T13:04:00Z",
      last_run_status,
    }) as LxdReplicator;

  it("is the latest run start when the latest run completed", () => {
    expect(getLastSuccessStartedAt(replicator("Completed"))).toBe(
      "2026-09-04T13:04:00Z",
    );
  });

  it.each<LxdReplicatorStatus>(["Running", "Failed", "Pending"])(
    "is unknown when the latest run is %s",
    (status) => {
      expect(getLastSuccessStartedAt(replicator(status))).toBeUndefined();
    },
  );
});

const operation = (
  description: string,
  entityUrl: string,
  status: LxdOperationStatus = "Success",
  extra: Partial<LxdOperation> = {},
) =>
  ({
    description,
    status,
    err: "",
    created_at: "2026-11-04T15:24:00Z",
    metadata: { entity_url: entityUrl },
    ...extra,
  }) as LxdOperation;

const instanceUrl = (name: string) => `/1.0/instances/${name}?project=rep-demo`;

describe("getLatestReplicatorRunOperation", () => {
  const replicator = {
    name: "nightly",
    project: "rep-demo",
    last_run_at: "2026-11-04T15:24:00Z",
  } as LxdReplicator;
  const runUrl = "/1.0/replicators/nightly?project=rep-demo";

  it("picks the operation of the latest run", () => {
    const run = operation("Running replicator", runUrl, "Failure", {
      created_at: "2026-11-04T15:24:00.07Z",
    });
    expect(getLatestReplicatorRunOperation([run], replicator)).toBe(run);
  });

  it("ignores runs that started before the latest run", () => {
    const previousRun = operation("Running replicator", runUrl, "Success", {
      created_at: "2026-11-04T09:00:00Z",
    });
    expect(
      getLatestReplicatorRunOperation([previousRun], replicator),
    ).toBeUndefined();
  });

  it("ignores other replicators and other operations", () => {
    const operations = [
      operation(
        "Running replicator",
        "/1.0/replicators/other?project=rep-demo",
      ),
      operation("Running replicator", "/1.0/replicators/nightly?project=other"),
      operation("Snapshotting instance for replication", runUrl),
    ];
    expect(
      getLatestReplicatorRunOperation(operations, replicator),
    ).toBeUndefined();
  });
});

describe("getReplicatorRunInstances", () => {
  const run = (children: LxdOperation[]) =>
    operation(
      "Running replicator",
      "/1.0/replicators/nightly?project=rep-demo",
      "Failure",
      { children },
    );

  it("groups the steps of each instance", () => {
    const instances = getReplicatorRunInstances(
      run([
        operation("Snapshotting instance for replication", instanceUrl("web")),
        operation("Replicating instance", instanceUrl("web")),
        operation("Finalizing replicator", "/1.0/replicators/nightly"),
      ]),
    );
    expect(instances).toEqual([
      {
        name: "web",
        status: "Success",
        steps: {
          snapshot: { status: "Success", error: undefined },
          copy: { status: "Success", error: undefined },
        },
      },
    ]);
  });

  it("marks the copy as skipped when the snapshot failed", () => {
    const [instance] = getReplicatorRunInstances(
      run([
        operation(
          "Snapshotting instance for replication",
          instanceUrl("db"),
          "Failure",
          { err: "Snapshot failed" },
        ),
        operation("Replicating instance", instanceUrl("db"), "Failure", {
          err: "Skipping instance replication due to failed or cancelled snapshot",
        }),
      ]),
    );
    expect(instance.status).toBe("Failure");
    expect(instance.steps.snapshot).toEqual({
      status: "Failure",
      error: "Snapshot failed",
    });
    expect(instance.steps.copy).toEqual({ status: "Skipped" });
  });

  it("adds no copy step to a run without one", () => {
    const [instance] = getReplicatorRunInstances(
      run([
        operation(
          "Snapshotting instance for replication",
          instanceUrl("db"),
          "Cancelled",
        ),
      ]),
    );
    expect(instance.steps.copy).toBeUndefined();
    expect(instance.status).toBe("Failure");
  });

  it("keeps the copy error when only the copy failed", () => {
    const [instance] = getReplicatorRunInstances(
      run([
        operation("Snapshotting instance for replication", instanceUrl("db")),
        operation("Replicating instance", instanceUrl("db"), "Failure", {
          err: "Copy failed",
        }),
      ]),
    );
    expect(instance.status).toBe("Failure");
    expect(instance.steps.copy).toEqual({
      status: "Failure",
      error: "Copy failed",
    });
  });

  it("is empty when the run has no instance steps", () => {
    expect(getReplicatorRunInstances(run([]))).toEqual([]);
  });
});

describe("getReplicatorRunSteps and countFailedSteps", () => {
  const instances = getReplicatorRunInstances(
    operation(
      "Running replicator",
      "/1.0/replicators/nightly?project=rep-demo",
      "Failure",
      {
        children: [
          operation(
            "Snapshotting instance for replication",
            instanceUrl("db"),
            "Failure",
          ),
          operation("Replicating instance", instanceUrl("db"), "Failure"),
          operation(
            "Snapshotting instance for replication",
            instanceUrl("web"),
          ),
          operation("Replicating instance", instanceUrl("web"), "Failure"),
        ],
      },
    ),
  );

  it("lists only the steps the run had", () => {
    expect(getReplicatorRunSteps(instances)).toEqual(["snapshot", "copy"]);
  });

  it("counts only failed steps, not skipped ones", () => {
    expect(countFailedSteps(instances, "snapshot")).toBe(1);
    expect(countFailedSteps(instances, "copy")).toBe(1);
  });
});

describe("getReplicatorRunError", () => {
  const runUrl = "/1.0/replicators/nightly?project=rep-demo";

  it("is the error of a failed step that belongs to no instance", () => {
    const run = operation("Running replicator", runUrl, "Failure", {
      err: "One or more child operations failed",
      children: [
        operation("Mirroring replicated volumes", runUrl, "Failure", {
          err: "Mirror failed",
        }),
      ],
    });
    expect(getReplicatorRunError(run, false)).toBe("Mirror failed");
  });

  it("falls back to the run error", () => {
    const run = operation("Running replicator", runUrl, "Failure", {
      err: "Run failed",
    });
    expect(getReplicatorRunError(run, false)).toBe("Run failed");
  });

  it("keeps a failed step that belongs to no instance when an instance also failed", () => {
    const run = operation("Running replicator", runUrl, "Failure", {
      err: "One or more child operations failed",
      children: [
        operation("Mirroring replicated volumes", runUrl, "Failure", {
          err: "Mirror failed",
        }),
      ],
    });
    expect(getReplicatorRunError(run, true)).toBe("Mirror failed");
  });

  it("skips the run error when an instance failed", () => {
    const run = operation("Running replicator", runUrl, "Failure", {
      err: "One or more child operations failed",
    });
    expect(getReplicatorRunError(run, true)).toBeUndefined();
  });
});

describe("getCurrentReplicatorRunOperation", () => {
  const replicator = { name: "nightly", project: "rep-demo" } as LxdReplicator;
  const runUrl = "/1.0/replicators/nightly?project=rep-demo";

  it("picks the run that is still going", () => {
    const finished = operation("Running replicator", runUrl, "Success");
    const running = operation("Running replicator", runUrl, "Running");
    expect(
      getCurrentReplicatorRunOperation([finished, running], replicator),
    ).toBe(running);
  });

  it("is undefined when no run is going", () => {
    expect(
      getCurrentReplicatorRunOperation(
        [operation("Running replicator", runUrl, "Success")],
        replicator,
      ),
    ).toBeUndefined();
  });
});

describe("pending runs", () => {
  const pending = (description: string, name: string) =>
    ({
      ...operation(description, instanceUrl(name)),
      status: "Pending",
    }) as unknown as LxdOperation;

  it("marks an instance as pending until all its steps finished", () => {
    const instances = getReplicatorRunInstances(
      operation(
        "Running replicator",
        "/1.0/replicators/nightly?project=rep-demo",
        "Running",
        {
          children: [
            operation(
              "Snapshotting instance for replication",
              instanceUrl("web"),
            ),
            pending("Replicating instance", "web"),
            operation(
              "Snapshotting instance for replication",
              instanceUrl("db"),
              "Failure",
            ),
            pending("Replicating instance", "db"),
          ],
        },
      ),
    );
    expect(instances.map((instance) => instance.status)).toEqual([
      "Pending",
      "Failure",
    ]);
  });

  it("counts finished steps for the progress", () => {
    const instances: ReplicatorRunInstance[] = [
      {
        name: "web",
        status: "Pending",
        steps: { snapshot: { status: "Success" }, copy: { status: "Running" } },
      },
      {
        name: "db",
        status: "Pending",
        steps: { snapshot: { status: "Failure" }, copy: { status: "Pending" } },
      },
      {
        name: "app",
        status: "Success",
        steps: { snapshot: { status: "Success" } },
      },
    ];
    expect(getReplicatorRunProgress(instances)).toBe(60);
    expect(getReplicatorRunProgress([])).toBe(0);
  });
});

describe("parseReplicatorKeyFromUrl", () => {
  it("builds the key from the replicator name and project", () => {
    expect(
      parseReplicatorKeyFromUrl("/1.0/replicators/rep1?project=normal"),
    ).toBe("normal/rep1");
  });

  it("falls back to the default project", () => {
    expect(parseReplicatorKeyFromUrl("/1.0/replicators/rep1")).toBe(
      "default/rep1",
    );
    expect(parseReplicatorKeyFromUrl("/1.0/replicators/rep1?project=")).toBe(
      "default/rep1",
    );
  });

  it("decodes project names containing a percent sign only once", () => {
    const urls = [
      "/1.0/replicators/rep1?project=a%25b",
      "/1.0/replicators/rep1?project=100%25",
      "/1.0/replicators/rep1?project=a%2541",
      "/1.0/replicators/rep1?project=a%252541",
      "/1.0/replicators/rep1?project=a%2Bb",
      "/1.0/replicators/rep1?project=t%C3%BCdeld%C3%BC",
    ];

    expect(urls.map(parseReplicatorKeyFromUrl)).toEqual([
      "a%b/rep1",
      "100%/rep1",
      "a%41/rep1",
      "a%2541/rep1",
      "a+b/rep1",
      "tüdeldü/rep1",
    ]);
  });

  it("decodes replicator names containing a percent sign only once", () => {
    expect(
      parseReplicatorKeyFromUrl("/1.0/replicators/50%25off?project=a%25b"),
    ).toBe("a%b/50%off");
  });

  it("returns null for urls without a replicator name", () => {
    expect(parseReplicatorKeyFromUrl("/1.0/instances/foo")).toBeNull();
    expect(parseReplicatorKeyFromUrl("/1.0/replicators")).toBeNull();
    expect(parseReplicatorKeyFromUrl("/1.0/replicators/%zz")).toBeNull();
  });
});
