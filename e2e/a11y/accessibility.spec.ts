import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

/** History and toothbrush left the tab bar: they open from the Family tab (PR #10 layout). */
async function openFromFamily(page: Page, target: "family-nav-history" | "family-nav-device") {
  await page.getByTestId("tab-family").click();
  await page.getByTestId(target).click();
}

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const ADDITIONAL_ROUTES = [
  { name: "collection", path: "/collection", title: "Il tuo mondo" },
  { name: "explore", path: "/explore", title: "Isola Sorridente" },
  { name: "history", path: "/history", title: "Storico" },
  { name: "missions", path: "/missions", title: "Missioni" },
  { name: "rewards", path: "/rewards", title: "I tuoi premi" },
  { name: "habitat", path: "/habitat", title: "La tana" },
  { name: "parent", path: "/parent", title: "Area genitori" },
  { name: "settings", path: "/settings?group=child", title: "Che cosa si vede" },
  { name: "settings-brushing", path: "/settings?group=brushing", title: "Durata della spazzolata con il timer" },
  { name: "settings-reminders", path: "/settings?group=reminders", title: "Orari diversi sabato e domenica" },
  { name: "settings-app", path: "/settings?group=app", title: "Blocco genitori" },
  { name: "hardware-test", path: "/hardware-test", title: "Collaudo hardware" },
  { name: "quiz", path: "/quiz", title: "Quiz del sorriso" },
  { name: "tooth-names", path: "/tooth-names", title: "Nomi dei denti" },
  { name: "museum", path: "/museum", title: "Museo del sorriso" },
  { name: "dentist-visit", path: "/dentist-visit", title: "Prepara la visita dal dentista" },
  { name: "braces", path: "/braces", title: "Modalità apparecchio" },
  { name: "garden", path: "/garden", title: "Orto dei cibi" },
  { name: "bubble-lab", path: "/bubble-lab", title: "Laboratorio delle bolle" },
  { name: "square", path: "/square", title: "Piazza del villaggio" },
  { name: "library", path: "/library", title: "Biblioteca delle storie" },
  { name: "tooth-mouse", path: "/tooth-mouse", title: "Casa del topolino" },
  { name: "babysitter", path: "/babysitter", title: "Modalità babysitter" },
  { name: "album", path: "/album", title: "Album di figurine" },
  { name: "reports", path: "/reports", title: "Stampe e rapporti" },
  { name: "dental-booklet", path: "/dental-booklet", title: "Libretto dentale" },
  { name: "siblings", path: "/siblings", title: "Tutti insieme" },
  { name: "grown-ups", path: "/grown-ups", title: "I grandi di casa" },
  { name: "family-quiz", path: "/family-quiz", title: "Il quiz di casa" },
  { name: "home-voices", path: "/home-voices", title: "Storie con la vostra voce" },
  { name: "first-aid", path: "/first-aid", title: "Pronto soccorso dei denti" },
  { name: "habit-start", path: "/habit", title: "Addio al ciuccio o al pollice" },
  { name: "birthday", path: "/birthday", title: "Compleanno" },
  { name: "family-stories", path: "/family-stories", title: "Le storie di casa" },
  { name: "guest", path: "/siblings?guest=1", title: "Amico ospite" },
  { name: "brushing-guide", path: "/brushing-guide", title: "Come aiutarli a lavarsi i denti" },
  { name: "treatments", path: "/treatments", title: "Che cosa mi fa la dentista?" },
  { name: "courage", path: "/courage", title: "Medaglie del coraggio" },
  { name: "overview", path: "/overview", title: "Tutti i bambini" },
  { name: "year", path: "/year", title: "Il vostro anno di sorrisi" },
  { name: "cure", path: "/cure", title: "La cura del dentista" },
  { name: "health-card", path: "/health-card", title: "Scheda salute" },
  { name: "day-share", path: "/day-share", title: "La giornata all’altro genitore" },
  { name: "licence", path: "/licence", title: "Patente dello spazzolino" },
  { name: "plaque-test", path: "/plaque-test", title: "Prova delle pastiglie colorate" },
  { name: "snack-diary", path: "/snack-diary", title: "Diario delle merende" },
  { name: "brush-modes", path: "/brush-modes", title: "Spazzolate speciali" },
  { name: "tantrum", path: "/tantrum", title: "La creatura fa i capricci" },
  { name: "plush-dentist", path: "/plush-dentist", title: "Dentista dei peluche" },
  { name: "time-capsule", path: "/time-capsule", title: "Capsula del tempo" },
  { name: "my-monster", path: "/my-monster", title: "Il mostro disegnato da te" },
  { name: "treasure-hunt", path: "/treasure-hunt", title: "Caccia al tesoro" },
  { name: "day-riddle", path: "/day-riddle", title: "L’indovinello del giorno" },
  { name: "creature-visits", path: "/creature-visits", title: "La creatura va in visita" },
  { name: "puppet-theatre", path: "/puppet-theatre", title: "Il teatrino" },
  { name: "new-phone", path: "/new-phone", title: "Passa al telefono nuovo" },
  { name: "not-found", path: "/collegamento-inesistente", title: "Pagina non trovata" },
  { name: "skip-diary", path: "/skip-diary", title: "Stasera no" },
  { name: "world-tour", path: "/world-tour", title: "Il giro del mondo in 80 spazzolate" },
  { name: "village-paper", path: "/village-paper", title: "Il giornale del villaggio" },
  { name: "moon-trip", path: "/moon-trip", title: "Fino alla Luna insieme" },
  { name: "comics", path: "/comics", title: "Il fumetto della creatura" },
] as const;

/** A share of the screens for each test, so that new screens add tests and not minutes to one test. */
const ROUTES_PER_TEST = 16;
const ROUTE_GROUPS = Array.from({ length: Math.ceil(ADDITIONAL_ROUTES.length / ROUTES_PER_TEST) }, (_, group) =>
  ADDITIONAL_ROUTES.slice(group * ROUTES_PER_TEST, (group + 1) * ROUTES_PER_TEST),
);

async function scan(page: Page, testInfo: TestInfo, name: string) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  await mkdir("artifacts/playwright/axe", { recursive: true });
  await writeFile(
    `artifacts/playwright/axe/${name}.json`,
    JSON.stringify(results, null, 2),
  );
  await testInfo.attach(`${name}-axe.json`, {
    body: JSON.stringify(results, null, 2),
    contentType: "application/json",
  });
  // The nodes are in the message too: the CI artifacts are not always at hand.
  const violations = results.violations.map(
    (violation) =>
      `${violation.id}: ${violation.description} (${violation.nodes.length}) → ${violation.nodes
        .map((node) => `${node.target.join(" ")} ${node.html.slice(0, 160)}`)
        .join(" | ")}`,
  );
  expect.soft(violations, `Violazioni axe in ${name}`).toEqual([]);
}

async function completeFirstRun(page: Page, starter = "bloopi") {
  await page.goto("/");
  await expect(page.getByTestId("onboarding-overlay")).toBeVisible();
  for (let pageIndex = 0; pageIndex < 4; pageIndex += 1) {
    await page.getByTestId("onboarding-next").click();
  }
  await expect(page.getByTestId("starter-chooser")).toBeVisible();
  await page.getByTestId(`starter-${starter}`).click();
  await page.getByTestId("starter-confirm").click();
  await expect(page.getByTestId("today-screen")).toBeVisible();
}

async function scanSelectedStarters(
  page: Page,
  testInfo: TestInfo,
  prefix = "",
) {
  for (const starter of ["spriggo", "flarello"]) {
    const option = page.getByTestId(`starter-${starter}`);
    await option.click();
    await expect(option).toHaveAttribute("aria-checked", "true");
    await scan(page, testInfo, `${prefix}starter-${starter}`);
  }
}

async function waitForActiveModal(page: Page) {
  await expect(
    page.locator('[aria-modal="true"][role="dialog"]'),
  ).toBeVisible();
}

async function scanBackupComparison(
  page: Page,
  testInfo: TestInfo,
  prefix: string,
) {
  const legacyCode = `BRUSHLINGS-BACKUP-1:${JSON.stringify({
    format: "brushlings-backup",
    version: 1,
    createdAt: Date.now(),
    profile: { selectedId: "bloopi", hasChosenStarter: true },
    customization: { ownedIds: ["bubble-room"] },
    history: [],
  })}`;
  await page.getByTestId("backup-import-code").fill(legacyCode);
  await page.getByTestId("backup-inspect-code").click();
  await expect(page.getByTestId("backup-comparison-legacy")).toBeVisible();
  await page.getByTestId("backup-restore-legacy").click();
  await expect(page.getByTestId("backup-confirm-legacy-card")).toBeVisible();
  await scan(page, testInfo, `${prefix}backup-comparison-confirm`);
}

test.describe("WCAG automatic audit", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test("onboarding", async ({ page }, testInfo) => {
    await page.goto("/");
    const onboarding = page.getByTestId("onboarding-overlay");
    await expect(onboarding).toBeVisible();
    await expect(onboarding).toHaveAttribute("role", "dialog");
    await waitForActiveModal(page);
    await scan(page, testInfo, "onboarding");

    for (let pageIndex = 0; pageIndex < 4; pageIndex += 1) {
      await page.getByTestId("onboarding-next").click();
    }
    const starter = page.getByTestId("starter-bloopi");
    await expect(starter).toHaveAttribute("role", "radio");
    await expect(starter).toHaveAttribute("aria-checked", "true");
    await scan(page, testInfo, "starter");
    await scanSelectedStarters(page, testInfo);
  });

  test("tutte le schermate principali dopo il primo avvio", async ({
    page,
  }, testInfo) => {
    await completeFirstRun(page);
    await scan(page, testInfo, "today");

    // The timer and the mouth zones appear on the session screen (PR #10 layout).
    await page.getByTestId("manual-start-stop").click();
    const timer = page.getByTestId("manual-timer");
    await expect(timer).toHaveAttribute("aria-valuemin", "0");
    await expect(timer).toHaveAttribute("aria-valuemax", "120");
    await expect(timer).toHaveAttribute("aria-valuetext", /^Timer di spazzolamento: 0:0\d di 2:00$/);
    const zones = page.getByTestId("mouth-zones-progress");
    await expect(zones).toHaveAttribute("aria-valuemin", "0");
    await expect(zones).toHaveAttribute("aria-valuenow", "0");
    await expect(zones).toHaveAttribute("aria-valuemax", "4");
    await scan(page, testInfo, "session");
    // Stopped before five seconds: nothing is saved and Today comes back.
    await page.getByTestId("manual-start-stop").click();
    await expect(page.getByTestId("today-screen")).toBeVisible();

    await openFromFamily(page, "family-nav-device");
    await expect(page.getByTestId("device-screen")).toBeVisible();
    await scan(page, testInfo, "device");

    await page.goto("/backup");
    await expect(page.getByTestId("backup-screen")).toBeVisible();
    await scan(page, testInfo, "backup");
    await scanBackupComparison(page, testInfo, "");
  });

  ROUTE_GROUPS.forEach((routes, group) => {
    test(`le altre schermate, gruppo ${group + 1}: da ${routes[0].name} a ${routes[routes.length - 1].name}`, async ({ page }, testInfo) => {
      await completeFirstRun(page);
      for (const route of routes) {
        await page.goto(route.path);
        await expect(page.getByText(route.title, { exact: true }).first()).toBeVisible();
        await scan(page, testInfo, route.name);
      }
    });
  });

  test("village activities in play", async ({ page }, testInfo) => {
    await completeFirstRun(page);
    await page.goto("/settings");
    await page.getByTestId("village-energy-limit").click();
    await page.getByTestId("village-night").click();

    await page.goto("/quiz");
    await page.getByTestId("quiz-start").click();
    const firstItem = page.getByTestId("quiz-item-0");
    await expect(page.getByTestId("quiz-answer-1").or(firstItem)).toBeVisible();
    if (await firstItem.isVisible()) {
      await firstItem.click();
      await scan(page, testInfo, "quiz-order");
      await page.getByTestId("quiz-item-2").click();
      await page.getByTestId("quiz-item-1").click();
    } else {
      await page.getByTestId("quiz-answer-1").click();
    }
    await expect(page.getByTestId("quiz-feedback")).toBeVisible();
    await scan(page, testInfo, "quiz-feedback");

    await page.goto("/tooth-names");
    await page.getByTestId("tooth-upper-left-2").click();
    await expect(page.getByTestId("tooth-name-local")).toBeVisible();
    await scan(page, testInfo, "tooth-names-explore");
    await page.getByTestId("tooth-dentition-permanent").click();
    await page.getByTestId("tooth-fdi").click();
    await page.getByTestId("tooth-upper-right-5").click();
    await expect(page.getByTestId("tooth-six-year")).toBeVisible();
    await scan(page, testInfo, "tooth-names-fdi");
    await page.getByTestId("tooth-mode-repeat").click();
    await page.getByTestId("tooth-repeat-start").click();
    await expect(page.getByTestId("tooth-repeat-word")).toBeVisible();
    await scan(page, testInfo, "tooth-names-repeat");
    await page.getByTestId("tooth-mode-memory").click();
    await page.getByTestId("tooth-memory-start").click();
    await page.getByTestId("memory-card-0").click();
    await scan(page, testInfo, "tooth-names-memory");

    await page.goto("/comics");
    await page.getByTestId("comic-idea-king").click();
    await page.getByTestId("comic-tool-right").click();
    await expect(page.getByTestId("comic-right-face-sad")).toBeVisible();
    await scan(page, testInfo, "comic-draw");
    await page.getByTestId("comic-mode-read").click();
    await expect(page.getByTestId("comic-panel-4")).toBeVisible();
    await scan(page, testInfo, "comic-read");

    await page.goto("/moon-trip");
    await page.getByTestId("moon-name").fill("Noi");
    await page.getByTestId("moon-start").click();
    await expect(page.getByTestId("moon-crew")).toBeVisible();
    await scan(page, testInfo, "moon-flight");

    await page.goto("/braces");
    await page.getByTestId("braces-enable").click();
    await page.getByTestId("braces-start-care").click();
    await expect(page.getByTestId("braces-step-timer")).toBeVisible();
    await scan(page, testInfo, "braces-care");
    await page.goto("/missions");
    await expect(page.getByTestId("braces-missions")).toBeVisible();
    await scan(page, testInfo, "braces-missions");
    page.once("dialog", (dialog) => void dialog.accept());
    await page.goto("/braces");
    await page.getByTestId("braces-remove").click();
    await expect(page.getByTestId("braces-new-smile")).toBeVisible();
    await page.screenshot({ path: "artifacts/playwright/braces-new-smile.png" });
    await scan(page, testInfo, "braces-new-smile");

    await page.goto("/garden");
    await page.getByTestId("garden-start").click();
    await page.getByTestId("garden-sometimes").click();
    await expect(page.getByTestId("garden-feedback")).toBeVisible();
    await scan(page, testInfo, "garden-feedback");
    await page.goto("/tooth-mouse");
    await page.getByTestId("tooth-upper-right-0").click();
    await page.getByTestId("mouse-record").click();
    await expect(page.getByTestId("mouse-thanks")).toBeVisible();
    await scan(page, testInfo, "tooth-mouse-recorded");
    await page.getByTestId("teeth-map-permanent").click();
    await page.getByTestId("tooth-upper-right-5").click();
    await page.getByTestId("teeth-record").click();
    await expect(page.getByTestId("teeth-welcome")).toBeVisible();
    await scan(page, testInfo, "teeth-grown");
    await page.goto("/grown-ups");
    await page.getByTestId("grown-up-input").fill("Mamma");
    await page.getByTestId("grown-up-add").click();
    await expect(page.getByTestId("grown-up-name")).toBeVisible();
    await scan(page, testInfo, "grown-ups-person");
    await page.goto("/library");
    await page.getByTestId("library-open-plaque").click();
    await expect(page.getByTestId("library-page")).toBeVisible();
    await scan(page, testInfo, "library-story");
    await page.goto("/habit");
    await page.getByTestId("habit-start").click();
    await page.getByTestId("habit-good").click();
    await expect(page.getByTestId("habit-reply")).toBeVisible();
    await page.getByTestId("habit-parents").click();
    await scan(page, testInfo, "habit-calendar");
    await page.goto("/dental-booklet");
    await page.getByTestId("expense-amount").fill("45,50");
    await page.getByTestId("expense-add").click();
    await expect(page.getByTestId("expense-remove")).toBeVisible();
    await scan(page, testInfo, "dental-expenses");
  });
});

// The six themes (PR #10) set their own light or dark palette, whatever the system scheme.
const APP_THEME_IDS = ["adventure", "arcade", "cosmos", "garden", "bubbles", "underwater"] as const;

test.describe("WCAG automatic audit in the languages with another script", () => {
  for (const { locale, dir } of [{ locale: "ar-EG", dir: "rtl" }, { locale: "uk-UA", dir: "ltr" }] as const) {
    test(`Oggi e schede principali in ${locale}`, async ({ browser, baseURL }, testInfo) => {
      const context = await browser.newContext({ locale, baseURL });
      const page = await context.newPage();
      await completeFirstRun(page);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await scan(page, testInfo, `${locale}-today`);
      for (const path of ["settings", "tooth-names", "quiz", "parent"]) {
        await page.goto(`/${path}`);
        await expect(page.getByTestId("tab-today")).toBeVisible();
        await scan(page, testInfo, `${locale}-${path}`);
      }
      await context.close();
    });
  }
});

test.describe("WCAG automatic audit of the six themes", () => {
  test.use({ colorScheme: "dark" });

  for (const themeId of APP_THEME_IDS) {
    test(`Oggi, sessione e schede principali con il tema ${themeId}`, async ({ page }, testInfo) => {
      await completeFirstRun(page);
      await page.goto("/settings");
      await page.getByTestId(`theme-${themeId}`).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", themeId);
      await scan(page, testInfo, `${themeId}-settings`);

      await page.getByTestId("tab-today").click();
      await expect(page.getByTestId("today-screen")).toBeVisible();
      await scan(page, testInfo, `${themeId}-today`);
      // For scripts/theme-comparison.cjs, next to the approved boards.
      await page.screenshot({ path: `artifacts/playwright/themes/home-${themeId}.png` });

      await page.getByTestId("manual-start-stop").click();
      await expect(page.getByTestId("manual-timer")).toBeVisible();
      await scan(page, testInfo, `${themeId}-session`);
      await page.screenshot({ path: `artifacts/playwright/themes/session-${themeId}.png` });
      await page.getByTestId("manual-start-stop").click();
      await expect(page.getByTestId("today-screen")).toBeVisible();

      for (const tab of ["tab-world", "tab-rewards", "tab-family"] as const) {
        await page.getByTestId(tab).click();
        await page.waitForTimeout(300);
        await scan(page, testInfo, `${themeId}-${tab}`);
      }
      await page.getByTestId("family-nav-device").click();
      await expect(page.getByTestId("device-screen")).toBeVisible();
      await scan(page, testInfo, `${themeId}-device`);
      // Screens with light cards on the theme's own background, where dark themes went wrong.
      for (const route of ["explore", "missions", "habitat", "history", "backup", "hardware-test"]) {
        await page.goto(`/${route}`);
        await page.waitForTimeout(500);
        await scan(page, testInfo, `${themeId}-${route}`);
      }
    });
  }
});

test.describe("WCAG automatic audit of reward states", () => {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`completed Flarello reward in ${colorScheme}`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ colorScheme });
      await page.clock.install();
      await completeFirstRun(page, "flarello");
      await page.getByTestId("manual-start-stop").click();
      await page.clock.fastForward(120_000);
      await expect(page.getByTestId("session-reward-modal")).toBeVisible();
      await waitForActiveModal(page);
      await scan(page, testInfo, `${colorScheme}-reward-flarello`);
    });
  }

  test("evening good-night screen", async ({ page }, testInfo) => {
    await page.clock.install({ time: new Date(2026, 9, 27, 20, 15) });
    await completeFirstRun(page);
    await page.getByTestId("manual-start-stop").click();
    await page.clock.fastForward(120_000);
    await expect(page.getByTestId("session-reward-modal")).toBeVisible();
    await page.getByTestId("session-reward-dismiss").click();
    await expect(page.getByTestId("goodnight-overlay")).toBeVisible();
    // react-native-web gives the modal its dialog role only when the fade-in ends.
    await expect(
      page.locator('[aria-modal="true"][role="dialog"]').filter({ has: page.getByTestId("goodnight-overlay") }),
    ).toBeVisible();
    await scan(page, testInfo, "goodnight");
  });
});

test.describe("WCAG automatic audit in demo mode", () => {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`simulated week on today, history and parent area in ${colorScheme}`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ colorScheme });
      await completeFirstRun(page);
      await openFromFamily(page, "family-nav-device");
      await expect(page.getByTestId("device-screen")).toBeVisible();
      const demoSwitch = page.getByTestId("device-demo-switch");
      await demoSwitch.click();
      await expect(demoSwitch).toHaveAttribute("aria-checked", "true");
      await page.getByRole("button", { name: "Genera una settimana di dati demo" }).click();
      await expect(page.getByText(/^14 sessioni simulate/)).toBeVisible();

      for (const route of [
        { name: "today", path: "/" },
        { name: "history", path: "/history" },
        { name: "parent", path: "/parent" },
      ]) {
        await page.goto(route.path);
        await expect(page.getByTestId("demo-mode-notice")).toBeVisible();
        if (route.name === "history") {
          await expect(page.getByText("Sessione demo").first()).toBeVisible();
        }
        await scan(page, testInfo, `${colorScheme}-demo-${route.name}`);
      }
    });
  }
});

test.describe("WCAG automatic audit of the parent gate", () => {
  for (const colorScheme of ["light", "dark"] as const) {
    test.describe(colorScheme, () => {
      test.use({ colorScheme });

      test(`challenge before the parent area in ${colorScheme}`, async ({ page }, testInfo) => {
        await completeFirstRun(page);
        await page.goto("/settings?group=app");
        await page.getByRole("switch", { name: "Blocco genitori" }).click();
        await page.goto("/parent");
        await expect(page.getByTestId("parent-gate-card")).toBeVisible();
        await page.getByTestId("parent-gate-input").fill("1");
        await page.getByTestId("parent-gate-confirm").click();
        await expect(page.getByTestId("parent-gate-wrong")).toBeVisible();
        await scan(page, testInfo, `${colorScheme}-parent-gate`);
      });
    });
  }
});
