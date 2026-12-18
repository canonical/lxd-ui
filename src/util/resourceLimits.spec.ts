import { parseProjectResourceLimit } from "./limits";
import { getResourceLimit } from "./resourceLimits";

describe("getResourceLimit", () => {
  it("caps available CPU cores at the project CPU limit", () => {
    const project = {
      name: "test-project",
      description: "",
      config: { "limits.cpu": "4" },
    };

    expect(
      getResourceLimit(
        [8, 16],
        undefined,
        project,
        parseProjectResourceLimit("cpu", project.config["limits.cpu"]),
      ),
    ).toEqual({
      min: 4,
      max: 4,
      sourceType: "project",
      sourceName: "test-project",
    });
  });
});
