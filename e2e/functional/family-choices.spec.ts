import { expect, test, type Page } from "@playwright/test";

async function completeFirstRun(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("onboarding-overlay")).toBeVisible();
  for (let pageIndex = 0; pageIndex < 4; pageIndex += 1) {
    await page.getByTestId("onboarding-next").click();
  }
  await page.getByTestId("starter-bloopi").click();
  await page.getByTestId("starter-confirm").click();
  await expect(page.getByTestId("today-screen")).toBeVisible();
}

/** The days and choices of a family that has used the app for a while. */
async function changeExtras(page: Page, patch: Record<string, unknown>) {
  await page.evaluate((values) => {
    const key = "brushlings.extras.v1";
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key) ?? "{}"), ...values }));
  }, patch);
}

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

test.describe("scelte della famiglia", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test("le impostazioni hanno quattro gruppi, uno alla volta", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/settings");
    await expect(page.getByTestId("visible-features")).toBeVisible();
    await expect(page.getByTestId("family-wipe")).toHaveCount(0);
    await page.getByTestId("settings-group-reminders").click();
    await expect(page.getByTestId("visible-features")).toHaveCount(0);
    await expect(page.getByTestId("settings-group-reminders")).toHaveAttribute("aria-selected", "true");
    await page.getByTestId("settings-group-app").click();
    await expect(page.getByTestId("family-wipe")).toBeVisible();
  });

  test("versione essenziale: restano timer, creatura e dentista, e tutto torna com'era", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/collection");
    await expect(page.getByTestId("village-quiz")).toBeVisible();
    await page.goto("/settings");
    await page.getByTestId("visible-essential").click();
    await expect(page.getByTestId("visible-village").locator("input")).not.toBeChecked();
    await page.goto("/collection");
    await expect(page.getByTestId("village-visit")).toBeVisible();
    await expect(page.getByTestId("village-quiz")).toHaveCount(0);
    await expect(page.getByTestId("village-library")).toHaveCount(0);
    await page.goto("/missions");
    await expect(page.getByTestId("weekly-challenge")).toHaveCount(0);
    await expect(page.getByTestId("family-boss")).toHaveCount(0);
    await page.goto("/settings");
    await page.getByTestId("visible-essential").click();
    await page.goto("/collection");
    await expect(page.getByTestId("village-quiz")).toBeVisible();
  });

  test("dopo due settimane regolari il genitore può allungare la spazzolata", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/settings?group=brushing");
    await page.getByTestId("session-length-60").click();
    await expect(page.getByTestId("session-length-60")).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("session-growth")).toHaveCount(0);
    const now = new Date();
    const days = Array.from({ length: 12 }, (_, index) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - index - 1, 12)));
    await changeExtras(page, { brushedDays: days, sessionSecondsSince: "2020-01-01" });
    await page.goto("/parent");
    await expect(page.getByTestId("session-growth")).toContainText("Passa a 1 minuto e mezzo");
    await page.getByTestId("session-growth-accept").click();
    await expect(page.getByTestId("session-growth")).toHaveCount(0);
    await page.goto("/settings?group=brushing");
    await expect(page.getByTestId("session-length-90")).toHaveAttribute("aria-checked", "true");
  });

  test("un dente nuovo con il suo giorno entra nel rapporto per il dentista", async ({ page, context }) => {
    await completeFirstRun(page);
    await page.goto("/tooth-mouse");
    await page.getByTestId("tooth-lower-left-0").click();
    await expect(page.getByTestId("teeth-next")).toHaveCount(0);
    await page.getByTestId("teeth-day").fill("2026-02-30");
    await page.getByTestId("teeth-day-save").click();
    await expect(page.getByTestId("teeth-day-error")).toBeVisible();
    await page.getByTestId("teeth-day").fill("2026-02-20");
    await page.getByTestId("teeth-day-save").click();
    await expect(page.getByTestId("mouse-lost-on")).toContainText("20 febbraio 2026");
    await expect(page.getByTestId("teeth-next")).toContainText("tra i 6 e i 7 anni");

    await page.getByTestId("teeth-map-permanent").click();
    await page.getByTestId("tooth-lower-left-0").click();
    await page.getByTestId("teeth-record").click();
    await expect(page.getByTestId("teeth-welcome")).toBeVisible();
    await page.getByTestId("tooth-upper-right-5").click();
    await page.getByTestId("teeth-record-before").click();
    await expect(page.getByTestId("teeth-grown-on")).toContainText("Già spuntato");
    await page.reload();
    await page.getByTestId("teeth-map-permanent").click();
    await expect(page.getByTestId("teeth-grown-count")).toHaveText("2 denti nuovi spuntati");

    await page.goto("/reports");
    const opened = context.waitForEvent("page");
    await page.getByTestId("report-print").click();
    const report = await opened;
    await expect(report.locator("body")).toContainText("Denti da latte caduti");
    await expect(report.locator("body")).toContainText("71 · incisivo centrale, arcata inferiore, a sinistra");
    await expect(report.locator("body")).toContainText("16 · molare, arcata superiore, a destra");
    await expect(report.locator("body")).toContainText("giorno non noto");
  });

  test("il profilo di un grande: timer suo, boss di tutti e spazzolata insieme al bambino", async ({ page }) => {
    await completeFirstRun(page);
    await page.goto("/parent");
    await page.getByTestId("family-nav-grown-ups").click();
    await page.getByTestId("grown-up-input").fill("Mamma");
    await page.getByTestId("grown-up-add").click();
    await expect(page.getByTestId("grown-up-name")).toHaveText("Mamma");
    await expect(page.getByTestId("grown-up-empty")).toBeVisible();
    await page.getByTestId("grown-up-input").fill("mamma");
    await page.getByTestId("grown-up-add").click();
    await expect(page.getByTestId("grown-up-refused")).toBeVisible();
    await page.getByTestId("siblings-start").click();
    await expect(page.getByTestId("siblings-message")).toContainText("Mamma", { timeout: 15_000 });
    await expect(page.getByTestId("grown-up-week")).toContainText("1 spazzolata in 1 giorno");

    await page.goto("/");
    await page.getByTestId("manual-start-stop").click();
    await page.getByTestId("brush-together").click();
    await expect(page.getByTestId("brush-together")).toContainText("Mamma");
    await expect(page.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("session-reward-dismiss").click();

    await page.goto("/grown-ups");
    await expect(page.getByTestId("grown-up-week")).toContainText("2 spazzolate in 1 giorno");
    await page.goto("/missions");
    await expect(page.getByTestId("family-boss")).toContainText("Mamma");

    page.once("dialog", (dialog) => void dialog.accept());
    await page.goto("/grown-ups");
    await page.getByTestId("grown-up-remove").click();
    await expect(page.getByTestId("grown-up-name")).toHaveCount(0);
  });

  test("telefono nuovo: dal primo avvio alla guida, passo per passo", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("onboarding-new-phone").click();
    await expect(page.getByTestId("new-phone-screen")).toBeVisible();
    await expect(page.getByTestId("onboarding-overlay")).toHaveCount(0);
    await expect(page.getByTestId("new-phone-new")).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("family-backup-pick")).toBeVisible();
    await expect(page.getByTestId("family-backup-export")).toHaveCount(0);
    for (const step of ["file", "open", "children", "reminders", "handle", "lock"]) {
      await expect(page.getByTestId("new-phone-finished")).toHaveCount(0);
      await page.getByTestId(`new-phone-step-new-${step}`).click();
    }
    await expect(page.getByTestId("new-phone-finished")).toBeVisible();
    await page.getByTestId("new-phone-old").click();
    await expect(page.getByTestId("family-backup-export")).toBeVisible();
    await page.getByTestId("new-phone-link-old-wipe").click();
    await expect(page.getByTestId("family-wipe")).toBeVisible();
  });
});
