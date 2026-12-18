import { test, expect, Locator, Page } from "@playwright/test";
import { STORAGE_STATE_BY_ROLE } from "../../utils/authConfig";
import { enterDateTimeInDatePicker, selectItemById, waitForSpinner } from "../../utils/helpers";

/**
 * Test to verify that a user added as a collaborator is notified and subscribed to the investigation,
 * and that a subscriber is notified when another collaborator is added.
 */
test.describe("Investigation Notifications", () => {
  // Run tests serially as they depend on eachother
  test.describe.configure({ mode: "serial" });

  test.use({ storageState: STORAGE_STATE_BY_ROLE.COS });

  // Shared across the serial tests so each one operates on the same investigation.
  let investigationUrl: string;
  let investigationName: string;

  const addCollaborator = async (page: Page, agency: string, officer: string) => {
    await page.getByRole("button", { name: "Actions Menu" }).click();
    await page.getByRole("button", { name: /Manage collaborators/ }).click();
    await selectItemById("select-agency", agency, page);
    await selectItemById("select-officer", officer, page);
    await page
      .locator("button", { hasText: /Add as a collaborator/ })
      .first()
      .click();
    await expect(page.locator(".Toastify__toast-body", { hasText: "Collaborator added successfully" })).toBeVisible();
    await page.locator("button", { hasText: /Close/ }).first().click();
  };

  // Notifications are generated on a one minute schedule, so reload until the notification is listed
  const openNotifications = async (page: Page, notification: Locator) => {
    await expect(async () => {
      await page.reload();
      await waitForSpinner(page);
      await page.locator("#notifications-button").click();
      await expect(notification).toBeVisible({ timeout: 5000 });
    }).toPass({ timeout: 150000 });
  };

  // Returns the desktop subscribe button when shown, otherwise opens the mobile actions menu and returns its item
  const getSubscribeButton = async (page: Page) => {
    const desktopButton = page.locator("#details-screen-subscribe-button");
    const mobileMenuToggle = page.locator(".comp-header-actions-mobile .dropdown-toggle");

    // Wait for whichever header layout is shown for the current viewport
    await expect(desktopButton.or(mobileMenuToggle).filter({ visible: true })).toBeVisible();

    if (await desktopButton.isVisible()) {
      return desktopButton;
    }
    await mobileMenuToggle.click();
    return page.locator("#subscribe-button");
  };

  test("it creates an investigation", async ({ page }) => {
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
    await page.locator("#description").fill("Notifications test investigation");

    const createMutationPromise = page.waitForResponse(
      (response) =>
        response.url().includes("/graphql") &&
        (response.request().postData()?.includes("CreateInvestigation") ?? false),
      { timeout: 15000 },
    );

    await page.locator("#details-screen-save-button-top").click();
    await createMutationPromise;
    await expect(page).toHaveURL(/\/investigation\/[a-f0-9-]+$/i, { timeout: 30000 });
    await waitForSpinner(page);

    investigationUrl = page.url();
    const title = page.locator(".comp-box-complaint-id").first();
    await expect(title).toHaveText(/Investigation #INV\S+/);
    investigationName = (await title.textContent())!.replace("Investigation #", "").trim();
  });

  test("it adds a collaborator from Parks", async ({ page }) => {
    await page.goto(investigationUrl);
    await waitForSpinner(page);

    await addCollaborator(page, "Parks", "TestAcct 3, ENV");
  });

  test("it notifies the collaborator from Parks", async ({ browser }) => {
    const parksContext = await browser.newContext({ storageState: STORAGE_STATE_BY_ROLE.PARKS });
    const parksPage = await parksContext.newPage();
    await parksPage.goto(investigationUrl);

    const notification = parksPage.locator('div[id^="notification-"]', {
      hasText: `You have been added to investigation ${investigationName}`,
    });
    await openNotifications(parksPage, notification);
    await expect(notification).toHaveClass(/comp-notification-unread/);

    await notification.getByRole("link", { name: investigationName }).click();
    await expect(parksPage).toHaveURL(investigationUrl);
    await waitForSpinner(parksPage);

    await parksPage.locator("#notifications-button").click();
    await expect(notification).toBeVisible();
    await expect(notification).not.toHaveClass(/comp-notification-unread/);
    await parksContext.close();
  });

  test("it allows the collaborator from Parks to unsubscribe and subscribe", async ({ browser }) => {
    const parksContext = await browser.newContext({ storageState: STORAGE_STATE_BY_ROLE.PARKS });
    const parksPage = await parksContext.newPage();
    await parksPage.goto(investigationUrl);
    await waitForSpinner(parksPage);

    let subscribeButton = await getSubscribeButton(parksPage);
    await expect(subscribeButton).toHaveText("Unsubscribe");
    await subscribeButton.click();
    await expect(
      parksPage.locator(".Toastify__toast-body", { hasText: "Unsubscribed from investigation successfully" }),
    ).toBeVisible();

    await parksPage.reload();
    await waitForSpinner(parksPage);
    subscribeButton = await getSubscribeButton(parksPage);
    await expect(subscribeButton).toHaveText("Subscribe");
    await subscribeButton.click();
    await expect(
      parksPage.locator(".Toastify__toast-body", { hasText: "Subscribed to investigation successfully" }),
    ).toBeVisible();

    await parksPage.reload();
    await waitForSpinner(parksPage);
    subscribeButton = await getSubscribeButton(parksPage);
    await expect(subscribeButton).toHaveText("Unsubscribe");
    await parksContext.close();
  });

  test("it adds a collaborator from CEEB", async ({ page }) => {
    await page.goto(investigationUrl);
    await waitForSpinner(page);

    await addCollaborator(page, "Compliance and Environmental", "TestAcct 2, ENV");
  });

  test("it notifies the subscriber from Parks", async ({ browser }) => {
    const parksContext = await browser.newContext({ storageState: STORAGE_STATE_BY_ROLE.PARKS });
    const parksPage = await parksContext.newPage();
    await parksPage.goto(investigationUrl);

    const notification = parksPage
      .locator('div[id^="notification-"]', { hasText: "added TestAcct 2, ENV" })
      .filter({ hasText: `as a collaborator on investigation ${investigationName}` });
    await openNotifications(parksPage, notification);
    await expect(notification).toHaveClass(/comp-notification-unread/);
    await parksContext.close();
  });

  test("it allows the subscriber from Parks to save and hide a notification", async ({ browser }) => {
    const parksContext = await browser.newContext({ storageState: STORAGE_STATE_BY_ROLE.PARKS });
    const parksPage = await parksContext.newPage();
    await parksPage.goto(investigationUrl);

    const notification = parksPage
      .locator('div[id^="notification-"]', { hasText: "added TestAcct 2, ENV" })
      .filter({ hasText: `as a collaborator on investigation ${investigationName}` });
    await openNotifications(parksPage, notification);
    await notification.getByRole("button", { name: "Actions Menu" }).click();

    const saveMutationPromise = parksPage.waitForResponse(
      (response) =>
        response.url().includes("/graphql") &&
        (response.request().postData()?.includes("UpdateNotification(") ?? false),
      { timeout: 15000 },
    );
    await notification.getByRole("button", { name: "Save", exact: true }).click();
    await saveMutationPromise;

    await parksPage.reload();
    await waitForSpinner(parksPage);
    await parksPage.locator("#notifications-button").click();
    await expect(notification.locator(".comp-notification-saved")).toBeVisible();
    await parksPage.locator("#notifications-saved-tab").click();
    await notification.getByRole("button", { name: "Actions Menu" }).click();
    await expect(notification.getByRole("button", { name: "Unsave" })).toBeVisible();
    // A saved notification can't be hidden anymore
    await expect(notification.getByRole("button", { name: "Hide" })).toHaveCount(0);
    await notification.getByRole("button", { name: "Unsave" }).click();
    await expect(notification).toHaveCount(0);

    await parksPage.locator("#notifications-investigation-tab").click();
    await notification.getByRole("button", { name: "Actions Menu" }).click();
    await notification.getByRole("button", { name: "Hide" }).click();
    await expect(notification).toHaveCount(0);
    await parksContext.close();
  });
});
