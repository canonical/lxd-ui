import { describe, expect, it } from "vitest";
import type { ConfigField } from "types/config";
import { getUserSettings } from "./settings";

const scriptletKey = "user.instances.placement.scriptlet";

const serverConfigFields: ConfigField[] = [
  {
    key: "user.*",
    category: "miscellaneous",
    default: "",
    shortdesc: "User-provided free-form key/value pairs",
    type: "string",
  },
  {
    key: scriptletKey,
    category: "miscellaneous",
    default: "",
    shortdesc: "Legacy storage",
    longdesc: "LXD ignores this key",
    type: "string",
  },
  {
    key: "volatile.uuid",
    category: "miscellaneous",
    default: "",
    type: "string",
  },
];

describe("getUserSettings", () => {
  it("lists documented user keys in the user group with their descriptions", () => {
    const result = getUserSettings({}, serverConfigFields);

    expect(result.find((s) => s.key === scriptletKey)).toMatchObject({
      category: "user",
      shortdesc: "Legacy storage",
      longdesc: "LXD ignores this key",
      isSaved: true,
    });
  });

  it("skips the user.* wildcard and keys outside the user namespace", () => {
    const keys = getUserSettings({}, serverConfigFields).map((s) => s.key);

    expect(keys).not.toContain("user.*");
    expect(keys).not.toContain("volatile.uuid");
  });

  it("lists a documented user key once when it has a value", () => {
    const result = getUserSettings(
      { [scriptletKey]: "value", "user.foo": "bar", "core.https_address": "" },
      serverConfigFields,
    );

    const scriptlets = result.filter((s) => s.key === scriptletKey);
    expect(scriptlets).toHaveLength(1);
    expect(scriptlets[0].shortdesc).toBe("Legacy storage");
    expect(result.filter((s) => s.isUserDefined).map((s) => s.key)).toEqual([
      "user.foo",
    ]);
  });
});
