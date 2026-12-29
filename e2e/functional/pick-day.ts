import type { Page } from "@playwright/test";

/** Opens a date field and taps the day (YYYY-MM-DD), moving month by month to reach it. */
export async function pickDay(page: Page, field: string, day: string) {
  await page.getByTestId(field).click();
  await page.getByTestId("date-picker").waitFor();
  for (let step = 0; step < 36; step += 1) {
    const shown = await page.locator('[data-testid^="date-2"]').first().getAttribute("data-testid");
    const month = shown!.slice("date-".length, "date-".length + 7);
    if (month === day.slice(0, 7)) break;
    await page.getByTestId(month < day ? "date-next-month" : "date-previous-month").click();
  }
  await page.getByTestId(`date-${day}`).click();
}
