import { expect, test, type Page } from "@playwright/test";

async function completeFirstRun(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("onboarding-overlay")).toBeVisible();
  for (let pageIndex = 0; pageIndex < 4; pageIndex += 1) await page.getByTestId("onboarding-next").click();
  await page.getByTestId("starter-bloopi").click();
  await page.getByTestId("starter-confirm").click();
  await expect(page.getByTestId("today-screen")).toBeVisible();
}

/** A whole brushing with the timer; what it opened is read before the reward closes. */
async function brush(page: Page, opened: RegExp | null) {
  await page.goto("/");
  await page.getByTestId("manual-start-stop").click();
  await expect(page.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
  if (opened) await expect(page.getByTestId("brushing-opened")).toContainText(opened);
  else await expect(page.getByTestId("brushing-opened")).toHaveCount(0);
  await page.getByTestId("session-reward-dismiss").click();
}

/** Without a share window the message is shown, to be copied. */
const withoutShare = (page: Page) => page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));

async function printed(page: Page, button: string) {
  const opened = page.waitForEvent("popup");
  await page.getByTestId(button).click();
  const sheet = await opened;
  await sheet.waitForLoadState();
  return sheet;
}

test.describe("settima serie: caccia al tesoro, indovinello, visite e teatrino", () => {
  test("caccia e indovinello: la spazzolata della sera apre l'indizio e la risposta", async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 10, 10, 19, 30) });
    await completeFirstRun(page);
    await expect(page.getByTestId("home-hunt")).toHaveCount(0);
    // The icon is a letter of the icons' own alphabet.
    const question = (await page.getByTestId("home-riddle").textContent())!.replace(/\p{Co}/gu, "").trim();

    await page.goto("/collection");
    await page.getByTestId("village-hunt").click();
    await page.getByTestId("hunt-prepare").click();
    await page.getByTestId("hunt-steps-3").click();
    await page.getByTestId("hunt-write-1").click();
    await page.getByTestId("hunt-text-1").fill("Dove dorme il gatto");
    await page.getByTestId("hunt-start").click();
    await expect(page.getByTestId("hunt-waiting")).toBeVisible();
    await expect(page.getByTestId("treasure-hunt-screen")).not.toContainText("Dove dorme il gatto");

    await page.goto("/day-riddle");
    await expect(page.getByTestId("riddle-today-question")).toHaveText(question);
    await expect(page.getByTestId("riddle-today-waits")).toBeVisible();

    await brush(page, /indizio da aprire[\s\S]*risposta dell’indovinello/);
    // In the evening the good-night screen follows the reward.
    await page.goto("/");
    await page.getByTestId("home-hunt").click();
    await page.getByTestId("hunt-open").click();
    await expect(page.getByTestId("hunt-clue-1")).toContainText("Dove dorme il gatto");
    await expect(page.getByTestId("hunt-waiting")).toBeVisible();

    await page.goto("/");
    await expect(page.getByTestId("home-hunt")).toContainText("Caccia al tesoro · 1/3");
    await page.getByTestId("home-riddle").click();
    await page.getByTestId("riddle-today-open").click();
    await page.getByTestId("riddle-today-win").click();
    await expect(page.getByTestId("riddle-wins")).toContainText("1");
    // Kept after the app is opened again, and no longer announced on Today.
    await page.goto("/");
    await expect(page.getByTestId("home-hunt")).toBeVisible();
    await expect(page.getByTestId("home-riddle")).toHaveCount(0);
  });

  test("la creatura passa da un telefono all'altro con un messaggio", async ({ page, browser }) => {
    await withoutShare(page);
    await completeFirstRun(page);
    await page.goto("/creature-visits");
    await page.getByTestId("visit-gift-shell").click();
    await page.getByTestId("visit-say-story").click();
    await page.getByTestId("visit-send").click();
    const message = (await page.getByTestId("visit-message").textContent())!;
    await page.getByTestId("visit-input").fill(message);
    await expect(page.getByTestId("visit-problem")).toContainText("partito da qui");

    const context = await browser.newContext({ locale: "it-IT" });
    const friend = await context.newPage();
    await completeFirstRun(friend);
    await friend.goto("/collection");
    await friend.getByTestId("village-visits").click();
    await friend.getByTestId("visit-input").fill(message.slice(0, -2));
    await expect(friend.getByTestId("visit-problem")).toBeVisible();
    await friend.getByTestId("visit-input").fill(message);
    await expect(friend.getByTestId("visit-preview")).toContainText("Mi racconti una storia?");
    await friend.getByTestId("visit-welcome").click();
    await expect(friend.getByTestId("visit-arrived")).toBeVisible();
    await expect(friend.getByTestId("visit-shelf")).toContainText("una conchiglia");
    await friend.goto("/");
    await expect(friend.getByTestId("home-visit")).toContainText("è in visita da te");
    await context.close();
  });

  test("il teatrino: marionette e copione stanno ognuno in una pagina, e le voci si ascoltano", async ({ page }) => {
    await page.addInitScript(() => {
      const said: string[] = [];
      Object.assign(window, { __said: said });
      window.speechSynthesis.speak = (utterance) => void said.push(`${utterance.pitch}|${utterance.text}`);
    });
    await completeFirstRun(page);
    await page.goto("/collection");
    await page.getByTestId("village-theatre").click();
    const sheet = await printed(page, "theatre-print");
    await expect(sheet.locator(".figure")).toHaveCount(4);
    const picture = sheet.locator("[data-puppet=creature] img");
    expect(await picture.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth)).toBe(300);
    // Nothing is cut away at the edges, and the two columns do not touch.
    const strips = await sheet.locator(".strip").evaluateAll((items) => items.map((item) => item.getBoundingClientRect()).map(({ left, right, bottom }) => ({ left, right, bottom })));
    expect(strips[0].right).toBeLessThan(strips[1].left);
    const paper = (await sheet.locator(".page").boundingBox())!;
    expect(Math.max(...strips.map((strip) => strip.right))).toBeLessThan(paper.x + paper.width - 20);
    expect(Math.max(...strips.map((strip) => strip.bottom))).toBeLessThan(paper.y + paper.height - 20);

    await page.getByTestId("theatre-scene-looseTooth").click();
    const script = await printed(page, "theatre-print-scene");
    await expect(script.locator(".lines > div")).toHaveCount(8);
    await expect(script.locator("body")).toContainText("Il dente che balla");
    await page.getByTestId("theatre-listen").click();
    const said = await page.evaluate(() => (window as unknown as { __said: string[] }).__said);
    expect(said[0]).toContain("Il mio dente balla!");
  });
});
