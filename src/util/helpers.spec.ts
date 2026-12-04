import { cronToText } from "./helpers";

describe("cronToText", () => {
  it("describes a cron expression", () => {
    expect(cronToText("0 2 * * *")).toBe("At 02:00");
  });

  it("describes an alias", () => {
    expect(cronToText("@hourly")).toBe("Every hour");
  });

  it("describes a comma-separated list", () => {
    expect(cronToText("@daily, @weekly")).toBe(
      "At 00:00; At 00:00, only on Sunday",
    );
  });

  it("describes a step", () => {
    expect(cronToText("0 */2 * * *")).toBe("On the hour, every 2 hours");
  });

  it("keeps commas inside a cron expression", () => {
    expect(cronToText("0 2 * * 1,3")).toBe(
      "At 02:00, only on Monday and Wednesday",
    );
  });

  it("falls back to the raw text", () => {
    expect(cronToText("not a schedule")).toBe("not a schedule");
  });
});
