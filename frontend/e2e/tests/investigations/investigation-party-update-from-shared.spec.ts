import { test, expect, type Page } from "@playwright/test";
import { STORAGE_STATE_BY_ROLE } from "../../utils/authConfig";
import { enterDateTimeInDatePicker, selectItemById, waitForSpinner } from "../../utils/helpers";

/**
 * Tests for updating an investigation party from the shared party it was published to
 * Verifies the not up-to-date alert appears once the shared party changes, that editing
 * is blocked while it shows, and that pulling the shared changes clears it
 */
test.describe("Investigation Party Update From Shared Party", () => {
  test.use({ storageState: STORAGE_STATE_BY_ROLE.COS });
  test.describe.configure({ mode: "serial" });

  // Not the parties spec's investigation: both files mutate their fixture's parties and run in parallel workers
  const INVESTIGATION_PATH = "investigation/66dd3a1f-4bc5-4758-a986-a664b8d8f201/";

  // Timestamp-derived so it can't collide with the published parties left behind by earlier runs
  const uniqueBusinessNumber = Date.now().toString().slice(-8);
  const businessName = `Cedar Ridge Contracting ${uniqueBusinessNumber}`;
  const updatedBusinessName = `${businessName} Updated`;

  // Captured from the urls and responses the tests land on, then reused by the tests that follow
  let sharedPartyPath = "";
  let investigationPartyPath = "";

  const openInvestigationTab = async (page: Page, tab: "parties" | "contraventions") => {
    await page.goto(INVESTIGATION_PATH);
    await expect(page.locator("h1.comp-box-complaint-id")).not.toContainText("Unknown", { timeout: 15000 });
    await page.locator(`#${tab}`).click();
  };

  // Remove the party this spec added so the investigation doesn't accumulate duplicate parties
  const removeInvestigationParty = async (page: Page) => {
    await openInvestigationTab(page, "parties");
    const partyCard = page.locator(".party-card--linked", { hasText: businessName }).first();
    if ((await partyCard.count()) === 0) {
      return;
    }

    await partyCard.getByRole("button", { name: "Remove" }).click();

    const confirmModal = page.locator(".modal").first();
    await expect(confirmModal).toBeVisible();
    await confirmModal.locator("button", { hasText: "Yes, remove party" }).click();

    await expect(page.locator(".party-card--linked", { hasText: businessName })).toHaveCount(0, { timeout: 10000 });
  };

  // Runs even when a test fails. The published party cannot be removed through the ui, so it is left behind
  test.afterAll(async ({ browser }) => {
    const context = await browser.newContext({ storageState: STORAGE_STATE_BY_ROLE.COS });
    const page = await context.newPage();
    await removeInvestigationParty(page);
  });

  test("it publishes a party as soon as it is saved with minimum information", async ({ page }) => {
    await openInvestigationTab(page, "parties");
    await page.locator("#add-party-button").click();

    await page.waitForURL(/\/investigation\/[^/]+\/party\/add$/);

    await selectItemById("party-role-select", "Party of Interest", page);
    await selectItemById("party-type-select", "Organization", page);

    await page.locator("#businessName").fill(businessName);
    await page.locator("#businessNumber").fill(uniqueBusinessNumber);

    // The first address added is marked primary
    await page.locator("#add-address-button").click();
    // Make sure the form has loaded
    const firstAddressNameInput = page.locator("#address-name-0");
    await expect(async () => {
      if ((await firstAddressNameInput.count()) === 0) {
        await page.locator("#add-address-button").click();
      }
      await expect(firstAddressNameInput).toBeVisible();
    }).toPass();
    await page.locator("#address-name-0").fill("Head office");
    await page.locator("#address-0").fill("123 Main Street");
    await page.locator("#city-0").fill("Victoria");

    // Postal code is validated when leaving the field, then formatted as A1A 1A1 as it's typed
    const postalCodeInput = page.locator("#postal-code-0");
    const postalCodeError = page.locator("#postal-code-0-div .error-message");
    await postalCodeInput.fill("v8w1a");
    await expect(postalCodeInput).toHaveValue("V8W 1A");
    await expect(postalCodeError).toHaveCount(0);
    await postalCodeInput.blur();
    await expect(postalCodeError).toHaveText("Please enter a valid postal code (A1A 1A1)");

    await postalCodeInput.fill("v8w1a1");
    await expect(postalCodeInput).toHaveValue("V8W 1A1");
    await postalCodeInput.blur();
    await expect(postalCodeError).toHaveCount(0);

    const addPartyPromise = page.waitForResponse(
      (response) =>
        response.url().includes("/graphql") &&
        (response.request().postData()?.includes("AddPartyToInvestigation") ?? false),
      { timeout: 15000 },
    );
    await page.locator("#party-save-button").click();

    // A business always has enough information to publish, so saving a new one confirms that first
    const confirmModal = page.locator(".modal").first();
    await expect(confirmModal).toBeVisible();
    await expect(
      confirmModal.getByText("This profile will be published and available for use in future investigations."),
    ).toBeVisible();
    // depending on the status of the party / reruns the button might have different text
    await confirmModal.getByRole("button", { name: /Save changes|Confirm/ }).click();

    const addPartyResponse = await addPartyPromise;
    const addPartyBody = await addPartyResponse.json();
    const publishedPartyReference = addPartyBody?.data?.addPartyToInvestigation?.[0]?.partyReference;
    expect(publishedPartyReference).toBeTruthy();
    sharedPartyPath = `/party/${publishedPartyReference}`;

    await page.waitForURL(/\/investigation\/[^/]+\/party\/[0-9a-f-]{36}$/);
    investigationPartyPath = new URL(page.url()).pathname;
    await expect(page.locator(".comp-box-complaint-id").getByText(businessName, { exact: true }).first()).toBeVisible();
    await expect(
      page.locator(".Toastify__toast-body", { hasText: "Party added and published for use in future investigations" }),
    ).toBeVisible();
  });

  test("it shows the alert and blocks editing once the shared party changes", async ({ page }) => {
    await page.goto(`${sharedPartyPath}/edit`);
    await waitForSpinner(page);

    // Change the published party, which leaves the copy on the investigation out of date
    const businessNameInput = page.locator("#businessName");
    await expect(businessNameInput).toHaveValue(businessName);
    await businessNameInput.fill(updatedBusinessName);

    const saveButton = page.locator("#details-screen-save-button-top");
    await saveButton.click();

    await expect(page.locator(".Toastify__toast-body", { hasText: "Party updated successfully" })).toBeVisible();
    await page.waitForURL(/\/party\/[0-9a-f-]{36}$/);

    await openInvestigationTab(page, "parties");

    const partyCard = page.locator(".party-card--linked", { hasText: businessName }).first();
    const cardAlert = partyCard.locator("[id^=party-not-up-to-date-alert-]");
    await expect(cardAlert).toBeVisible();
    await expect(cardAlert).toContainText("changed as part of another investigation");

    const partyButton = page.getByRole("button", { name: businessName }).first();
    await partyButton.click();

    await page.waitForURL(/\/investigation\/[^/]+\/party\/[0-9a-f-]{36}$/);

    await expect(page.locator("#party-detail-not-up-to-date-alert")).toBeVisible();
    await expect(page.locator("#party-detail-edit-button")).toBeDisabled();
  });

  test("it pulls the shared changes and dismisses the alert", async ({ page }) => {
    await page.goto(investigationPartyPath);
    await waitForSpinner(page);

    const updateButton = page.locator("#party-detail-update-party-information-button");
    await expect(updateButton).toBeVisible();
    await updateButton.click();

    await expect(page.locator(".Toastify__toast-body", { hasText: "Party updated successfully" })).toBeVisible();

    await expect(page.locator("#party-detail-not-up-to-date-alert")).toHaveCount(0);
    await expect(
      page.locator(".comp-box-complaint-id").getByText(updatedBusinessName, { exact: true }).first(),
    ).toBeVisible();
    await expect(page.locator("#party-detail-edit-button")).toBeEnabled();
  });
});
