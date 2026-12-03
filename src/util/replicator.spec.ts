import { getCephMirroringState, getLastSuccessStartedAt } from "./replicator";
import type { LxdInstance } from "types/instance";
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
