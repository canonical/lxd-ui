import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useCurrentProject } from "context/useCurrentProject";
import { useResources } from "context/useResources";
import type { InstanceAndProfileFormikProps } from "types/forms/instanceAndProfileFormProps";
import { CpuLimitAvailable } from "./CpuLimitAvailable";

vi.mock("context/useIsClustered", () => ({
  useIsClustered: () => false,
}));

vi.mock("context/useResources", () => ({
  useResources: vi.fn(),
}));

vi.mock("context/useCurrentProject", () => ({
  useCurrentProject: vi.fn(),
}));

vi.mock("@canonical/react-components", () => ({
  useNotify: () => ({ failure: vi.fn() }),
}));

vi.mock("components/ResourceLimitIcon", () => ({
  ResourceLimitIcon: ({
    source,
    sourceType,
  }: {
    source: string;
    sourceType?: string;
  }) => (
    <span data-testid="resource-limit-source">
      {sourceType}:{source}
    </span>
  ),
}));

const createFormikStub = () =>
  ({
    values: {
      entityType: "instance",
      isCreating: true,
      target: undefined,
    },
  }) as unknown as InstanceAndProfileFormikProps;

describe("CpuLimitAvailable", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    vi.mocked(useResources).mockReturnValue({
      data: { cpu: { total: 16 }, memory: { total: 1024 } },
      error: null,
      isLoading: false,
    } as unknown as ReturnType<typeof useResources>);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.clearAllMocks();
  });

  const renderWithProjectConfig = (
    name: string,
    config: Record<string, string>,
  ) => {
    vi.mocked(useCurrentProject).mockReturnValue({
      project: { name, description: "", config },
    } as unknown as ReturnType<typeof useCurrentProject>);

    act(() => {
      root.render(<CpuLimitAvailable formik={createFormikStub()} />);
    });
  };

  it("caps the CPU cores hint using the project limits.cpu value", () => {
    renderWithProjectConfig("limited-project", { "limits.cpu": "4" });

    expect(container.textContent).toContain("Total number of CPU cores: 4");
    expect(
      container.querySelector('[data-testid="resource-limit-source"]')
        ?.textContent,
    ).toBe("project:limited-project");
  });

  it("falls back to host cores when project limits.cpu exceeds host capacity", () => {
    renderWithProjectConfig("high-limit-project", { "limits.cpu": "32" });

    expect(container.textContent).toContain("Total number of CPU cores: 16");
    expect(
      container.querySelector('[data-testid="resource-limit-source"]'),
    ).toBeNull();
  });

  it("ignores invalid limits.cpu values", () => {
    for (const invalidCpuLimit of ["4GiB", "0"]) {
      renderWithProjectConfig("invalid-limit-project", {
        "limits.cpu": invalidCpuLimit,
      });

      expect(container.textContent).toContain("Total number of CPU cores: 16");
      expect(
        container.querySelector('[data-testid="resource-limit-source"]'),
      ).toBeNull();
    }
  });

  it("reads limits.cpu rather than limits.memory in cpu mode", () => {
    renderWithProjectConfig("memory-only-project", {
      "limits.memory": "2GiB",
    });

    expect(container.textContent).toContain("Total number of CPU cores: 16");
    expect(
      container.querySelector('[data-testid="resource-limit-source"]'),
    ).toBeNull();
  });
});
