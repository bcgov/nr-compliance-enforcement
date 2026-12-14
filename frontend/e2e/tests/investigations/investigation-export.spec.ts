import { test, expect, type Download, type Page } from "@playwright/test";
import { STORAGE_STATE_BY_ROLE } from "../../utils/authConfig";
import { enterDateTimeInDatePicker, openUpdateStatusModal, selectItemById, waitForSpinner } from "../../utils/helpers";

/**
 * Tests for exporting an entire investigation as a zip from the "More actions" menu in the investigation header.
 *
 * Runs serially:
 *  - an investigation is created; only contraventions and parties can be exported
 *  - a task is added; tasks become available and can be exported without contraventions and parties
 *  - a second investigation is created and closed; it can still be exported
 */
test.describe("Export Investigation Functionality", () => {
  test.use({ storageState: STORAGE_STATE_BY_ROLE.COS });
  test.describe.configure({ mode: "serial" }); // Ensure tests run in order

  // Shared across the serial tests so later tests operate on the investigations created earlier
  let openInvestigationUrl: string;
  let closedInvestigationUrl: string;

  const SECTIONS = [
    "attachments",
    "contraventionsAndParties",
    "partyProfiles",
    "tasks",
    "continuationReport",
    "exhibits",
  ] as const;

  // The investigation's name as shown in the header ("Investigation #INV26-000003")
  const getInvestigationName = async (page: Page): Promise<string> => {
    // Wait for the saved investigation's number; right after creating, the header still shows "Create investigation"
    const header = page.locator("h1.comp-box-complaint-id");
    await expect(header).toHaveText(/^Investigation #/, { timeout: 15000 });
    return (await header.innerText()).replace("Investigation #", "").trim();
  };

  // Creates an investigation from the first case in the list and returns its URL
  const createInvestigation = async (page: Page, description: string): Promise<string> => {
    await page.goto("/cases");
    await waitForSpinner(page);

    const firstCaseLink = page.locator("#case-list tbody tr").first().locator("a.comp-cell-link").first();
    const caseGuid = (await firstCaseLink.getAttribute("href"))?.replace("/case/", "");
    expect(caseGuid).toBeTruthy();

    await page.goto(`/case/${caseGuid}/createInvestigation`);
    await waitForSpinner(page);
    await expect(page.locator("h2", { hasText: /Investigation details/i })).toBeVisible();

    await selectItemById("community-select", "100 Mile House", page);
    await selectItemById("primary-investigator-select", "TestAcct, ENV", page);
    await selectItemById("supervisor-select", "TestAcct, ENV", page);
    await enterDateTimeInDatePicker(page, "investigation-discovery-date", "01", "13", "45");
    await page.locator("#description").fill(description);

    const createMutationPromise = page.waitForResponse(
      (response) =>
        response.url().includes("/graphql") &&
        (response.request().postData()?.includes("CreateInvestigation") ?? false),
      { timeout: 15000 },
    );

    await page.locator("#details-screen-save-button-top").click();
    await createMutationPromise;
    await expect(page).toHaveURL(/\/investigation\/[a-f0-9-]+$/i, { timeout: 30000 });

    return page.url();
  };

  // Opens the export modal from whichever header actions menu is shown for the current viewport
  // (the desktop "More actions" menu or the mobile actions menu, which share the same item ids)
  const openExportModal = async (page: Page) => {
    const desktopMenuToggle = page.locator(".comp-header-actions-desktop .dropdown-toggle");
    const mobileMenuToggle = page.locator(".comp-header-actions-mobile .dropdown-toggle");

    // Wait for whichever header layout is shown for the current viewport
    await expect(desktopMenuToggle.or(mobileMenuToggle).filter({ visible: true })).toBeVisible();

    const menuToggle = (await desktopMenuToggle.isVisible()) ? desktopMenuToggle : mobileMenuToggle;
    await menuToggle.click();

    const exportItem = page.locator("#export-investigation-button").filter({ visible: true });
    await expect(exportItem).toBeEnabled();
    await exportItem.click();

    const modal = page.locator(".modal", { hasText: "Export investigation" }).first();
    await expect(modal).toBeVisible();
    return modal;
  };

  // Checks each section's checkbox is enabled and ticked when available, and disabled and unticked when not
  const expectAvailableSections = async (page: Page, available: ReadonlyArray<(typeof SECTIONS)[number]>) => {
    for (const section of SECTIONS) {
      const checkbox = page.locator(`#export-investigation-${section}`);
      if (available.includes(section)) {
        await expect(checkbox).toBeEnabled();
        await expect(checkbox).toBeChecked();
      } else {
        await expect(checkbox).toBeDisabled();
        await expect(checkbox).not.toBeChecked();
      }
    }
  };

  // Clicks Export and returns the download once it starts
  const exportFromModal = async (page: Page): Promise<Download> => {
    const exportButton = page.locator("#export-investigation-modal-export-button");
    await expect(exportButton).toBeEnabled();

    // Start waiting for download before clicking. Note no await.
    const downloadPromise = page.waitForEvent("download");
    await exportButton.click();
    return downloadPromise;
  };

  test("it exports only contraventions and parties for a new investigation", async ({ page }) => {
    openInvestigationUrl = await createInvestigation(page, "Investigation export test investigation");
    const investigationName = await getInvestigationName(page);

    await openExportModal(page);
    await expectAvailableSections(page, ["contraventionsAndParties"]);

    const download = await exportFromModal(page);
    expect(download.suggestedFilename()).toBe(`Investigation ${investigationName}.zip`);

    // Be sure to delete the files after every run by modifying this test if saving the file.
    await download.delete();
  });

  test("it exports only the tasks once a task is added", async ({ page }) => {
    await page.goto(openInvestigationUrl);
    await waitForSpinner(page);
    const investigationName = await getInvestigationName(page);

    await page.locator("#tasks").click();
    await page.locator("#add-task-button").click();
    await selectItemById("task-detail-edit-category", "Admin", page);
    await page.locator("#task-detail-edit-subject").fill("Export test task");
    await selectItemById("task-detail-edit-officer", "TestAcct, ENV", page);
    await page.locator("#task-detail-edit-description").fill("Export test task description");

    const taskModal = page.locator(".modal").first();
    const createButton = taskModal.locator("button", { hasText: /Create/i }).first();
    await expect(createButton).toBeEnabled();
    await createButton.click({ force: true });
    await expect(page.locator(".Toastify__toast-body", { hasText: "Task created successfully" })).toBeVisible();

    // Creating a task opens the task's page, so go back to the investigation (which also reloads its tasks)
    await page.goto(openInvestigationUrl);
    await waitForSpinner(page);

    await openExportModal(page);
    await expectAvailableSections(page, ["contraventionsAndParties", "tasks"]);

    await page.locator("#export-investigation-contraventionsAndParties").uncheck();

    const download = await exportFromModal(page);
    expect(download.suggestedFilename()).toBe(`Investigation ${investigationName}.zip`);

    await download.delete();
  });

  test("it exports a closed investigation", async ({ page }) => {
    closedInvestigationUrl = await createInvestigation(page, "Investigation export closed test investigation");

    // No tasks or contraventions, so the investigation can be closed straight away
    await openUpdateStatusModal(page);
    const statusModal = page.locator(".modal", { hasText: "Update investigation status" }).first();
    await expect(statusModal).toBeVisible();
    await selectItemById("task-status-select", "Closed", page);

    const updateButton = statusModal.locator("button", { hasText: /^Update$/ });
    await expect(updateButton).toBeEnabled();
    await updateButton.click();
    await expect(
      page.locator(".Toastify__toast-body", { hasText: "Investigation status updated successfully" }),
    ).toBeVisible();

    await page.goto(closedInvestigationUrl);
    await waitForSpinner(page);
    const investigationName = await getInvestigationName(page);

    // A closed investigation is read-only, but it can still be exported
    await openExportModal(page);
    await expectAvailableSections(page, ["contraventionsAndParties"]);

    const download = await exportFromModal(page);
    expect(download.suggestedFilename()).toBe(`Investigation ${investigationName}.zip`);

    await download.delete();
  });
});
