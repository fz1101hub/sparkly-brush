import { expect, test, type Page } from "@playwright/test";

async function completeFirstRun(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("onboarding-overlay")).toBeVisible();
  for (let pageIndex = 0; pageIndex < 4; pageIndex += 1) await page.getByTestId("onboarding-next").click();
  await page.getByTestId("starter-bloopi").click();
  await page.getByTestId("starter-confirm").click();
  await expect(page.getByTestId("today-screen")).toBeVisible();
}

/** The real encryption of the browser build, not the mock of the unit tests. */
test("la password del file parte dal codice di recupero e si può cambiare senza ricordarla", async ({ page }) => {
  await completeFirstRun(page);
  await page.goto("/backup");
  await page.getByTestId("lock-set").click();
  await page.getByTestId("lock-password").fill("tre gatti rossi");
  await page.getByTestId("lock-repeat").fill("tre gatti rossi");
  await page.getByTestId("lock-hint").fill("gli animali di zia");
  await page.getByTestId("lock-continue").click();
  const code = page.getByTestId("lock-code");
  await expect(code).toHaveText(/^([0-9A-Z]{4}-){5}[0-9A-Z]{4}$/, { timeout: 30_000 });
  const first = await code.textContent();
  await expect(page.getByTestId("lock-activate")).toBeDisabled();
  await page.getByTestId("lock-code-saved").click();
  await page.getByTestId("lock-activate").click();
  await expect(page.getByTestId("lock-message")).toContainText("Password attiva");

  // Two months later the app asks for it; a forgotten one is changed here, with the same code.
  await page.evaluate(() => {
    const record = JSON.parse(localStorage.getItem("brushlings.backup-lock.v1")!);
    record.current.checkedAt -= 61 * 86_400_000;
    localStorage.setItem("brushlings.backup-lock.v1", JSON.stringify(record));
  });
  await page.reload();
  await page.getByTestId("lock-check-password").fill("quattro cani");
  await page.getByTestId("lock-check-try").click();
  await expect(page.getByTestId("lock-check-wrong")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("lock-check-password").fill("tre gatti rossi");
  await page.getByTestId("lock-check-try").click();
  await expect(page.getByTestId("lock-check-ok")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("lock-see-code").click();
  await expect(code).toHaveText(first!);
});
