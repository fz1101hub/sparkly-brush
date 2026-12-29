import { expect, test, type Page } from "@playwright/test";

async function completeFirstRun(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("onboarding-overlay")).toBeVisible();
  for (let pageIndex = 0; pageIndex < 4; pageIndex += 1) await page.getByTestId("onboarding-next").click();
  await page.getByTestId("starter-bloopi").click();
  await page.getByTestId("starter-confirm").click();
  await expect(page.getByTestId("today-screen")).toBeVisible();
}

/** Without a share window the message is shown, to be copied. */
const withoutShare = (page: Page) => page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));

async function moonMessage(page: Page) {
  await page.getByTestId("moon-send").click();
  return (await page.getByTestId("moon-message").textContent())!;
}

test.describe("nona serie: fino alla Luna insieme e il fumetto", () => {
  test("due famiglie spingono lo stesso razzo con un messaggio", async ({ page, browser }) => {
    const NOW = new Date(2026, 10, 15, 19, 30);
    await page.clock.install({ time: NOW });
    await withoutShare(page);
    await completeFirstRun(page);
    await expect(page.getByTestId("home-moon")).toHaveCount(0);
    await page.goto("/collection");
    await page.getByTestId("village-moon").click();
    await page.getByTestId("moon-name").fill("I cugini di Roma");
    await page.getByTestId("moon-goal-120").click();
    await page.getByTestId("moon-start").click();
    await expect(page.getByTestId("moon-next")).toContainText("sulla rampa");
    const invitation = await moonMessage(page);

    const context = await browser.newContext({ locale: "it-IT" });
    const cousin = await context.newPage();
    await cousin.clock.install({ time: NOW });
    await withoutShare(cousin);
    await completeFirstRun(cousin);
    await cousin.goto("/moon-trip");
    await cousin.getByTestId("moon-input").fill(invitation.slice(0, -2));
    await expect(cousin.getByTestId("moon-problem")).toBeVisible();
    await cousin.getByTestId("moon-input").fill(invitation);
    await expect(cousin.getByTestId("moon-invite")).toContainText("I cugini di Roma");
    await cousin.getByTestId("moon-name").fill("Gli zii di Bari");
    await cousin.getByTestId("moon-board").click();
    await expect(cousin.getByTestId("moon-crew")).toHaveCount(2);

    // The cousin brushes: the rocket leaves, and the reward tells where it is.
    await cousin.goto("/");
    await cousin.getByTestId("manual-start-stop").click();
    await expect(cousin.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
    await expect(cousin.getByTestId("brushing-opened")).toContainText(/Il razzo è a [\d.]+ km dalla Terra/);
    await cousin.goto("/moon-trip");
    await expect(cousin.getByTestId("moon-stop-liftoff")).toBeVisible();
    const kilometres = (await cousin.getByTestId("moon-km").textContent())!;
    const news = await moonMessage(cousin);
    await context.close();

    await page.getByTestId("moon-input").fill(news);
    await expect(page.getByTestId("moon-news")).toContainText("Nuovi a bordo: Gli zii di Bari. Il razzo sale di");
    await page.getByTestId("moon-load").click();
    await expect(page.getByTestId("moon-thanks")).toBeVisible();
    await expect(page.getByTestId("moon-km")).toHaveText(kilometres);
    await page.getByTestId("moon-input").fill(news);
    await expect(page.getByTestId("moon-problem")).toContainText("Niente di nuovo");
    // Kept after the app is opened again.
    await page.goto("/");
    await expect(page.getByTestId("home-moon")).toContainText("Fino alla Luna");
    await page.getByTestId("home-moon").click();
    await expect(page.getByTestId("moon-crew")).toHaveCount(2);
  });

  test("un fumetto si compone, si rilegge e sta in un foglio", async ({ page }) => {
    await page.addInitScript(() => {
      const said: string[] = [];
      Object.assign(window, { __said: said });
      window.speechSynthesis.speak = (utterance) => void said.push(`${utterance.pitch}|${utterance.text}`);
    });
    await completeFirstRun(page);
    await page.goto("/collection");
    await page.getByTestId("village-comics").click();
    await page.getByTestId("comic-idea-hiccup").click();
    await expect(page.getByTestId("comic-panel-1-words")).toHaveText("Hic! Aiuto! Hic! Non riesco a smettere!");
    await page.getByTestId("comic-number-1").click();
    await page.getByTestId("comic-tool-left").click();
    await page.getByTestId("comic-left-bloopi").click();
    await page.getByTestId("comic-left-face-scared").click();
    await page.getByTestId("comic-tool-words").click();
    await page.getByTestId("comic-line").fill("Prova a stare a testa in giù, mostro, e bevi un bicchiere d’acqua fresca!");
    await page.getByTestId("comic-tool-name").click();
    await page.getByTestId("comic-title").fill("Hic a testa in giù");
    // Leaving the page at once does not lose what was just typed.
    await page.getByTestId("comic-mode-read").click();
    await expect(page.getByTestId("comic-panel-2-words")).toContainText("testa in giù, mostro");
    // The words stay inside their picture.
    const [balloon, picture] = await Promise.all(["comic-panel-2-words", "comic-panel-2"].map(async (id) => (await page.getByTestId(id).boundingBox())!));
    expect(balloon.y + balloon.height).toBeLessThan(picture.y + picture.height * 0.5);

    await page.goto("/comics");
    await page.getByTestId("comic-open").click();
    await page.getByTestId("comic-mode-read").click();
    await expect(page.getByTestId("comic-strip")).toContainText("Hic a testa in giù");
    const opened = page.waitForEvent("popup");
    await page.getByTestId("comic-print").click();
    const sheet = await opened;
    await sheet.waitForLoadState();
    await expect(sheet.locator(".panel")).toHaveCount(4);
    await expect(sheet.locator('[data-panel="2"] [data-actor=bloopi]')).toHaveAttribute("data-face", "scared");
    await expect(sheet.locator('[data-panel="2"]')).toContainText("testa in giù, mostro");
    expect(await sheet.locator("img").evaluateAll((images) => images.every((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    // One page, with all four pictures whole inside it.
    const paper = (await sheet.locator(".page").boundingBox())!;
    for (const box of await sheet.locator(".panel").evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON() as DOMRect))) {
      expect(box.left).toBeGreaterThan(paper.x + 15);
      expect(box.right).toBeLessThan(paper.x + paper.width - 15);
      expect(box.bottom).toBeLessThan(paper.y + paper.height - 15);
    }
    await page.getByTestId("comic-listen").click();
    const said = await page.evaluate(() => (window as unknown as { __said: string[] }).__said);
    expect(said[0]).toContain("Hic! Aiuto!");
  });
});
