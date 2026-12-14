import type { Page } from "@playwright/test";
import { randomNameSuffix } from "./name";
import { gotoURL } from "./navigate";
import { expect } from "../fixtures/lxd-test";
import { visitLocalImages } from "./images";
import { searchEntityListPage } from "./search";
import { dismissNotification } from "./notification";
import { runCommand } from "./shell";
import { getLxcCmd } from "./auth";

export const DEFAULT_IMAGE = "alpine/3.24/cloud";
export const UBUNTU_MINIMAL_IMAGE = "26.04";
export const UBUNTU_DESKTOP_IMAGE = "ubuntu/26.04/desktop";

export const randomInstanceName = (): string => {
  return `playwright-instance-${randomNameSuffix()}`;
};

export const randomImageName = (): string => {
  return `playwright-image-${randomNameSuffix()}`;
};

export const selectAllInstances = async (page: Page) => {
  await page.getByLabel("multiselect rows").first().click();
  await page.getByRole("menuitem", { name: "Select all instances" }).click();
};

export const visitCreateInstancePage = async (
  page: Page,
  project = "default",
) => {
  await gotoURL(page, `/ui/project/${project}`);
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("link", { name: "Instances", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Create instance" }).click();
};

export const createInstance = async (
  page: Page,
  instance: string,
  type = "container",
  project = "default",
  image = DEFAULT_IMAGE,
) => {
  await visitCreateInstancePage(page, project);
  await page.getByLabel("Instance name").click();
  await page.getByLabel("Instance name").fill(instance);
  await page.getByRole("button", { name: "* Base image" }).click();
  const dialog = page.getByRole("dialog", { name: "Select base image" });

  if (image === UBUNTU_MINIMAL_IMAGE) {
    await dialog.getByRole("button", { name: "Registry" }).click();
    await page
      .getByRole("option", { name: "ubuntu-minimal", exact: true })
      .click();
  }

  await dialog.getByRole("combobox", { name: "Type" }).selectOption(type);
  await page.getByPlaceholder("Search an image").click();
  await page.getByPlaceholder("Search an image").fill(image);
  await page
    .getByRole("row")
    .filter({ hasNotText: "Cached" })
    .getByRole("button", { name: "Select" })
    .first()
    .click();

  if (project !== "default") {
    await page.getByText("Disk", { exact: true }).click();
    await page.getByRole("button", { name: "Edit" }).click();
  }

  await page.getByRole("button", { name: "Create" }).first().click();

  await dismissNotification(page, `Created instance ${instance}.`);
};

export const visitInstance = async (
  page: Page,
  instance: string,
  project = "default",
) => {
  await gotoURL(page, `/ui/project/${project}/instances`);
  await searchEntityListPage(page, instance);
  await page.getByRole("link", { name: instance }).first().click();
  await expect(page.getByText(`Instances${instance}`)).toBeVisible();
};

export const editInstance = async (page: Page, instance: string) => {
  await visitInstance(page, instance);
  await page.getByTestId("tab-link-Configuration").click();
};

export const saveInstance = async (
  page: Page,
  instance: string,
  changeCount: number,
) => {
  const name =
    changeCount === 1 ? "Save 1 change" : `Save ${changeCount} changes`;
  await page.getByRole("button", { name }).click();
  await dismissNotification(page, `Instance ${instance} updated.`);
};

export const forceStopInstance = async (
  page: Page,
  instance: string,
  project = "default",
) => {
  await visitInstance(page, instance, project);
  await page.getByRole("button", { name: "Stop" }).click();
  await page.getByText("Force stop").click();
  await page.getByText("Stop", { exact: true }).click();
  await dismissNotification(page, `Instance ${instance} stopped.`);
};

export const deleteInstance = async (
  page: Page,
  instance: string,
  project = "default",
) => {
  await visitInstance(page, instance, project);
  const stopButton = page.getByRole("button", { name: "Stop", exact: true });
  if (await stopButton.isEnabled()) {
    await page.keyboard.down("Shift");
    await stopButton.click();
    await page.keyboard.up("Shift");
    await expect(page.getByText(`Instance ${instance} stopped.`)).toBeVisible();
  }
  await page.getByRole("button", { name: "Delete" }).click();
  await page
    .getByRole("dialog", { name: "Confirm delete" })
    .getByRole("button", { name: "Delete" })
    .click();
  await dismissNotification(page, `Instance ${instance} deleted.`);
};

export const renameInstance = async (
  page: Page,
  oldName: string,
  newName: string,
) => {
  await visitInstance(page, oldName);
  await page.locator("li", { hasText: oldName }).click();
  await page.getByRole("textbox").press("Control+a");
  await page.getByRole("textbox").fill(newName);
  await page.getByRole("button", { name: "Save" }).click();
  await dismissNotification(page, `Instance ${oldName} renamed to ${newName}.`);
};

export const createAndStartInstance = async (
  page: Page,
  instance: string,
  type = "container",
) => {
  await gotoURL(page, "/ui/");
  await page
    .getByRole("link", { name: "Instances", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Create instance" }).click();
  await page.getByLabel("Instance name").click();
  await page.getByLabel("Instance name").fill(instance);
  await page.getByRole("button", { name: "* Base image" }).click();
  await page
    .getByRole("dialog", { name: "Select base image" })
    .getByRole("combobox", { name: "Type" })
    .selectOption(type);
  await page.getByPlaceholder("Search an image").click();
  await page.getByPlaceholder("Search an image").fill(DEFAULT_IMAGE);
  await page
    .getByRole("row")
    .filter({ hasNotText: "Cached" })
    .getByRole("button", { name: "Select" })
    .click();
  await page.getByRole("button", { name: "Create and start" }).first().click();
  await page.getByText(`Created and started instance ${instance}.`).waitFor();
};

export const visitAndStartInstance = async (page: Page, instance: string) => {
  await visitInstance(page, instance);

  const startButton = page.getByRole("button", { name: "Start", exact: true });
  const stopButton = page.getByRole("button", { name: "Stop", exact: true });

  // Wait for action buttons to settle: either instance can be started, or it is already running.
  await expect(async () => {
    const startEnabled = await startButton.isEnabled();
    const stopEnabled = await stopButton.isEnabled();
    expect(startEnabled || stopEnabled).toBe(true);
  }).toPass();

  // If Stop is enabled, the instance is already running and no start action is needed.
  if (await stopButton.isEnabled()) {
    return;
  }

  await startButton.click();
  await dismissNotification(page, `Instance ${instance} started.`);
};

export const visitAndStopInstance = async (page: Page, instance: string) => {
  await visitInstance(page, instance);
  const stopButton = page.getByRole("button", { name: "Stop", exact: true });
  if (await stopButton.isEnabled()) {
    await page.keyboard.down("Shift");
    await stopButton.click();
    await page.keyboard.up("Shift");
    await dismissNotification(page, `Instance ${instance} stopped.`);
  }
};

export const createImageFromInstance = async (
  page: Page,
  instance: string,
  imageAlias: string,
) => {
  await removeCustomImages(page);
  await visitInstance(page, instance);
  await page.getByRole("button", { name: "Create image" }).click();
  await page.getByLabel("Alias").fill(imageAlias);
  await page
    .getByLabel("Create image from instance")
    .getByRole("button", { name: "Create image" })
    .click();
  await dismissNotification(page, `Image created from instance ${instance}.`);
};

export const removeCustomImages = async (page: Page) => {
  // remove all custom images created during previous runs
  // to avoid failures on retries due to fingerprint conflicts
  await visitLocalImages(page, "default");
  const rows = await page.locator("#image-table tbody tr").all();
  for (const row of rows) {
    const cachedContent = await row.getByLabel("Cached").innerText();
    // custom images are not cached
    if (cachedContent === "No") {
      await page.keyboard.down("Shift");
      await row.getByRole("button", { name: "Delete" }).click();
      await page.keyboard.up("Shift");
      await dismissNotification(page, `deleted`);
    }
  }
};

export const migrateInstanceRootStorage = async (
  page: Page,
  instance: string,
  pool: string,
) => {
  await visitInstance(page, instance);
  await page.getByRole("button", { name: "Migrate" }).click();
  await page
    .getByRole("button", { name: "Move instance root storage" })
    .click();
  await page
    .getByRole("row")
    .filter({ hasText: pool })
    .getByRole("button", { name: "Select" })
    .click();
  await page
    .getByLabel("Confirm migration")
    .getByRole("button", { name: "Migrate", exact: true })
    .click();
  await dismissNotification(
    page,
    `Instance ${instance} root storage successfully moved to pool ${pool}.`,
  );
};

export const getInstanceCount = (project: string): number => {
  const lxc = getLxcCmd();
  const instances = JSON.parse(
    runCommand(`${lxc} list --project ${project} --format json`),
  ) as Array<{ status: string }>;

  return instances.length;
};

// the cells carry an aria-label, so every row's accessible name is "Key Value";
// match on the cell contents instead
export const userKeyRow = (page: Page, key: string, value: string) => {
  return page
    .locator(".user-key-list-table tbody tr")
    .filter({ has: page.locator(`.key:text-is("${key}")`) })
    .filter({ has: page.locator(`.value:text-is("${value}")`) });
};

export const addUserKey = async (
  page: Page,
  index: number,
  key: string,
  value: string,
) => {
  await page.getByRole("button", { name: "Add user key" }).click();
  // adding a row focuses its key input
  await expect(
    page.getByLabel(`User key ${index}`, { exact: true }),
  ).toBeFocused();
  await page.getByLabel(`User key ${index}`, { exact: true }).fill(key);
  await page.getByLabel(`User key value ${index}`).fill(value);
};
