import { expect, test, type Page } from "@playwright/test";

async function completeFirstRun(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("onboarding-overlay")).toBeVisible();
  for (let pageIndex = 0; pageIndex < 4; pageIndex += 1) await page.getByTestId("onboarding-next").click();
  await page.getByTestId("starter-bloopi").click();
  await page.getByTestId("starter-confirm").click();
  await expect(page.getByTestId("today-screen")).toBeVisible();
}

async function printed(page: Page, button: string) {
  const opened = page.waitForEvent("popup");
  await page.getByTestId(button).click();
  const sheet = await opened;
  await sheet.waitForLoadState();
  return sheet;
}

test.describe("ottava serie: stasera no, giro del mondo, giornale e banda", () => {
  test("viaggio, banda e giornale: una spazzolata della domenica sera li muove tutti", async ({ page }) => {
    await page.addInitScript(() => {
      const list: string[] = [];
      Object.assign(window, { __played: list });
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { list.push(this.src); return play.call(this); };
    });
    await page.clock.install({ time: new Date(2026, 10, 15, 19, 30) });
    await completeFirstRun(page);
    await expect(page.getByTestId("home-tour")).toHaveCount(0);
    await expect(page.getByTestId("home-paper")).toHaveCount(0);

    await page.goto("/collection");
    await page.getByTestId("village-tour").click();
    await page.getByTestId("tour-start").click();
    await expect(page.getByTestId("tour-next")).toContainText("La valigia è pronta");
    await page.goto("/brush-modes");
    await page.getByTestId("band-switch").click();
    await expect(page.getByTestId("band-order")).toContainText("🪥 → 🥁 → 🎸 → 🎹");
    await page.getByTestId("band-drum").click();
    await expect(page.getByTestId("band-order")).toContainText("🪥 → 🎸 → 🎹 → 🥁");

    await page.goto("/");
    await page.getByTestId("manual-start-stop").click();
    await expect(page.getByTestId("session-band-on").first()).toBeVisible();
    await expect(page.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("brushing-opened")).toContainText("Nuova tappa: Dublino! «Dia duit»");
    // Real sound files: the browser can read them, and a turn of the music lasts as long as it should.
    const lengths = await page.evaluate(async () => {
      const audio = new AudioContext();
      const list = (window as unknown as { __played: string[] }).__played.filter((uri) => uri.startsWith("data:audio/wav"));
      const all = await Promise.all([...new Set(list)].map(async (uri) => (await audio.decodeAudioData(await (await fetch(uri)).arrayBuffer())).duration));
      return all.map((seconds) => Math.round(seconds * 10) / 10);
    });
    expect(lengths).toContain(16.6);
    // The last one is the finale of the whole band, shorter than a turn.
    expect(lengths.at(-1)!).toBeLessThan(10);
    await page.getByTestId("session-reward-dismiss").click();

    await page.goto("/");
    await expect(page.getByTestId("home-tour")).toContainText("Dublino · 1/80");
    await page.getByTestId("home-tour").click();
    await expect(page.getByTestId("tour-hello")).toContainText("Dia duit");
    const passport = await printed(page, "tour-print");
    await expect(passport.locator(".place")).toHaveCount(80);
    await expect(passport.locator(".stamp")).toHaveCount(1);

    await page.goto("/");
    await page.getByTestId("home-paper").click();
    await expect(page.getByTestId("paper-tour")).toContainText("Dublino");
    await expect(page.getByTestId("paper-brushings")).toContainText("1 spazzolata in una settimana");
    const sheet = await printed(page, "paper-print");
    await expect(sheet.locator("body")).toContainText("1 spazzolata in una settimana");
    // Kept after the app is opened again.
    await page.goto("/brush-modes");
    await expect(page.getByTestId("band-order")).toContainText("🪥 → 🎸 → 🎹 → 🥁");
  });

  test("«Stasera no»: i perché si segnano dal telefono e dopo due settimane arriva una proposta", async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 10, 2, 9, 0) });
    await completeFirstRun(page);
    await page.getByTestId("tab-family").click();
    await page.getByTestId("family-nav-skip").click();
    await page.getByTestId("skip-start").click();
    await expect(page.getByTestId("skip-progress")).toHaveText("Giorno 1 di 14");
    await page.clock.setSystemTime(new Date(2026, 10, 5, 9, 0));
    await page.goto("/");
    await expect(page.getByTestId("home-skip")).toContainText("un perché da segnare");
    await page.getByTestId("home-skip").click();
    await expect(page.getByTestId("skipped-2026-11-03-morning")).toBeVisible();
    await expect(page.getByTestId("skipped-2026-11-02-morning")).toHaveCount(0);
    for (const day of ["02", "03", "04"]) await page.getByTestId(`skip-2026-11-${day}-evening-tired`).click();
    await page.clock.setSystemTime(new Date(2026, 10, 17, 9, 0));
    await page.goto("/skip-diary");
    await expect(page.getByTestId("skip-count-tired")).toContainText("3");
    await expect(page.getByTestId("skip-remedy")).toContainText("dopo cena");
    await page.getByTestId("skip-remedy-open").click();
    await expect(page).toHaveURL(/settings\?group=reminders/);
    await page.goto("/skip-diary");
    await page.getByTestId("skip-again").click();
    await expect(page.getByTestId("skip-progress")).toHaveText("Giorno 1 di 14");
  });
});
