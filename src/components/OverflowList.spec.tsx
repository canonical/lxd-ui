import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import OverflowList from "./OverflowList";

describe("OverflowList", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  const items = ["alpha", "beta", "gamma"].map((name) => ({
    key: name,
    content: name,
  }));

  const openMenu = async () => {
    const toggle = container.querySelector("button");
    await act(async () => {
      toggle?.click();
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });
    return document.querySelector('[role="dialog"]');
  };

  it("shows all items when they fit", () => {
    act(() => {
      root.render(
        <OverflowList items={items} label="instances" collapseAbove={3} />,
      );
    });

    expect(container.textContent).toBe("alphabetagamma");
    expect(container.querySelector("button")).toBeNull();
  });

  it("shows the first item and the hidden ones in a dialog", async () => {
    act(() => {
      root.render(
        <OverflowList items={items} label="instances" collapseAbove={2} />,
      );
    });

    const toggle = container.querySelector("button");
    expect(container.textContent).toBe("alpha+2");
    expect(toggle?.getAttribute("aria-label")).toBe("Show 2 more instances");
    expect(toggle?.getAttribute("aria-haspopup")).toBe("dialog");
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");

    const dialog = await openMenu();
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
    expect(dialog?.getAttribute("aria-label")).toBe("Instances");
    expect(dialog?.textContent).toBe("betagamma");
  });

  it("shows more than one item before the toggle", async () => {
    act(() => {
      root.render(
        <OverflowList
          items={[...items, { key: "delta", content: "delta" }]}
          label="instances"
          collapseAbove={3}
        />,
      );
    });

    expect(container.textContent).toBe("alphabeta+2");
    const dialog = await openMenu();
    expect(dialog?.textContent).toBe("gammadelta");
  });

  it("collapses above one item and reuses the content in the menu", async () => {
    act(() => {
      root.render(
        <OverflowList
          items={items.map(({ key, content }) => ({ key, content }))}
          label="instances"
        />,
      );
    });

    expect(container.textContent).toBe("alpha+2");
    const dialog = await openMenu();
    expect(dialog?.textContent).toBe("betagamma");
  });
});
