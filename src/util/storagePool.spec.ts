import type { LxdOperation } from "types/operation";
import type { LxdStoragePool } from "types/storage";
import { getPoolStatus } from "util/storagePool";

const craftPool = (name: string) =>
  ({ name, status: "Pending" }) as LxdStoragePool;

const craftCreateOperation = (entityUrl: string) =>
  ({
    description: "Creating storage pool",
    metadata: { entity_url: entityUrl },
  }) as unknown as LxdOperation;

describe("getPoolStatus", () => {
  it.each([
    ["default", "/1.0/storage-pools/default"],
    ["pool#1", "/1.0/storage-pools/pool%231"],
    ["50%", "/1.0/storage-pools/50%25"],
    ["a;b", "/1.0/storage-pools/a%3Bb"],
    ["a(b", "/1.0/storage-pools/a%28b"],
    ["a!b", "/1.0/storage-pools/a%21b"],
    ["a:b", "/1.0/storage-pools/a:b"],
    ["a@b", "/1.0/storage-pools/a@b"],
    ["a+b", "/1.0/storage-pools/a+b"],
  ])("shows Creating for pool %s while LXD reports %s", (name, entityUrl) => {
    const status = getPoolStatus(craftPool(name), [
      craftCreateOperation(entityUrl),
    ]);

    expect(status).toBe("Creating");
  });

  it("keeps the pool status when the operation targets another pool", () => {
    const status = getPoolStatus(craftPool("pool#1"), [
      craftCreateOperation("/1.0/storage-pools/pool%232"),
    ]);

    expect(status).toBe("Pending");
  });

  it("keeps the pool status when no create operation is running", () => {
    const status = getPoolStatus(craftPool("pool#1"), []);

    expect(status).toBe("Pending");
  });
});
