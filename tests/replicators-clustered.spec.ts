import { expect, test } from "./fixtures/lxd-test";
import { getRemoteClusterVm, skipIfNotClustered } from "./helpers/cluster";
import { randomLinkName } from "./helpers/cluster-links";
import { randomInstanceName } from "./helpers/instances";
import { promoteProjectToLeader, randomProjectName } from "./helpers/projects";
import {
  createReplicator,
  deleteAllAfterReplicatorTest,
  deleteReplicatorFromDetailPage,
  editReplicatorSidePanel,
  randomReplicatorName,
  runReplicatorFromDetailPage,
  setRemoteProjectInstanceLimit,
  setupProjectsForReplicator,
} from "./helpers/replicators";
import { runCommand } from "./helpers/shell";

test("Replicator", async ({ page }, testInfo) => {
  skipIfNotClustered(testInfo.project.name);

  const project = randomProjectName();
  const instance = randomInstanceName();
  const clusterLink = randomLinkName();

  await setupProjectsForReplicator(page, project, instance, clusterLink);

  const replicator = randomReplicatorName();
  await createReplicator(page, replicator, clusterLink, project);
  await promoteProjectToLeader(page, project);

  const replicatorRow = page.getByRole("row").filter({ hasText: replicator });
  await replicatorRow.getByRole("link", { name: replicator }).click();
  await expect(page.getByRole("heading", { name: "General" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sync" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "Leader" })).toBeVisible();
  await expect(page.getByRole("gridcell", { name: clusterLink })).toBeVisible();
  await expect(
    page.getByRole("gridcell", { name: "Not configured" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Runs" })).toBeVisible();
  await expect(
    page.getByText("No run history found for this replicator."),
  ).toBeVisible();

  // Edit replicator from detail page before running it.
  const updatedDescription = "Replication schedule updated by Replicator test";
  const updatedSchedule = "30 2 * * *";
  await page.getByRole("button", { name: "Edit" }).click();
  await editReplicatorSidePanel(
    page,
    replicator,
    updatedDescription,
    updatedSchedule,
  );
  await expect(
    page.getByRole("gridcell", { name: updatedDescription }),
  ).toBeVisible();
  await expect(page.getByRole("gridcell", { name: "At 02:30" })).toBeVisible();

  await runReplicatorFromDetailPage(
    page,
    replicator,
    "Run",
    project,
    clusterLink,
  );

  const latestRun = page.getByRole("region", {
    name: "Latest successful run",
  });
  await expect(latestRun).toBeVisible();
  await expect(latestRun.getByRole("term")).toHaveText([
    "Completed",
    "Recovery point",
  ]);
  await expect(latestRun.getByRole("definition")).toHaveText([
    /\d{4}/,
    /\d{4}/,
  ]);
  await expect(latestRun.getByText("Completed", { exact: true })).toHaveCount(
    2,
  );
  await expect(latestRun.getByText(/^Started .*\d{4}/)).toBeVisible();

  // Verify instance was copied to the standby remote cluster.
  const remoteVm = getRemoteClusterVm();
  const replicatedInstance = runCommand(
    `lxc exec ${remoteVm} -- sh -c 'lxc list --project=${project} --format csv -c n | grep -x ${instance}'`,
  );
  expect(replicatedInstance.trim()).toBe(instance);

  // A full target project makes the copy step fail.
  setRemoteProjectInstanceLimit(project, "1");
  try {
    await runReplicatorFromDetailPage(
      page,
      replicator,
      "Run",
      project,
      clusterLink,
      "Failed",
    );
  } finally {
    setRemoteProjectInstanceLimit(project, "");
  }
  const failedRun = page.getByRole("region", {
    name: "Latest run",
    exact: true,
  });
  await expect(failedRun.getByText(/^Started .*\d{4}/)).toBeVisible();
  const instanceRow = failedRun.getByRole("row").filter({ hasText: instance });
  await expect(instanceRow.getByRole("cell")).toHaveText([
    "Failed",
    "Success",
    /^Failed/,
  ]);
  await instanceRow
    .getByRole("button", { name: `See error for ${instance}: Copy` })
    .click();
  const errorModal = page.getByRole("dialog", {
    name: `Copy failed: ${instance}`,
  });
  await expect(errorModal).toBeVisible();
  await errorModal.getByRole("button", { name: "Close active modal" }).click();
  await expect(errorModal).toHaveCount(0);
  await failedRun.getByRole("button", { name: "Instance status: All" }).click();
  const successOption = page
    .getByRole("dialog", { name: "Filter instances by status" })
    .getByLabel("Success", { exact: true });
  await successOption.click({ force: true });
  await expect(instanceRow).toHaveCount(0);
  await successOption.click({ force: true });
  await expect(instanceRow).toHaveCount(1);
  await expect(latestRun).toBeVisible();

  await deleteReplicatorFromDetailPage(page, replicator);

  // We should be back on the replicators list after detail-page deletion.
  await expect(replicatorRow).toHaveCount(0);
  await deleteAllAfterReplicatorTest(page, project, clusterLink, instance);
});
