import { test, expect, type Page } from "@playwright/test";
import { format } from "date-fns";
import { STORAGE_STATE_BY_ROLE } from "../../utils/authConfig";
import { enterDateTimeInDatePicker, openUpdateStatusModal, selectItemById, waitForSpinner } from "../../utils/helpers";

/**
 * Tests for exporting an investigation's parties and contraventions to PDF from the Parties and Contraventions tabs.
 *
 * Runs serially:
 *  - the parties and contraventions of a seeded open investigation are exported
 *  - an investigation is created and closed
 *  - the parties and contraventions of the closed investigation are exported (Add is disabled, Export is not)
 */
test.describe("Export Investigation Functionality", () => {
  test.use({ storageState: STORAGE_STATE_BY_ROLE.COS });
  test.describe.configure({ mode: "serial" }); // Ensure tests run in order

  // Seeded open investigation INV26-000003 (migration-investigation/test-only-migrations/R__data_investigations.sql)
  const OPEN_INVESTIGATION_PATH = "investigation/66dd3a1f-4bc5-4758-a986-a664b8d8f202";

  // Shared across the serial tests so the closed investigation tests operate on the same investigation
  let closedInvestigationUrl: string;

  const expectedFileName = (reportName: string, investigationName: string) =>
    `NatSuite_Investigation_${reportName}_${investigationName}_${format(new Date(), "yyMMdd")}.pdf`;

  // The investigation's name as shown in the header ("Investigation #INV26-000003")
  const getInvestigationName = async (page: Page): Promise<string> => {
    const header = page.locator("h1.comp-box-complaint-id");
    await expect(header).not.toContainText("Unknown", { timeout: 15000 });
    return (await header.innerText()).replace("Investigation #", "").trim();
  };

  // Clicks Export on the tab and checks the downloaded file name; the button is re-enabled once the PDF has downloaded
  const exportAndCheckFileName = async (page: Page, exportButtonId: string, fileName: string) => {
    const exportButton = page.locator(`#${exportButtonId}`);

    // Start waiting for download before clicking. Note no await.
    const downloadPromise = page.waitForEvent("download");
    await exportButton.click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe(fileName);
    await expect(exportButton).toBeEnabled();

    // Be sure to delete the files after every run by modifying this test if saving the file.
    await download.delete();
  };

  test("it exports the parties of an open investigation", async ({ page }) => {
    await page.goto(OPEN_INVESTIGATION_PATH);
    const investigationName = await getInvestigationName(page);
    await page.locator("#parties").click();

    await exportAndCheckFileName(page, "export-parties-button", expectedFileName("Parties", investigationName));
  });

  test("it creates and closes an investigation", async ({ page }) => {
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
    await page.locator("#description").fill("Investigation parties export test investigation");

    const createMutationPromise = page.waitForResponse(
      (response) =>
        response.url().includes("/graphql") &&
        (response.request().postData()?.includes("CreateInvestigation") ?? false),
      { timeout: 15000 },
    );

    await page.locator("#details-screen-save-button-top").click();
    await createMutationPromise;
    await expect(page).toHaveURL(/\/investigation\/[a-f0-9-]+$/i, { timeout: 30000 });

    closedInvestigationUrl = page.url();

    // No tasks or contraventions, so the investigation can be closed straight away
    await openUpdateStatusModal(page);
    const modal = page.locator(".modal", { hasText: "Update investigation status" }).first();
    await expect(modal).toBeVisible();
    await selectItemById("task-status-select", "Closed", page);

    const updateButton = modal.locator("button", { hasText: /^Update$/ });
    await expect(updateButton).toBeEnabled();
    await updateButton.click();

    await expect(
      page.locator(".Toastify__toast-body", { hasText: "Investigation status updated successfully" }),
    ).toBeVisible();
  });

  test("it exports the contraventions of an open investigation", async ({ page }) => {
    await page.goto(OPEN_INVESTIGATION_PATH);
    const investigationName = await getInvestigationName(page);
    await page.locator("#contraventions").click();

    await exportAndCheckFileName(
      page,
      "export-contraventions-button",
      expectedFileName("Contraventions", investigationName),
    );
  });

  test("it exports the parties of a closed investigation", async ({ page }) => {
    await page.goto(closedInvestigationUrl);
    await waitForSpinner(page);
    const investigationName = await getInvestigationName(page);
    await page.locator("#parties").click();

    // A closed investigation is read-only, but its parties can still be exported
    await expect(page.locator("#add-party-button")).toBeDisabled();
    await expect(page.locator("#export-parties-button")).toBeEnabled();

    await exportAndCheckFileName(page, "export-parties-button", expectedFileName("Parties", investigationName));
  });

  test("it exports the contraventions of a closed investigation", async ({ page }) => {
    await page.goto(closedInvestigationUrl);
    await waitForSpinner(page);
    const investigationName = await getInvestigationName(page);
    await page.locator("#contraventions").click();

    // A closed investigation is read-only, but its contraventions can still be exported
    await expect(page.locator("#details-screen-edit-button")).toBeDisabled();
    await expect(page.locator("#export-contraventions-button")).toBeEnabled();

    await exportAndCheckFileName(
      page,
      "export-contraventions-button",
      expectedFileName("Contraventions", investigationName),
    );
  });
});
