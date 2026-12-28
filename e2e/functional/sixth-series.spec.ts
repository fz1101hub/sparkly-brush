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

/** Everything the app says aloud, in `window.__said`. */
async function listen(page: Page) {
  await page.addInitScript(() => {
    const said: string[] = [];
    Object.assign(window, { __said: said });
    window.speechSynthesis.speak = (utterance) => void said.push(utterance.text);
  });
}
const said = (page: Page) => page.evaluate(() => (window as unknown as { __said: string[] }).__said);

test.describe("sesta serie: cura, scheda salute, giornata, patente, pastiglie, merende e spazzolate speciali", () => {
  test("cura e scheda salute: Oggi, pronto soccorso e rapporto", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 10, 10, 0));
    await completeFirstRun(page);
    await expect(page.getByTestId("home-cure")).toHaveCount(0);
    await page.goto("/dental-booklet");
    await page.getByTestId("booklet-cure").click();
    await page.getByTestId("cure-what").fill("Collutorio alla clorexidina");
    await page.getByTestId("cure-times-2").click();
    await page.getByTestId("cure-days-7").click();
    await page.getByTestId("cure-add").click();
    await expect(page.getByTestId("cure-count")).toContainText("0 su 14");
    await page.goto("/");
    await page.getByTestId("cure-dose-08:00").click();
    await expect(page.getByTestId("cure-dose-08:00")).toHaveAttribute("aria-checked", "true");

    await page.goto("/health-card");
    await page.getByTestId("health-allergies").fill("lattice");
    await page.getByTestId("health-save").click();
    await expect(page.getByTestId("health-saved")).toBeVisible();
    await page.goto("/first-aid");
    await expect(page.getByTestId("first-aid-health")).toContainText("lattice");

    await page.goto("/snack-diary");
    await page.getByTestId("snacks-start").click();
    await page.getByTestId("snacks-moment-afternoon").click();
    await page.getByTestId("snacks-add-juice").click();
    await expect(page.getByTestId("snack")).toHaveCount(1);

    await page.goto("/reports");
    const report = await printed(page, "report-print");
    const body = report.locator("body");
    await expect(body).toContainText("lattice");
    await expect(body).toContainText("Segnate: 1 su 14");
    await expect(body).toContainText("Succo di frutta");
  });

  test("la giornata passa da un telefono all'altro con un messaggio, una volta sola", async ({ page, browser }) => {
    // Without a share window the message is shown, to be copied.
    await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
    await completeFirstRun(page);
    await page.getByTestId("manual-start-stop").click();
    await expect(page.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("session-reward-dismiss").click();
    await page.goto("/day-share");
    await expect(page.getByTestId("day-share-line")).toHaveCount(1);
    await page.getByTestId("day-share-send").click();
    const message = await page.getByTestId("day-share-message").innerText();

    const other = await browser.newContext({ locale: "it-IT", baseURL: new URL(page.url()).origin });
    const phone = await other.newPage();
    await completeFirstRun(phone);
    await phone.goto("/parent");
    await phone.getByTestId("family-nav-day-share").click();
    await expect(phone.getByTestId("day-share-empty")).toBeVisible();
    await phone.getByTestId("day-share-input").fill(`Ciao! ${message}\nA domani`);
    await expect(phone.getByTestId("day-share-preview")).toContainText("completa");
    await phone.getByTestId("day-share-add").click();
    await expect(phone.getByTestId("day-share-added")).toContainText("1 spazzolata aggiunta");
    await phone.getByTestId("day-share-input").fill(message);
    await phone.getByTestId("day-share-add").click();
    await expect(phone.getByTestId("day-share-added")).toContainText("C’era già tutto");
    await phone.goto("/history");
    await expect(phone.locator('[data-testid^="history-session-"]')).toHaveCount(1);
    await other.close();
  });

  test("patente e prova delle pastiglie colorate", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 10, 10, 0));
    await completeFirstRun(page);
    await page.goto("/licence");
    for (const skill of ["paste", "surfaces", "back", "time", "spit"]) await page.getByTestId(`licence-${skill}`).click();
    await expect(page.getByTestId("licence-ready")).toBeVisible();
    const licence = await printed(page, "licence-print");
    await expect(licence.locator("body")).toContainText("Sputo e non risciacquo");

    await page.goto("/plaque-test");
    const teeth = page.getByTestId("tooth-map").getByRole("button");
    await teeth.nth(0).click();
    await teeth.nth(1).click();
    await expect(page.getByTestId("plaque-count")).toHaveText("2 denti colorati");
    await pickDay(page, "plaque-day", "2026-10-05");
    await page.getByTestId("plaque-save").click();
    await expect(page.getByTestId("plaque-count")).toHaveText("0 denti colorati");
    await teeth.nth(1).click();
    await page.getByTestId("plaque-save").click();
    await expect(page.getByTestId("plaque-compare")).toHaveText("Denti colorati: prima 2, adesso 1.");
    await expect(page.getByTestId("plaque-again")).toBeVisible();
    await expect(page.getByTestId("plaque-next")).toContainText("10 dicembre");
  });

  test("la telecronaca racconta la spazzolata fino alla fine", async ({ page }) => {
    await listen(page);
    await completeFirstRun(page);
    await page.getByTestId("home-brush-modes").click();
    await page.getByTestId("commentator-pirate").click();
    await expect.poll(async () => (await said(page)).join()).toContain("Arrr");
    await expect(page.getByTestId("face-down-app-only")).toBeVisible();
    await page.goto("/");
    await page.getByTestId("manual-start-stop").click();
    await expect(page.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
    const lines = await said(page);
    expect(lines[0]).toContain("Su le vele");
    expect(lines.join()).toContain("Terra in vista");
    expect(lines.join()).toContain("Tesoro trovato");
    expect(lines.join()).not.toMatch(/[{}]/);
  });

  test("la sera il cielo accende le stelle, e nel giorno al contrario si parte dall'ultima zona", async ({ page }) => {
    // 20 November 2026 is that month's backwards day.
    await page.clock.install({ time: new Date(2026, 10, 20, 20, 30) });
    await completeFirstRun(page);
    await expect(page.getByTestId("home-brush-modes")).toContainText("giorno al contrario");
    await page.getByTestId("home-brush-modes").click();
    await page.getByTestId("sky-switch").click();
    await page.getByTestId("backwards-toggle").click();
    await page.goto("/");
    await page.getByTestId("manual-start-stop").click();
    await page.clock.runFor(1_400);
    await expect(page.getByTestId("sky-session")).toBeVisible();
    await expect(page.getByTestId("session-backwards")).toContainText("oirartnoc la onroiG");
    // The last zone is the first one done: its constellation has a name, the first zone's not yet.
    await expect(page.getByTestId("sky-orion")).toHaveAttribute("aria-label", /Orione$/);
    await expect(page.getByTestId("sky-bear")).toHaveAttribute("aria-label", /0 su 7$/);
    await page.clock.runFor(6_000);
    await expect(page.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
  });

  test("di giorno la sessione resta quella del tema", async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 10, 21, 8, 30) });
    await completeFirstRun(page);
    await page.goto("/brush-modes");
    await expect(page.getByTestId("modes-backwards")).toHaveCount(0);
    await page.getByTestId("sky-switch").click();
    await page.goto("/");
    await page.getByTestId("manual-start-stop").click();
    await page.clock.runFor(500);
    await expect(page.getByTestId("session-surface")).toBeVisible();
    await expect(page.getByTestId("sky-session")).toHaveCount(0);
    await expect(page.getByTestId("session-backwards")).toHaveCount(0);
  });

  test("capricci, dentista dei peluche e posta del topolino", async ({ page, browserName }) => {
    await completeFirstRun(page);
    await page.goto("/tantrum");
    await page.getByTestId("tantrum-weak").click();
    await expect(page.getByTestId("tantrum-says")).toContainText("non mi convince");
    for (let round = 0; round < 3; round += 1) {
      await page.getByTestId("tantrum-good1").click();
      await page.getByTestId("tantrum-next").click();
    }
    await page.getByTestId("tantrum-brush").click();
    await expect(page.getByTestId("today-screen")).toBeVisible();

    await page.goto("/dentist-visit");
    await page.getByTestId("visit-plush").click();
    await page.getByTestId("plush-kind-unicorn").click();
    await page.getByTestId("plush-name").fill("Stellina");
    await page.getByTestId("plush-tooth-add").click();
    await page.getByTestId("plush-finding-brave").click();
    await page.getByTestId("plush-advice-hug").click();
    await page.getByTestId("plush-save").click();
    const report = await printed(page, (await page.locator('[data-testid^="plush-print-"]').getAttribute("data-testid"))!);
    await expect(report.locator("body")).toContainText("Paziente: Stellina");

    await page.goto("/tooth-mouse");
    await page.getByTestId("tooth-lower-left-0").click();
    await page.getByTestId("mouse-record").click();
    await expect(page.getByTestId("mouse-lost-on")).toBeVisible();
    const letter = await printed(page, "mouse-post-print");
    await expect(letter.locator("body")).toContainText("Ho saputo del tuo dente");
    // One sheet, with the box.
    if (browserName === "chromium") {
      const pdf = await letter.pdf({ preferCSSPageSize: true });
      expect(pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g)).toHaveLength(1);
    }
  });

  test("la capsula del tempo resta chiusa fino al prossimo dente", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 10, 10, 10, 0));
    await completeFirstRun(page);
    await page.goto("/time-capsule");
    await page.getByTestId("capsule-new").click();
    await page.getByTestId("capsule-write").fill("So già fischiare!");
    await page.getByTestId("capsule-seal").click();
    await expect(page.getByTestId("capsule-closed")).toContainText("prossimo dente");
    await expect(page.getByText("fischiare")).toHaveCount(0);
    await page.goto("/");
    await expect(page.getByTestId("today-screen")).toBeVisible();
    await expect(page.getByTestId("home-capsule")).toHaveCount(0);

    await page.clock.setFixedTime(new Date(2027, 1, 3, 10, 0));
    await page.goto("/tooth-mouse");
    await page.getByTestId("tooth-lower-left-0").click();
    await page.getByTestId("mouse-record").click();
    await expect(page.getByTestId("mouse-lost-on")).toBeVisible();
    await page.goto("/");
    await page.getByTestId("home-capsule").click();
    await page.getByTestId("capsule-open").click();
    await expect(page.getByTestId("capsule-text")).toHaveText("So già fischiare!");
    await page.goto("/");
    await expect(page.getByTestId("today-screen")).toBeVisible();
    await expect(page.getByTestId("home-capsule")).toHaveCount(0);
  });

  test("il mostro disegnato si fotografa solo dal telefono, e qui lo spiega", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/my-monster");
    await expect(page.getByTestId("monster-app-only")).toBeVisible();
    await expect(page.getByTestId("monster-steps")).toContainText("Un grande apre la fotocamera");
  });
});
