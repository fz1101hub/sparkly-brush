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

test.describe("terza serie: calendario, ricerca, note per il dentista", () => {
  test("la ricerca porta al punto giusto delle impostazioni e alle altre pagine", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/settings");
    await page.getByTestId("settings-search").fill("astronave");
    await expect(page.getByTestId("settings-search-count")).toContainText("Nessun risultato");
    await page.getByTestId("settings-search").fill("vacanza");
    await page.getByTestId("settings-result-holiday").click();
    await expect(page.getByTestId("holiday-settings")).toBeInViewport();
    await expect(page.getByTestId("settings-group-brushing")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("settings-search")).toHaveValue("");
    // Same group: no new layout, the screen scrolls anyway.
    await page.getByTestId("settings-search").fill("durata");
    await page.getByTestId("settings-result-length").click();
    await expect(page.getByTestId("session-length-120")).toBeInViewport();
    await page.getByTestId("settings-search").fill("gengive");
    await page.getByTestId("settings-result-discomfort").click();
    await expect(page.getByTestId("discomfort-diary")).toBeVisible();
  });

  test("l'orologio cambia l'ora di un promemoria senza scriverla", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/settings?group=reminders");
    await page.getByTestId("reminders-morning").click();
    await page.getByTestId("time-hour-07").click();
    await page.getByTestId("time-minute-45").click();
    await expect(page.getByTestId("time-shown")).toHaveText("07:45");
    await page.getByTestId("time-done").click();
    await expect(page.getByTestId("reminders-morning")).toContainText("07:45");
    // Closing without «Fatto» changes nothing.
    await page.getByTestId("reminders-morning").click();
    await page.getByTestId("time-hour-10").click();
    await page.getByTestId("time-picker-cancel").click();
    await expect(page.getByTestId("reminders-morning")).toContainText("07:45");
  });

  test("fastidi e domande restano nel libretto ed entrano nel rapporto", async ({ page, context }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 26, 10, 0));
    await completeFirstRun(page);
    await page.goto("/dental-booklet");
    await page.getByTestId("discomfort-kind-gums").click();
    await pickDay(page, "discomfort-day", "2026-11-30");
    await page.getByTestId("discomfort-note").fill("Dopo la mela");
    await page.getByTestId("discomfort-save").click();
    await expect(page.getByTestId("discomfort-diary")).toContainText("Gengive che sanguinano · 30 novembre 2026");
    await page.getByTestId("question-input").fill("Servono le sigillature?");
    await page.getByTestId("question-add").click();
    await page.getByTestId("question-input").fill("Quale dentifricio?");
    await page.getByTestId("question-input").press("Enter");
    await page.getByRole("checkbox", { name: "Quale dentifricio?" }).click();
    await page.reload();
    await expect(page.getByRole("checkbox", { name: "Quale dentifricio?" })).toHaveAttribute("aria-checked", "true");

    await page.goto("/dentist-visit");
    await expect(page.getByTestId("visit-questions")).toContainText("1 domanda da fare al dentista");
    await page.goto("/reports");
    const opened = context.waitForEvent("page");
    await page.getByTestId("report-print").click();
    const report = await opened;
    await expect(report.locator("body")).toContainText("Dopo la mela");
    await expect(report.locator("li")).toHaveText(["Servono le sigillature?"]);
  });

  test("lo spazzolino manuale vecchio di tre mesi si vede in Home", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 26, 10, 0));
    await completeFirstRun(page);
    await page.goto("/settings?group=brushing");
    await pickDay(page, "manual-brush-day", "2026-09-20");
    await expect(page.getByTestId("manual-brush-left")).toContainText("Sono passati 3 mesi");
    await page.goto("/");
    await page.getByTestId("home-manual-brush").click();
    await page.getByTestId("manual-brush-today").click();
    await expect(page.getByTestId("manual-brush-left")).toContainText("90 giorni");
    await page.goto("/");
    await expect(page.getByTestId("today-screen")).toBeVisible();
    await expect(page.getByTestId("home-manual-brush")).toHaveCount(0);
  });
});
