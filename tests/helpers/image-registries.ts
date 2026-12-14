import { expect, test, type LxdVersions } from "../fixtures/lxd-test";
import type { Page } from "@playwright/test";
import { gotoURL } from "./navigate";
import { randomNameSuffix } from "./name";
import { dismissNotification } from "./notification";
import { searchEntityListPage } from "./search";

export const randomImageRegistryName = () => {
  return `playwright-image-registry-${randomNameSuffix()}`;
};

export const skipIfImageRegistriesNotSupported = (lxdVersion: LxdVersions) => {
  test.skip(lxdVersion !== "latest-edge", "Image registries are not available");
};

export const visitImageRegistries = async (page: Page) => {
  await gotoURL(page, `/ui/image-registries`);
  await expect(page.getByText("Create registry")).toBeVisible();
};

export const visitImageRegistry = async (page: Page, name: string) => {
  await visitImageRegistries(page);
  await searchEntityListPage(page, name);
  await page
    .getByRole("row")
    .filter({ hasText: name })
    .getByRole("rowheader", { name: "Name" })
    .getByRole("link")
    .click();
  await expect(
    page.getByRole("button").filter({ hasText: "Edit registry" }),
  ).toBeVisible();
};

export const createImageRegistry = async (
  page: Page,
  name: string,
  protocol: "SimpleStreams" | "LXD",
  config: { url?: string; cluster?: string; sourceProject?: string } = {},
) => {
  await visitImageRegistries(page);
  await page.getByText("Create registry").click();
  const sidePanel = page.getByLabel("Side panel");
  await sidePanel.getByLabel("Name").fill(name);
  await sidePanel.getByRole("radio", { name: protocol }).check({ force: true });

  if (protocol === "SimpleStreams" && config.url) {
    await expect(
      sidePanel.getByRole("textbox", {
        name: "Project within source cluster",
        exact: true,
      }),
    ).not.toBeVisible();
    await expect(
      sidePanel.getByRole("button", { name: /Source cluster$/ }),
    ).not.toBeVisible();

    await sidePanel.getByLabel("Server").fill(config.url);
  }

  if (protocol === "LXD" && config.cluster && config.sourceProject) {
    await expect(sidePanel.getByLabel("Server")).not.toBeVisible();
    const sourceCluster = sidePanel.getByRole("button", {
      name: /Source cluster$/,
    });
    await sourceCluster.click();
    await page
      .getByRole("option")
      .filter({ has: page.getByTitle(config.cluster, { exact: true }) })
      .click();
    await expect(sourceCluster).toHaveText(config.cluster);

    await sidePanel
      .getByRole("textbox", {
        name: "Project within source cluster",
        exact: true,
      })
      .fill(config.sourceProject);
  }

  await sidePanel.getByRole("button", { name: "Create", exact: true }).click();
  await dismissNotification(page, `Image registry ${name} created.`);
};

export const deleteImageRegistry = async (page: Page, name: string) => {
  await visitImageRegistry(page, name);
  await page.getByRole("button", { name: "Delete registry" }).click();
  await page
    .getByRole("dialog", { name: "Confirm delete", exact: true })
    .getByRole("button", { name: "Delete registry", exact: true })
    .click();
  await dismissNotification(page, `Image registry ${name} deleted.`);
};

export const openImageRegistryEditPanel = async (page: Page, name: string) => {
  await visitImageRegistry(page, name);
  await page.getByRole("button").filter({ hasText: "Edit registry" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Edit image registry Help",
      exact: true,
    }),
  ).toBeVisible();
};

export const validateRegistryRow = async (
  page: Page,
  registryName: string,
  field: string,
  value: string,
) => {
  const row = page.getByRole("row").filter({ hasText: registryName });
  await expect(row.getByLabel(field)).toContainText(value);
};

export const validateRegistryDetailRow = async (
  page: Page,
  field: string,
  value: string,
) => {
  const panel = page.getByRole("tabpanel", { name: "Configuration" });
  await expect(
    panel.locator("tr").filter({ hasText: field }).locator("td"),
  ).toContainText(value);
};

export const createAndValidateLxdRegistry = async (
  page: Page,
  clusterName: string,
): Promise<void> => {
  const projectName = "default";
  const registryName = randomImageRegistryName();
  await createImageRegistry(page, registryName, "LXD", {
    cluster: clusterName,
    sourceProject: projectName,
  });

  await validateRegistryRow(
    page,
    registryName,
    "Protocol",
    `lxdCluster: ${clusterName} Project: ${projectName}`,
  );
  await validateRegistryRow(page, registryName, "Built-in", "No");
  await validateRegistryRow(page, registryName, "Public", "No");

  await deleteImageRegistry(page, registryName);
};
