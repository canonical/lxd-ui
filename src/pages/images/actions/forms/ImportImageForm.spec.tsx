import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createImageAlias, importImage } from "api/images";
import type { LxdOperationResponse } from "types/operation";
import ImportImageForm from "./ImportImageForm";

vi.mock("api/images", () => ({
  createImageAlias: vi.fn(),
  importImage: vi.fn(),
}));

vi.mock("context/eventQueue", () => ({
  useEventQueue: () => ({
    set: (_id: string, onSuccess: (event: unknown) => void) => {
      onSuccess({ metadata: { metadata: { fingerprint: "abc123" } } });
    },
  }),
}));

vi.mock("context/useProjects", () => ({
  useProject: () => ({ data: undefined }),
}));

vi.mock("util/entitlements/projects", () => ({
  useProjectEntitlements: () => ({ canCreateImageAliases: () => true }),
}));

describe("ImportImageForm", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    vi.mocked(createImageAlias).mockResolvedValue();
    vi.mocked(importImage).mockResolvedValue({
      metadata: { id: "operation-id" },
    } as LxdOperationResponse);
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.clearAllMocks();
  });

  const importWithAlias = async (alias: string) => {
    act(() => {
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter>
            <ImportImageForm close={vi.fn()} projectName="default" />
          </MemoryRouter>
        </QueryClientProvider>,
      );
    });

    const fileInput =
      document.querySelector<HTMLInputElement>("[name=fileList]");
    Object.defineProperty(fileInput, "files", {
      value: [new File(["image"], "image.tar.gz")],
    });
    await act(async () => {
      fileInput?.dispatchEvent(new Event("change", { bubbles: true }));
      await Promise.resolve();
    });

    const aliasInput = document.querySelector<HTMLInputElement>("[name=alias]");
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(aliasInput, alias);
      aliasInput?.dispatchEvent(new Event("input", { bubbles: true }));
      await Promise.resolve();
    });

    await act(async () => {
      document
        .querySelector("form")
        ?.dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true }),
        );
      await new Promise((resolve) => setTimeout(resolve));
    });
    expect(importImage).toHaveBeenCalledOnce();
  };

  it("trims the alias of the imported image", async () => {
    await importWithAlias(" my-image ");
    expect(createImageAlias).toHaveBeenCalledExactlyOnceWith(
      "abc123",
      "my-image",
      "default",
    );
  });

  it.each(["", "   "])("creates no alias for %j", async (alias) => {
    await importWithAlias(alias);
    expect(createImageAlias).not.toHaveBeenCalled();
  });
});
