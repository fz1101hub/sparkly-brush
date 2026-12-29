import { chromium, type FullConfig } from "@playwright/test";

/**
 * Opens the app once before the tests. The development server builds it at the first opening, which
 * takes longer than a test may last: the first test would pay for all of them.
 */
export default async function warmUp(config: FullConfig) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(config.projects[0].use.baseURL!, { timeout: 180_000 });
    await page.getByTestId("onboarding-overlay").waitFor({ timeout: 60_000 });
  } finally {
    await browser.close();
  }
}
