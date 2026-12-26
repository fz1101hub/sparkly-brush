import { expect, test, type Page } from "@playwright/test";

async function completeFirstRun(page: Page) {
  await page.goto("/");
  for (let pageIndex = 0; pageIndex < 4; pageIndex += 1) await page.getByTestId("onboarding-next").click();
  await page.getByTestId("starter-bloopi").click();
  await page.getByTestId("starter-confirm").click();
  await expect(page.getByTestId("today-screen")).toBeVisible();
}

const left = async (page: Page, testID: string) => (await page.getByTestId(testID).boundingBox())!.x;

/** The upper right molar is drawn on the left of the map, as the dentist sees it, in every language. */
const teeth = async (page: Page) => {
  const ids = await page.getByTestId("tooth-map").locator('[data-testid^="tooth-"]').evaluateAll((all) =>
    all.map((tooth) => [tooth.getAttribute("data-testid"), Math.round(tooth.getBoundingClientRect().left)] as const));
  return Object.fromEntries(ids);
};

test.describe("rumeno, ucraino e arabo", () => {
  test("in arabo l'app si legge da destra, ma denti e orari restano al loro posto", async ({ page }) => {
    await completeFirstRun(page);
    expect(await left(page, "tab-today")).toBeLessThan(await left(page, "tab-family"));
    await page.goto("/tooth-names");
    await expect(page.getByTestId("tooth-map")).toBeVisible();
    const before = await teeth(page);
    expect(Object.keys(before).length).toBe(20);

    await page.goto("/settings?group=app");
    await page.getByRole("radio", { name: "العربية" }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    expect(await left(page, "tab-today")).toBeGreaterThan(await left(page, "tab-family"));

    await page.goto("/tooth-names");
    await expect(page.getByTestId("tooth-map")).toBeVisible();
    expect(await teeth(page)).toEqual(before);

    await page.goto("/settings?group=reminders");
    await page.getByTestId("reminders-morning").click();
    await page.getByTestId("time-hour-07").click();
    await page.getByTestId("time-minute-45").click();
    await expect(page.getByTestId("time-shown")).toHaveText("07:45");
    // Hours before minutes, as on the brush and on every clock.
    expect(await page.getByTestId("time-shown").evaluate((element) => {
      const range = document.createRange();
      const text = [...element.childNodes].filter((node) => node.textContent);
      range.selectNodeContents(text[0]);
      const first = range.getBoundingClientRect().left;
      range.selectNodeContents(text[text.length - 1]);
      return first <= range.getBoundingClientRect().left;
    })).toBe(true);
    await page.getByTestId("time-done").click();
    await expect(page.getByTestId("reminders-morning")).toContainText("07:45");

    // Back to a language read from the left without closing the app.
    await page.goto("/settings?group=app");
    await page.getByRole("radio", { name: "Italiano" }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    expect(await left(page, "tab-today")).toBeLessThan(await left(page, "tab-family"));
  });

  for (const { locale, lang, today } of [
    { locale: "ro-RO", lang: "ro", today: "Azi" },
    { locale: "uk-UA", lang: "uk", today: "Сьогодні" },
    { locale: "ar-EG", lang: "ar", today: "اليوم" },
  ]) {
    test(`parte da sola nella lingua del telefono: ${lang}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ locale, baseURL, viewport: { width: 320, height: 640 } });
      const page = await context.newPage();
      await completeFirstRun(page);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.getByTestId("tab-today")).toContainText(today);
      // On a small phone no page is wider than the screen.
      const tooWide: Record<string, unknown> = {};
      for (const path of ["/", "/settings", "/device", "/parent", "/missions", "/collection", "/quiz", "/backup", "/dental-booklet", "/tooth-names", "/reports", "/new-phone", "/family-quiz", "/home-voices"]) {
        await page.goto(path);
        await expect(page.getByTestId("tab-today")).toBeVisible();
        const wide = await page.evaluate(() => [...document.querySelectorAll("[dir], div")].filter((element) => {
          const box = element.getBoundingClientRect();
          return element.childElementCount === 0 && element.textContent?.trim() && box.width > 1 && (box.right > innerWidth + 1 || box.left < -1);
        }).map((element) => element.textContent));
        if (wide.length) tooWide[path] = wide;
      }
      expect(tooWide).toEqual({});
      await context.close();
    });
  }
});
