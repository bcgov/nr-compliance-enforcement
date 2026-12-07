import { expect, Locator, Page } from "@playwright/test";

export const slowExpect = expect.configure({ timeout: 60000 }); // 1 Minute for the spinner.

export async function waitForSpinner(page: Page, timeBeforeContinuing: number = 6000) {
  // make sure the page is totally loaded first
  await page.locator(".comp-app-container").waitFor();

  const spinner = page.locator(".comp-loader-overlay");

  // Check if spinner becomes visible within timeout
  const appeared = await spinner.isVisible({ timeout: timeBeforeContinuing }).catch(() => false);

  if (appeared) {
    // Now wait for it to disappear — this will automatically retry
    await slowExpect(spinner).not.toBeVisible();
  }
}

export async function navigateToDetailsScreen(
  complaintType: string,
  complaintIdentifier: string,
  navigateByURL: boolean,
  page: Page,
) {
  if (navigateByURL) {
    await page.goto(`/complaint/${complaintType.toUpperCase()}/${complaintIdentifier}`, {
      waitUntil: "commit",
    }); //errors happen without converting to upper case!
  } // go to the list, remove filters and find complaint (must be sure it will be in the first 50 results)
  else {
    //-- navigate to application root
    await page.goto("/", {
      waitUntil: "commit",
    });

    //-- click on HWCR tab
    await page.locator(`#${complaintType.toLowerCase()}-tab`).click();
    await expect(page.locator("#comp-zone-filter")).toBeVisible();
    await page.locator("#comp-zone-filter").click(); //clear zone filter so this complaint is in the list view
    await expect(page.locator("#comp-zone-filter")).not.toBeVisible();
    await waitForSpinner(page);
    await expect(page.locator("#comp-status-filter")).toBeVisible();
    await page.locator("#comp-status-filter").click(); //clear status filter so this complaint is in the list view
    await waitForSpinner(page);
    await expect(page.locator("#comp-status-filter")).not.toBeVisible();

    //-- check to make sure there are items in the table
    expect(await page.locator("#complaint-list").locator("tr").count()).toBeGreaterThan(0);
    await page.locator("#complaint-list > tbody > tr").getByText(complaintIdentifier).first().click();
    // Wait for a route change
    await page.waitForURL(new RegExp(`/complaint/[^/]+/${complaintIdentifier}`, "i"));
  }
  await waitForSpinner(page);
}

export async function navigateToEditScreen(
  complaintType: string,
  complaintIdentifier: string,
  navigateByUrl: boolean,
  page: Page,
) {
  await navigateToDetailsScreen(complaintType.toLowerCase(), complaintIdentifier, navigateByUrl, page);
  await page.locator("#details-screen-edit-button").click();
}

export async function navigateToTab(complaintTab: string, removeFilters: boolean, page: Page) {
  //-- load the human wildlife conflicts
  await page.locator(complaintTab).click();

  //-- verify correct tab
  if (complaintTab === "#hwcr-tab") {
    await expect(page.locator(complaintTab)).toHaveText(/Human Wildlife Conflict/);
  } else {
    await expect(page.locator(complaintTab)).toHaveText(/Enforcement/);
  }

  if (removeFilters) {
    await page.locator("#comp-status-filter").click();
    await page.locator("#comp-zone-filter").click();
    await expect(page.locator("#comp-status-filter")).not.toBeVisible();
    await expect(page.locator("#comp-zone-filter")).not.toBeVisible();
  }
}

export async function assignSelfToComplaint(page: Page) {
  const desktopButton = page.locator("#details-screen-assign-button");
  const mobileMenuToggle = page.locator(".comp-header-actions-mobile .dropdown-toggle");

  // Wait for whichever header layout is shown for the current viewport
  await expect(desktopButton.or(mobileMenuToggle).filter({ visible: true })).toBeVisible();

  if (await desktopButton.isVisible()) {
    await desktopButton.click();
  } else {
    await mobileMenuToggle.click();
    await page.locator("#assign-button").click();
  }
  await page.locator("#self_assign_button").click();
  await waitForSpinner(page);
}

export async function hasErrorMessage(page: Page, inputs: Array<string>, toastText?: string) {
  //validate all the inputs
  for (const input of inputs) {
    const errorLocator = page.locator(input).locator(".error-message");
    await expect(errorLocator).toContainText(/.+/); // look for any error - we don't care what it is
  }

  //validate the toast
  if (toastText) {
    const toasts = await page.locator(".Toastify__toast-body").allTextContents();
    const found = toasts.some((text) => text.includes(toastText));
    expect(found).toBe(true);
  }
}

export async function typeAndTriggerChange(locatorValue: string, value: string, page: Page) {
  const foundItems = await page.locator(locatorValue).count();
  if (foundItems) {
    await page.locator(locatorValue).fill(value);
  }
}

export async function selectItemById(selectId: string, optionText: string, page: Page) {
  const input = page.locator(`#${selectId}`).first();
  await expect(input).toBeVisible();
  await input.evaluate((el) => el.scrollIntoView({ block: "center" }));
  // retry for 7s for async selectable list content to reduce flakes
  const options = input.locator('[class*="__option"]').first();
  await expect(async () => {
    if (!(await options.isVisible())) {
      await input.click({ force: true });
    }
    await expect(options).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 7000 });
  await page.keyboard.type(optionText);
  await page.keyboard.press("Enter");
}

export async function enterDateTimeInDatePicker(
  page: Page,
  datePickerId: string,
  day: string,
  hour?: string,
  minute?: string,
) {
  await page.locator(`#${datePickerId}-date`).click();
  const dateButtons = await page.locator(`.react-datepicker__day--0${day}`).all();
  await dateButtons[0].click();

  // Fill hour and minute into the split time pickers
  if (hour && minute) {
    const hourInput = page.locator(`#${datePickerId}-hour`);
    await hourInput.click();
    await hourInput.fill(hour);
    await page.keyboard.press("Escape");

    const minuteInput = page.locator(`#${datePickerId}-minute`);
    await minuteInput.click();
    await minuteInput.fill(minute);
    await page.keyboard.press("Escape");
  }
}

export async function verifyMapMarkerExists(existIndicator: boolean, page: Page) {
  await expect(page.locator(".leaflet-container")).toBeVisible();
  if (existIndicator) {
    const icon = page.locator(".leaflet-marker-icon svg").first();
    await expect(icon).toBeVisible();
  } else {
    expect(page.locator(".leaflet-marker-icon")).not.toBeVisible();
  }
}

/**
 * Wait for Leaflet map to be fully loaded and rendered
 */
export async function waitForMapToLoad(page: Page, timeout: number = 10000) {
  const leafletContainer = page.locator(".leaflet-container");
  await expect(leafletContainer).toBeVisible({ timeout });

  // Wait for the map pane to be attached
  await leafletContainer.locator(".leaflet-map-pane").waitFor({ state: "attached", timeout });

  // Wait for tiles or markers to indicate the map has rendered content
  // Use "attached" instead of "visible" because Leaflet markers with leaflet-zoom-animated
  // class may be reported as hidden during animations due to CSS transforms/opacity
  const tilesOrMarkers = leafletContainer.locator(".leaflet-tile-loaded, .leaflet-marker-icon");
  await tilesOrMarkers.first().waitFor({ state: "attached", timeout });

  // Small delay for any remaining rendering. Sadly required.
  await page.waitForTimeout(500);
}

interface HWCSectionParams {
  section;
  checkboxes?;
  officer?;
  date?;
  actionRequired?;
  toastText?;
  justification?;
  equipmentType?;
}

async function fillInHWCAssessment(loc: Locator, page: Page, sectionParams: Partial<HWCSectionParams>) {
  const { actionRequired, checkboxes } = sectionParams;
  await selectItemById("action-required", actionRequired, page);
  if (actionRequired === "Yes") {
    for (let checkbox of checkboxes) {
      await loc.locator(checkbox).check();
    }
  }

  if (
    (await page.locator("#select-location-type").count()) > 0 &&
    (await page.locator("#select-location-type").isVisible())
  ) {
    await selectItemById("select-location-type", "Rural", page);
  }
}

export async function fillInHWCSection(loc: Locator, page: Page, sectionParams: Partial<HWCSectionParams>) {
  let officerId = "prev-educ-outcome-officer";
  let datePickerId = "prev-educ-outcome-date";
  let saveButtonId = "#outcome-save-prev-and-educ-button";
  const { section, actionRequired, checkboxes, justification, equipmentType, officer, date, toastText } = sectionParams;

  if (section === "ASSESSMENT") {
    officerId = "outcome-officer";
    datePickerId = "complaint-outcome-date";
    saveButtonId = "#outcome-save-button";
  } else if (section === "EQUIPMENT") {
    officerId = "equipment-officer-set-select";
    datePickerId = "equipment-day-set";
    saveButtonId = "#equipment-save-button";
  }

  if (section === "ASSESSMENT" && actionRequired) {
    await fillInHWCAssessment(loc, page, sectionParams);
  } else if (checkboxes) {
    for (let checkbox of checkboxes) {
      await loc.locator(checkbox).check();
    }
  }

  if (justification) {
    await selectItemById("justification", justification, page);
  }

  if (equipmentType) {
    await selectItemById("equipment-type-select", equipmentType, page);
  }
  await selectItemById(officerId, officer, page);
  await enterDateTimeInDatePicker(page, datePickerId, date);

  //click Save Button
  const saveButton = page.locator(saveButtonId).first();
  await saveButton.click();

  // Wait for the success toast right after the save click
  if (toastText) {
    await expect(page.locator(".Toastify__toast-body", { hasText: toastText })).toBeVisible();
  }
}

export async function validateHWCSection(loc: Locator, page: Page, sectionParams: Partial<HWCSectionParams>) {
  //use the locator if provided
  const testSection = loc ?? page;

  const { section, actionRequired, checkboxes, justification, equipmentType, officer, date } = sectionParams;
  let checkboxDiv = "#prev-educ-checkbox-div";
  let officerDiv = "#prev-educ-outcome-officer-div";
  let dateDiv = "#prev-educ-outcome-date-div";

  if (section === "ASSESSMENT") {
    checkboxDiv = "#assessment-checkbox-div";
    officerDiv = "#assessment-officer-div";
    dateDiv = "#assessment-date-div";
  } else if (section === "EQUIPMENT") {
    officerDiv = "#equipment-officer-set-div";
    dateDiv = "#equipment-date-set-div";
  }

  if (section === "ASSESSMENT" && actionRequired) {
    await expect(testSection.locator("#action-required-div", { hasText: actionRequired }).first()).toBeVisible();

    if (actionRequired === "Yes") {
      for (let checkbox of checkboxes) {
        await expect(testSection.locator(checkboxDiv, { hasText: checkbox }).first()).toBeVisible();
      }
    }
  } else if (checkboxes) {
    for (let checkbox of checkboxes) {
      await expect(testSection.locator(checkboxDiv, { hasText: checkbox }).first()).toBeVisible();
    }
  }

  if (justification) {
    await expect(testSection.locator("#justification-div", { hasText: justification }).first()).toBeVisible();
  }

  if (equipmentType) {
    await expect(testSection.locator("#equipment-type-title")).toHaveText(equipmentType);
  }

  await expect(testSection.locator(officerDiv)).toContainText(officer);
  await expect(testSection.locator(dateDiv)).toContainText(date);
}

export async function navigateToCreateScreen(page: Page) {
  await page.goto("/complaint/createComplaint");
  await waitForSpinner(page);
}

export async function verifyAttachmentsCarousel(page: Page, uploadable: boolean, divId: string) {
  const scope = page.locator(`#${divId}`);
  // verify the attachments section exists
  await expect(scope.getByText(/attachments/).first()).toBeVisible();

  // verify the carousel exists (since 23-000076, 23-006888 are known to have attachments)
  await expect(scope.locator("div.comp-carousel")).toBeVisible();

  if (!uploadable) {
    await expect(scope.locator(".comp-attachment-upload-btn")).not.toBeVisible();
    // scope.locator(".comp-attachment-slide-actions").first().("attr", "style", "display: block");

    // playwright can't verify things that happen in other tabs, so don't open attachments in another tab
    await expect(scope.locator(".comp-slide-download-btn").first()).toBeVisible();
  }
}

export async function clearFilterById(filterId: string, page: Page) {
  await expect(page.locator(`#${filterId}`)).toBeVisible();
  await page.locator(`#${filterId}`).click(); //clear status filter in list view
  await expect(page.locator(`#${filterId}`)).not.toBeVisible();
}

export async function selectTypeAheadItemByText(selectId: string, optionText: string, page: Page) {
  const typeaheadInput = page.locator(`#${selectId}`).locator("input").first();
  await typeaheadInput.clear();
  await typeaheadInput.pressSequentially(optionText);
  await expect(page.locator(".dropdown-item").getByText(optionText).first()).toBeVisible();
  await page.locator(".dropdown-item").getByText(optionText).first().click();
}

export async function isHeaderinViewPort(page: Page) {
  // Assuming 'subject' is a Playwright element handle
  const elementHandle = page.locator(".comp-details-header");

  const rect = await elementHandle.boundingBox();
  const viewportHeight = await page.evaluate(() => window.innerHeight);

  // Assertions:
  if (rect?.top >= viewportHeight) {
    throw new Error(`Expected element not to be below the visible scrolled area`);
  }

  if (rect?.top < 0) {
    throw new Error(`Expected element not to be above the visible scrolled area`);
  }

  return elementHandle;
}

export async function validateComplaint(page: Page, expectedComplaintId: string, expectedSpecies: string) {
  await expect(page.locator(".comp-box-complaint-id")).toContainText(expectedComplaintId);
  await expect(page.locator(".comp-box-species-type")).toContainText(expectedSpecies);
}

// Navigate to a case with linked activities, ensuring case history exists for subsequent tests
export async function navigateToCaseWithActivities(page: any): Promise<boolean> {
  await page.goto("/cases");
  await waitForSpinner(page);

  // Find CASE26-000001 specifically (falls back to the first case below if not visible)
  const caseLink = page.locator("#case-list tbody tr a.comp-cell-link", { hasText: "CASE26-000001" });

  if ((await caseLink.count()) === 0) {
    // Fall back to first case
    const rows = page.locator("#case-list tbody tr");
    if ((await rows.count()) === 0) {
      return false;
    }
    await rows.first().locator("a.comp-cell-link").first().click();
  } else {
    await caseLink.first().click();
  }

  await waitForSpinner(page);
  return true;
}

// Closes the mobile filter offcanvas if it is open, so it doesn't cover other page controls.
// No-op on desktop, where the filters are shown in a collapse panel instead.
export const closeMobileFilters = async (page: Page) => {
  const offcanvas = page.locator(".offcanvas.show");
  if (await offcanvas.isVisible()) {
    await offcanvas.locator(".btn-close").click();
    await expect(offcanvas).toBeHidden();
  }
};

// Opens the Update status modal from the complaint details header. Uses the desktop button when shown,
// otherwise opens the mobile actions menu and selects Update Status from it.
export const openUpdateStatusModal = async (page: Page) => {
  const desktopButton = page.locator("#details-screen-update-status-button");
  const mobileMenuToggle = page.locator(".comp-header-actions-mobile .dropdown-toggle");

  // Wait for whichever header layout is shown for the current viewport
  await expect(desktopButton.or(mobileMenuToggle).filter({ visible: true })).toBeVisible();

  if (await desktopButton.isVisible()) {
    await desktopButton.click();
  } else {
    await mobileMenuToggle.click();
    await page.locator("#update-status-button").click();
  }
};
