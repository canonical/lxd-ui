import { cronToTextLines } from "./helpers";

describe("cronToTextLines", () => {
  it("describes a cron expression", () => {
    expect(cronToTextLines("0 2 * * *")).toEqual(["At 02:00"]);
  });

  it("describes an alias", () => {
    expect(cronToTextLines("@hourly")).toEqual(["Every hour"]);
  });

  it("describes a comma-separated list", () => {
    expect(cronToTextLines("@daily, @weekly")).toEqual([
      "At 00:00",
      "At 00:00, only on Sunday",
    ]);
  });

  it("describes a list of cron expressions", () => {
    expect(cronToTextLines("0 2 * * *, 0 14 * * 3")).toEqual([
      "At 02:00",
      "At 14:00, only on Wednesday",
    ]);
  });

  it("describes a step", () => {
    expect(cronToTextLines("0 */2 * * *")).toEqual([
      "On the hour, every 2 hours",
    ]);
  });

  it("keeps commas inside a cron expression", () => {
    expect(cronToTextLines("0 2 * * 1,3")).toEqual([
      "At 02:00, only on Monday and Wednesday",
    ]);
  });

  it("falls back to the raw text", () => {
    expect(cronToTextLines("not a schedule")).toEqual(["not a schedule"]);
  });

  it("falls back to the raw text for one part of a list", () => {
    expect(cronToTextLines("@daily, not a schedule")).toEqual([
      "At 00:00",
      "not a schedule",
    ]);
  });
});
