import type { LxdProfile } from "types/profile";
import { profileMatchesQuery } from "./profileFilter";

const profile = {
  name: "web-profile",
  description: "Frontend web configuration",
  config: {
    "user.owner": "Alice",
    "user.team": "blue",
  },
} as unknown as LxdProfile;

describe("profileMatchesQuery", () => {
  it("matches the name and description", () => {
    expect(profileMatchesQuery(profile, "web")).toBe(true);
    expect(profileMatchesQuery(profile, "frontend")).toBe(true);
    expect(profileMatchesQuery(profile, "database")).toBe(false);
  });

  it("matches a config key with its value", () => {
    expect(profileMatchesQuery(profile, "user.owner=alice")).toBe(true);
    expect(profileMatchesQuery(profile, "user.team=red")).toBe(false);
  });

  it("matches profiles without the key when the value is empty", () => {
    expect(profileMatchesQuery(profile, "user.backup=")).toBe(true);
    expect(profileMatchesQuery(profile, "user.owner=")).toBe(false);
  });

  it("negates a query starting with an exclamation mark", () => {
    expect(profileMatchesQuery(profile, "!web")).toBe(false);
    expect(profileMatchesQuery(profile, "!database")).toBe(true);
    expect(profileMatchesQuery(profile, "!user.team=blue")).toBe(false);
    expect(profileMatchesQuery(profile, "!user.team=red")).toBe(true);
    expect(profileMatchesQuery(profile, "!user.backup=")).toBe(false);
  });

  it("treats a lone exclamation mark as a plain search", () => {
    expect(profileMatchesQuery(profile, "!")).toBe(false);
  });
});
