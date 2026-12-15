import { test, expect, type Page } from "@playwright/test";
import { STORAGE_STATE_BY_ROLE } from "../../utils/authConfig";
import { enterDateTimeInDatePicker, selectItemById, waitForSpinner } from "../../utils/helpers";

/**
 * Tests for Investigation Task Attachment functionality
 * Verifies the attachment modal's validation and media fields, and that the option to also
 * upload a photo to a party is only offered on investigations with parties, and shows,
 * validates and clears as it is toggled
 */
test.describe("Investigation Task Attachments", () => {
  test.use({ storageState: STORAGE_STATE_BY_ROLE.COS });
  test.describe.configure({ mode: "serial" });

  const partyFirstName = "Pat";
  const partyLastName = "Photo";
  const partyName = "PHOTO, Pat";

  // Captured from the urls the tests land on, then reused by the tests that follow
  let investigationUrl = "";
  let taskUrl = "";

  const openTaskAttachmentModal = async (page: Page) => {
    await page.goto(taskUrl);
    await waitForSpinner(page);
    await page.locator("#add-task-attachment").first().click();

    const modal = page.locator(".modal").first();
    await expect(modal).toBeVisible();
    return modal;
  };

  test("it creates an investigation with a task", async ({ page }) => {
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
    await page.locator("#description").fill("Task attachment upload to party test investigation");

    const createMutationPromise = page.waitForResponse(
      (response) =>
        response.url().includes("/graphql") &&
        (response.request().postData()?.includes("CreateInvestigation") ?? false),
      { timeout: 15000 },
    );

    await page.locator("#details-screen-save-button-top").click();
    await createMutationPromise;
    await expect(page).toHaveURL(/\/investigation\/[a-f0-9-]+$/i, { timeout: 30000 });
    investigationUrl = page.url();

    await page.locator("#tasks").click();
    await page.locator("#add-task-button").click();

    await selectItemById("task-detail-edit-category", "Admin", page);
    await page.locator("#task-detail-edit-subject").fill("Upload to party test task");
    await selectItemById("task-detail-edit-officer", "TestAcct, ENV", page);
    await page.locator("#task-detail-edit-description").fill("Upload to party test task description");

    const taskModal = page.locator(".modal").first();
    const createButton = taskModal.locator("button", { hasText: /Create/i }).first();
    await expect(createButton).toBeEnabled();
    await createButton.click({ force: true });
    await expect(page.locator(".Toastify__toast-body", { hasText: "Task created successfully" })).toBeVisible();

    await expect(page).toHaveURL(/\/task\/[0-9a-f-]{36}$/, { timeout: 15000 });
    taskUrl = page.url();
  });

  test("it validates required fields", async ({ page }) => {
    const modal = await openTaskAttachmentModal(page);

    await modal.locator("button", { hasText: /^Save$/ }).click();

    await expect(modal.locator(".error-message", { hasText: "At least one file is required" })).toBeVisible();
    await expect(modal.locator(".error-message", { hasText: "File type is required" })).toBeVisible();
    await expect(modal.locator(".error-message", { hasText: "Title is required" })).toBeVisible();
    await expect(modal.locator(".error-message", { hasText: "Description is required" })).toBeVisible();
  });

  test("it only shows the media fields for audio, video and photos", async ({ page }) => {
    const modal = await openTaskAttachmentModal(page);
    const takenBy = modal.locator("#taken-by-select");
    const location = modal.locator("#location");

    await selectItemById("file-type-select", "Document", page);
    await expect(takenBy).toHaveCount(0);
    await expect(location).toHaveCount(0);

    for (const mediaType of ["Audio", "Video", "Photo"]) {
      await selectItemById("file-type-select", mediaType, page);
      await expect(takenBy).toBeVisible();
      await expect(location).toBeVisible();
    }
  });

  test("it closes the modal on cancel", async ({ page }) => {
    const modal = await openTaskAttachmentModal(page);

    await modal.locator("button", { hasText: /^Cancel$/ }).click();

    await expect(page.locator(".modal")).toHaveCount(0);
  });

  test("it hides the party option when the investigation has no parties", async ({ page }) => {
    const modal = await openTaskAttachmentModal(page);

    await selectItemById("file-type-select", "Photo", page);

    await expect(modal.locator("#upload-to-party-checkbox")).toHaveCount(0);
  });

  test("it adds a party to the investigation", async ({ page }) => {
    await page.goto(investigationUrl);
    await expect(page.locator("h1.comp-box-complaint-id")).not.toContainText("Unknown", { timeout: 15000 });
    await page.locator("#parties").click();
    await page.locator("#add-party-button").click();

    await page.waitForURL(/\/investigation\/[^/]+\/party\/add$/);

    await selectItemById("party-type-select", "Person", page);
    await page.locator("#FirstName").fill(partyFirstName);
    await page.locator("#LastName").fill(partyLastName);
    await selectItemById("party-role-select", "Party of Interest", page);

    await page.locator("#party-save-button").click();

    await page.waitForURL(/\/investigation\/[^/]+\/party\/[^/]+$/);
    await expect(page.locator(".comp-box-complaint-id").getByText(partyName, { exact: true }).first()).toBeVisible();
  });

  test("it only offers the party option for photos", async ({ page }) => {
    const modal = await openTaskAttachmentModal(page);
    const checkbox = modal.locator("#upload-to-party-checkbox");

    await selectItemById("file-type-select", "Document", page);
    await expect(checkbox).toHaveCount(0);

    await selectItemById("file-type-select", "Photo", page);
    await expect(checkbox).toBeVisible();

    // Changing away from a photo removes the option again
    await selectItemById("file-type-select", "Video", page);
    await expect(checkbox).toHaveCount(0);
  });

  test("it shows the party fields and notice and requires a party", async ({ page }) => {
    const modal = await openTaskAttachmentModal(page);

    await selectItemById("file-type-select", "Photo", page);

    await expect(modal.locator("#upload-party-select")).toHaveCount(0);
    await expect(modal.locator("#upload-to-party-alert")).toHaveCount(0);

    await modal.locator("#upload-to-party-checkbox").check();

    await expect(modal.locator("#upload-party-select")).toBeVisible();
    await expect(modal.locator("#upload-to-party-alert")).toContainText("visible to all NatSuite users");

    // Selecting then clearing the party triggers the required validation
    await selectItemById("upload-party-select", partyName, page);
    await expect(modal.locator("#upload-party-select")).toContainText(partyName);
    await modal.locator("#upload-party-select input").focus();
    await page.keyboard.press("Backspace");

    await expect(modal.locator(".error-message", { hasText: "Party is required" })).toBeVisible();
  });

  test("it clears the party when the option is unchecked", async ({ page }) => {
    const modal = await openTaskAttachmentModal(page);

    await selectItemById("file-type-select", "Photo", page);

    const checkbox = modal.locator("#upload-to-party-checkbox");
    await checkbox.check();
    await selectItemById("upload-party-select", partyName, page);
    await expect(modal.locator("#upload-party-select")).toContainText(partyName);

    await checkbox.uncheck();
    await expect(modal.locator("#upload-party-select")).toHaveCount(0);
    await expect(modal.locator("#upload-to-party-alert")).toHaveCount(0);

    // Re-checking starts with no party selected
    await checkbox.check();
    await expect(modal.locator("#upload-party-select")).toContainText("Select party");
  });
});
