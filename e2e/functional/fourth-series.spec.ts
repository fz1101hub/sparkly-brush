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

test.describe("quarta serie: pronto soccorso, visite, spese, ciuccio, compleanno, storie, ospite", () => {
  test("il pronto soccorso si apre dal blocco genitori e chiama il dentista scritto in Famiglia", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/first-aid");
    await expect(page.getByTestId("first-aid-steps")).toContainText("senza toccare la radice");
    await page.getByTestId("first-aid-babyOut").click();
    await expect(page.getByTestId("first-aid-steps")).toContainText("Non rimettere il dente da latte");
    await expect(page.getByTestId("first-aid-steps")).not.toContainText("radice");
    await expect(page.getByTestId("first-aid-call-dentist")).toHaveCount(0);
    await page.getByTestId("first-aid-write-numbers").click();
    // Two numbers with nothing in between: said now, not when there is a tooth on the floor.
    await page.getByTestId("number-dentist").fill("02 1234567 333 1234567");
    await page.getByTestId("numbers-save").click();
    await expect(page.getByTestId("number-invalid")).toBeVisible();
    await expect(page.getByTestId("numbers-saved")).toHaveCount(0);
    await page.getByTestId("number-dentist").fill("Tel. 02 123 456 / 333 1234567");
    await page.getByTestId("numbers-save").click();
    await expect(page.getByTestId("numbers-saved")).toBeVisible();

    // A brother without his own numbers calls the same dentist, also from the parents' lock.
    await page.goto("/settings");
    await page.getByTestId("profile-new-name").fill("Luca");
    await page.getByTestId("profile-create").click();
    await page.getByTestId("starter-spriggo").click();
    await page.getByTestId("starter-confirm").click();
    await page.goto("/settings?group=app");
    await page.getByRole("switch", { name: "Blocco genitori" }).click();
    await page.goto("/parent");
    await expect(page.getByTestId("parent-gate-card")).toBeVisible();
    await page.getByTestId("parent-guard-first-aid").click();
    await expect(page.getByTestId("first-aid-call-dentist")).toContainText("02 123 456");
    await expect(page.getByTestId("first-aid-call-dentist")).not.toContainText("333");
    await expect(page.getByTestId("first-aid-no-number")).toHaveCount(0);
  });

  test("la visita passata entra nel libretto e il prossimo controllo si conta da lì", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 10, 10, 0));
    await completeFirstRun(page);
    await page.goto("/parent");
    await page.getByTestId("checkup-months-6").click();
    await expect(page.getByTestId("checkup-need-visit")).toBeVisible();
    await pickDay(page, "dentist-date", "2026-11-12");
    await page.getByTestId("dentist-save").click();
    await expect(page.getByTestId("dentist-saved")).toBeVisible();

    await page.clock.setFixedTime(new Date(2026, 10, 14, 10, 0));
    await page.goto("/");
    await expect(page.getByTestId("home-visit-confirm")).toContainText("12 novembre");
    await page.getByTestId("home-visit-confirm").click();
    await expect(page.getByTestId("visit-confirm")).toContainText("12 novembre 2026");
    await page.getByTestId("visit-confirm-yes").click();
    await expect(page.getByTestId("visit-confirm")).toHaveCount(0);
    await expect(page.getByTestId("checkup-due")).toContainText("12 maggio 2027");
    await page.getByTestId("checkup-use").click();
    await expect(page.getByTestId("dentist-date")).toContainText("12 maggio 2027");
    await page.goto("/dental-booklet");
    await expect(page.locator('[data-testid^="booklet-record-"]')).toContainText("12 novembre 2026");
    await page.goto("/");
    await expect(page.getByTestId("today-screen")).toBeVisible();
    await expect(page.getByTestId("home-checkup")).toHaveCount(0);
    await expect(page.getByTestId("home-visit-confirm")).toHaveCount(0);

    await page.clock.setFixedTime(new Date(2027, 3, 20, 10, 0));
    await page.reload();
    await page.getByTestId("home-checkup").click();
    await expect(page.getByTestId("checkup-due")).toBeVisible();
  });

  test("le spese si sommano per anno e si esportano", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 10, 10, 0));
    await completeFirstRun(page);
    await page.goto("/dental-booklet");
    await page.getByTestId("expense-amount").fill("quaranta");
    await page.getByTestId("expense-add").click();
    await expect(page.getByTestId("expense-invalid")).toBeVisible();
    await page.getByTestId("expense-amount").fill("45,50");
    await page.getByTestId("expense-note").fill("visita");
    await page.getByTestId("expense-add").click();
    await expect(page.getByTestId("expense-amount")).toHaveValue("");
    await page.getByTestId("expense-amount").fill("1.100");
    await pickDay(page, "expense-day", "2026-09-03");
    await page.getByTestId("expense-add").click();
    await expect(page.getByTestId("expense-total-2026-EUR")).toContainText(/1\.?145,50/);
    // Paid abroad: a total of its own. The currency of the last expense is proposed again.
    await expect(page.getByTestId("expense-currency")).toHaveValue("EUR");
    await page.getByTestId("expense-currency").fill("ch");
    await page.getByTestId("expense-amount").fill("80");
    await expect(page.getByTestId("expense-add")).toBeDisabled();
    await page.getByTestId("expense-currency").fill("chf");
    await page.getByTestId("expense-add").click();
    await expect(page.getByTestId("expense-total-2026-CHF")).toContainText("80,00");
    await expect(page.getByTestId("expense-total-2026-EUR")).toContainText(/1\.?145,50/);
    const saved = page.waitForEvent("download");
    await page.getByTestId("expenses-csv").click();
    const file = await saved;
    expect(file.suggestedFilename()).toContain("spese-dentista");
    page.on("dialog", (dialog) => void dialog.accept());
    await page.getByTestId("expense-remove").first().click();
    await expect(page.getByTestId("expense-total-2026-CHF")).toHaveCount(0);
    await page.getByTestId("expense-remove").first().click();
    await expect(page.getByTestId("expense-total-2026-EUR")).toContainText(/1\.?100,00/);
  });

  test("il calendario del ciuccio: le stelle restano anche dopo un giorno difficile", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 10, 10, 0));
    await completeFirstRun(page);
    await page.goto("/habit");
    await page.getByTestId("habit-start").click();
    await expect(page.getByTestId("habit-now")).toContainText("Ciuccio: Solo per dormire");
    for (let day = 10; day < 17; day += 1) {
      await page.clock.setFixedTime(new Date(2026, 10, day, 10, 0));
      await page.reload();
      await page.getByTestId("habit-good").click();
      await expect(page.getByTestId(`habit-day-2026-11-${day}`)).toHaveAttribute("aria-label", /stella/);
    }
    await page.clock.setFixedTime(new Date(2026, 10, 17, 10, 0));
    await page.reload();
    await page.getByTestId("habit-hard").click();
    await expect(page.getByTestId("habit-reply")).toContainText("Capita a tutti");
    await expect(page.getByTestId("habit-stars")).toContainText("7 stelle");
    await page.getByTestId("habit-go-on").click();
    await expect(page.getByTestId("habit-now")).toContainText("Solo di notte");
    await page.goto("/");
    await expect(page.getByTestId("home-habit")).toContainText("7 stelle");
  });

  test("il giorno del compleanno: torta, candeline e figurina", async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 10, 10, 8, 15) });
    await completeFirstRun(page);
    await expect(page.getByTestId("home-birthday")).toHaveCount(0);
    await page.goto("/album");
    await expect(page.getByTestId("album-count")).toContainText("0 di 55");
    await page.goto("/settings?group=child");
    await page.getByTestId("birthday-month-11").click();
    await page.getByTestId("birthday-day-10").click();
    await expect(page.getByTestId("birthday-set")).toContainText("10 novembre");
    await page.goto("/");
    await page.getByTestId("home-birthday").click();
    for (const candle of [1, 2, 3]) await page.getByTestId(`birthday-candle-${candle}`).click();
    await expect(page.getByTestId("birthday-text")).toContainText("figurina speciale");

    await page.goto("/");
    await page.getByTestId("manual-start-stop").click();
    await page.clock.runFor(7_000);
    await expect(page.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("session-reward-dismiss").click();
    await page.goto("/album");
    await expect(page.getByTestId("album-count")).toContainText("2 di 59");
    await expect(page.getByTestId("sticker-birthday-cake")).toHaveAttribute("aria-label", "Torta di compleanno");
  });

  test("una storia scritta dai genitori si legge in biblioteca, si corregge e si elimina", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/library");
    await page.getByTestId("library-write").click();
    await expect(page.getByTestId("family-story-save")).toBeDisabled();
    await page.getByTestId("family-story-title").fill("Il drago senza spazzolino");
    await page.getByTestId("family-story-page-1").fill("C’era una volta un drago.");
    await page.getByTestId("family-story-add-page").click();
    await page.getByTestId("family-story-page-2").fill("Poi trovò il suo spazzolino.");
    await page.getByTestId("family-story-save").click();
    await expect(page.getByTestId("family-story-title")).toHaveValue("");
    await page.getByRole("button", { name: "Modifica: Il drago" }).click();
    await page.getByTestId("family-story-page-2").fill("Poi trovò due spazzolini.");
    await page.getByTestId("family-story-save").click();
    await expect(page.getByTestId("family-story-title")).toHaveValue("");

    await page.goto("/library");
    await page.locator('[data-testid^="library-open-casa-"]').click();
    await expect(page.getByTestId("library-page")).toHaveText("C’era una volta un drago.");
    await page.getByTestId("library-next").click();
    await expect(page.getByTestId("library-page")).toHaveText("Poi trovò due spazzolini.");
    await page.getByTestId("library-end").click();

    page.on("dialog", (dialog) => void dialog.accept());
    await page.goto("/family-stories");
    await page.getByRole("button", { name: "Elimina: Il drago" }).click();
    await expect(page.getByTestId("family-stories-empty")).toBeVisible();
  });

  test("l'amico ospite usa il timer e non lascia niente", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/parent");
    await page.getByTestId("family-nav-guest").click();
    await expect(page.getByTestId("siblings-guest")).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("siblings-primary")).toHaveAttribute("aria-checked", "false");
    await page.getByTestId("siblings-start").click();
    await expect(page.getByTestId("siblings-message")).toContainText("non è rimasto niente", { timeout: 15_000 });
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage }).match(/guest|ospite/i))).toBeNull();
    // The day after, with the app still open: the child is chosen again, not the friend.
    await page.getByRole("tab", { name: "Famiglia" }).click();
    await page.getByTestId("family-nav-siblings").click();
    await expect(page.getByTestId("siblings-primary")).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("siblings-guest")).toHaveAttribute("aria-checked", "false");
    await page.goto("/history");
    await expect(page.locator('[data-testid^="history-session-"]')).toHaveCount(0);
  });
});
