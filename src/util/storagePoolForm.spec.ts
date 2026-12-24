import type { LxdStoragePool } from "types/storage";
import { toStoragePoolFormValues } from "util/storagePoolForm";
import { toStoragePool } from "pages/storage/forms/StoragePoolForm";
import { cephDriver, cephFSDriver } from "util/storageOptions";

describe("conversion to form values and back with toStoragePoolFormValues and toStoragePool", () => {
  it("preserves custom top level storage pool setting field", () => {
    type CustomPayload = LxdStoragePool & { "custom-key": string };
    const pool = {
      config: {},
      "custom-key": "custom-value",
    } as unknown as LxdStoragePool;

    const formValues = toStoragePoolFormValues(pool);
    const payload = toStoragePool(formValues) as CustomPayload;

    expect(payload["custom-key"]).toBe("custom-value");
  });

  it("preserves custom config level storage pool setting field", () => {
    const pool = {
      devices: {},
      config: {
        "user.key": "custom-config-value",
      },
    } as unknown as LxdStoragePool;

    const formValues = toStoragePoolFormValues(pool);
    const payload = toStoragePool(formValues);

    expect(payload.config?.["user.key"]).toBe("custom-config-value");
  });
});

describe("Ceph user name in toStoragePool", () => {
  const getEditValues = (driver: string, config: LxdStoragePool["config"]) =>
    toStoragePoolFormValues({
      name: "pool1",
      driver,
      config,
    } as LxdStoragePool);

  it("sends the typed CephFS user name on create", () => {
    const payload = toStoragePool({
      name: "pool1",
      description: "",
      driver: cephFSDriver,
      source: "",
      entityType: "storagePool",
      isCreating: true,
      readOnly: false,
      cephfs_user_name: "lxd-user",
    });

    expect(payload.config?.["cephfs.user.name"]).toBe("lxd-user");
  });

  it.each([
    ["replaces the stored CephFS user name", { "cephfs.user.name": "admin" }],
    ["adds a CephFS user name when none is stored", {}],
  ])("%s on edit", (_, config) => {
    const payload = toStoragePool({
      ...getEditValues(cephFSDriver, config),
      cephfs_user_name: "lxd-user",
    });

    expect(payload.config?.["cephfs.user.name"]).toBe("lxd-user");
  });

  it("keeps the stored CephFS user name when it is not edited", () => {
    const payload = toStoragePool(
      getEditValues(cephFSDriver, { "cephfs.user.name": "admin" }),
    );

    expect(payload.config?.["cephfs.user.name"]).toBe("admin");
  });

  it.each([
    [cephDriver, "ceph.user.name", "ceph_user_name"],
    [cephFSDriver, "cephfs.user.name", "cephfs_user_name"],
  ])("sends an emptied %s user name as empty", (driver, key, field) => {
    const payload = toStoragePool({
      ...getEditValues(driver, { [key]: "admin" }),
      [field]: "",
    });

    expect(payload.config?.[key]).toBe("");
  });
});
