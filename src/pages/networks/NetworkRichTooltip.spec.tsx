import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { MemoryRouter as MemoryRouterDom } from "react-router-dom";
import { useNetwork, useNetworkState } from "context/useNetworks";
import type { LxdNetwork } from "types/network";
import NetworkRichTooltip from "./NetworkRichTooltip";

vi.mock("context/useNetworks", () => ({
  useNetwork: vi.fn(),
  useNetworkState: vi.fn(),
  useNetworkFromClusterMembers: () => ({ data: undefined }),
}));

const createOvnNetwork = (config: LxdNetwork["config"]): LxdNetwork => ({
  name: "ovn-net",
  description: "",
  type: "ovn",
  managed: true,
  status: "Created",
  locations: [],
  config,
  used_by: [],
});

describe("NetworkRichTooltip", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    vi.mocked(useNetworkState).mockReturnValue({
      data: undefined,
    } as unknown as ReturnType<typeof useNetworkState>);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.clearAllMocks();
  });

  const renderTooltip = (config: LxdNetwork["config"]) => {
    vi.mocked(useNetwork).mockReturnValue({
      data: createOvnNetwork(config),
      isLoading: false,
      error: null,
    } as unknown as ReturnType<typeof useNetwork>);

    act(() => {
      root.render(
        <MemoryRouter>
          <MemoryRouterDom>
            <NetworkRichTooltip
              networkName="ovn-net"
              projectName="default"
              networkUrl="/ui/project/default/network/ovn-net"
            />
          </MemoryRouterDom>
        </MemoryRouter>,
      );
    });
  };

  it("renders trimmed ACL names and links without empty entries", () => {
    renderTooltip({ "security.acls": "default, test-acl,  " });

    const aclLinks = Array.from(
      container.querySelectorAll<HTMLAnchorElement>('a[href*="/network-acl/"]'),
    );

    expect(aclLinks).toHaveLength(2);
    expect(aclLinks.map((link) => link.textContent)).toEqual([
      "default",
      "test-acl",
    ]);
    expect(aclLinks.map((link) => link.getAttribute("href"))).toEqual([
      "/ui/project/default/network-acl/default",
      "/ui/project/default/network-acl/test-acl",
    ]);
  });

  it("renders a dash when security.acls is blank or omitted", () => {
    for (const config of [{ "security.acls": " ,  " }, {}]) {
      renderTooltip(config);

      const aclLinks = container.querySelectorAll('a[href*="/network-acl/"]');
      expect(aclLinks).toHaveLength(0);

      const aclRow = Array.from(container.querySelectorAll("tr")).find((row) =>
        row.textContent?.includes("ACLs"),
      );
      expect(aclRow?.textContent).toContain("-");
    }
  });
});
