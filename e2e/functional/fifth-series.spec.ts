import { readFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

import { pickDay } from "./pick-day";

async function completeFirstRun(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("onboarding-overlay")).toBeVisible();
  for (let pageIndex = 0; pageIndex < 4; pageIndex += 1) await page.getByTestId("onboarding-next").click();
  await page.getByTestId("starter-bloopi").click();
  await page.getByTestId("starter-confirm").click();
  await expect(page.getByTestId("today-screen")).toBeVisible();
}

/** The page made for the printer opens in a tab of its own. */
async function printed(page: Page, button: string) {
  const opened = page.waitForEvent("popup");
  await page.getByTestId(button).click();
  const sheet = await opened;
  await sheet.waitForLoadState();
  return sheet;
}

test.describe("quinta serie: dove fa male, guida, cure, medaglie, tutti i bambini, calendario, anno, libretto, canzone", () => {
  test("il punto che fa male si tocca sulla mappa e arriva nel rapporto", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 10, 10, 0));
    await completeFirstRun(page);
    await page.goto("/dental-booklet");
    await page.getByTestId("where-tooth").click();
    await page.getByTestId("where-map-primary").click();
    await page.getByTestId("where-it-hurts").getByRole("button", { name: /molare/i }).first().click();
    await expect(page.getByTestId("where-chosen")).toContainText(/molare/i);
    await page.getByTestId("discomfort-save").click();
    await expect(page.getByTestId("discomfort-place")).toContainText(/molare.*da latte/i);
    // The form starts over: the next note does not inherit the place.
    await expect(page.getByTestId("where-chosen")).toHaveCount(0);
    await page.goto("/reports");
    const report = await printed(page, "report-print");
    await expect(report.locator("body")).toContainText(/[5-8][45] · .*molare/i);
  });

  test("la visita con l'ora: file per il calendario, conferma, medaglia una volta sola", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 10, 10, 0));
    await completeFirstRun(page);
    await page.goto("/parent");
    await expect(page.getByTestId("visit-calendar-share")).toHaveCount(0);
    await pickDay(page, "dentist-date", "2026-11-12");
    await page.getByTestId("dentist-save").click();
    await expect(page.getByTestId("visit-calendar-share")).toBeVisible();
    // The time is not saved yet: the calendar would take the visit without it.
    await page.getByTestId("dentist-time-add").click();
    await expect(page.getByTestId("visit-calendar-share")).toHaveCount(0);
    await page.getByTestId("dentist-save").click();
    const saved = page.waitForEvent("download");
    await page.getByTestId("visit-calendar-share").click();
    const file = await saved;
    expect(file.suggestedFilename()).toBe("visita-dentista-2026-11-12.ics");
    const text = await readFile(await file.path(), "utf8");
    expect(text).toMatch(/DTSTART:20261112T\d{6}Z\r\n/);
    expect(text).toContain("SUMMARY:");

    await page.goto("/");
    await expect(page.getByTestId("home-courage")).toHaveCount(0);
    await page.clock.setFixedTime(new Date(2026, 10, 14, 10, 0));
    await page.goto("/parent");
    await page.getByTestId("visit-confirm-yes").click();
    await page.goto("/");
    await page.getByTestId("home-courage").click();
    await expect(page.getByTestId("courage-new")).toBeVisible();
    await expect(page.getByTestId("courage-2026-11-12")).toBeVisible();
    await page.getByTestId("courage-thanks").click();
    await expect(page.getByTestId("courage-new")).toHaveCount(0);
    await page.goto("/");
    await expect(page.getByTestId("today-screen")).toBeVisible();
    await expect(page.getByTestId("home-courage")).toHaveCount(0);
    await page.goto("/courage");
    await expect(page.getByTestId("courage-count")).toContainText("1 medaglia");
  });

  test("guida per i grandi e cure per i bambini, dalle strade di casa", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/babysitter");
    await page.getByTestId("babysitter-brush-guide").click();
    await page.getByTestId("brush-guide-under3").click();
    await expect(page.getByTestId("brush-guide-steps")).toContainText("chicco di riso");
    await expect(page.getByTestId("brush-guide-floss")).toContainText("gengiva");
    await page.goto("/dentist-visit");
    await page.getByTestId("visit-treatments").click();
    await page.getByTestId("treatment-filling").click();
    await expect(page.getByTestId("treatment-steps")).toContainText("pizzico");
    await expect(page.getByTestId("treatment-pause")).toContainText("mano");
  });

  test("tutti i bambini in una pagina, solo quando sono più di uno", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/parent");
    await expect(page.getByTestId("family-nav-booklet")).toBeVisible();
    await expect(page.getByTestId("family-nav-overview")).toHaveCount(0);
    await page.goto("/");
    await page.getByTestId("manual-start-stop").click();
    await expect(page.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("session-reward-dismiss").click();
    await page.goto("/settings");
    await page.getByTestId("profile-new-name").fill("Luca");
    await page.getByTestId("profile-create").click();
    await page.getByTestId("starter-spriggo").click();
    await page.getByTestId("starter-confirm").click();
    await page.goto("/parent");
    await page.getByTestId("family-nav-overview").click();
    await expect(page.getByTestId("overview-week-primary")).toContainText("1 su 14");
    const luca = page.locator('[data-testid^="overview-week-"]').last();
    await expect(luca).toContainText("0 su 14");
    await page.getByTestId("overview-open-primary").click();
    await expect(page.getByTestId("today-screen")).toBeVisible();
    await page.goto("/history");
    await expect(page.locator('[data-testid^="history-session-"]')).toHaveCount(1);
  });

  test("l'anno di sorrisi si stampa, e senza spazzolate lo dice", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/year");
    await expect(page.getByTestId("year-empty")).toBeVisible();
    await page.goto("/");
    await page.getByTestId("manual-start-stop").click();
    await expect(page.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("session-reward-dismiss").click();
    await page.goto("/year");
    await expect(page.getByTestId("year-sessions")).toContainText("1 spazzolata");
    const sheet = await printed(page, "year-print");
    await expect(sheet.locator("body")).toContainText("1 spazzolata");
  });

  test("una storia di casa diventa un libretto di un foglio", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "il PDF si controlla con Chromium");
    await completeFirstRun(page);
    await page.goto("/family-stories");
    await page.getByTestId("family-story-title").fill("Il drago senza spazzolino");
    await page.getByTestId("family-story-page-1").fill("C’era una volta un drago.");
    await page.getByTestId("family-story-save").click();
    await page.locator('[data-testid^="family-story-book-"]').first().click();
    await page.getByTestId("story-book-author").fill("Emma");
    const sheet = await printed(page, "story-book-print");
    await expect(sheet.locator('[data-page="1"]')).toContainText("di Emma");
    const pdf = await sheet.pdf({ preferCSSPageSize: true });
    expect(pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g)).toHaveLength(1);
  });

  test("la vostra canzone sta sul telefono: qui lo spiega", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/settings?group=brushing");
    await expect(page.getByTestId("own-song-web")).toBeVisible();
    await expect(page.getByTestId("own-song-choose")).toHaveCount(0);
  });
});
