import { parseProjectResourceLimit } from "./limits";

describe("parseProjectResourceLimit", () => {
  it("parses project CPU limits as core counts", () => {
    expect(parseProjectResourceLimit("cpu", "4")).toBe(4);
    expect(parseProjectResourceLimit("cpu", "16")).toBe(16);
  });

  it.each([
    undefined,
    "",
    " ",
    "0",
    "-1",
    "1.5",
    "abc",
    "4cores",
    "4GiB",
    "0-3",
    "1,2",
    "1e3",
    "9007199254740992",
  ])("ignores invalid CPU limit %s", (limit) => {
    expect(parseProjectResourceLimit("cpu", limit)).toBeUndefined();
  });

  it("converts project memory limits to bytes", () => {
    expect(parseProjectResourceLimit("memory", "4GiB")).toBe(4 * 2 ** 30);
    expect(parseProjectResourceLimit("memory", "2GB")).toBe(2 * 10 ** 9);
    expect(parseProjectResourceLimit("memory", "512MiB")).toBe(512 * 2 ** 20);
  });

  it.each([undefined, "", " ", "0GiB", "-1GiB", "abc", "50%", "4"])(
    "ignores invalid memory limit %s",
    (limit) => {
      expect(parseProjectResourceLimit("memory", limit)).toBeUndefined();
    },
  );
});
