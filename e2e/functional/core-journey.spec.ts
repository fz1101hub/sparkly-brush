import { expect, test, type Page } from "@playwright/test";

/** Always the same morning: in the evening the good-night screen follows the reward and covers the tabs. */
const MORNING = new Date(2026, 9, 27, 9, 0);

/** History and toothbrush left the tab bar: they open from the Family tab (PR #10 layout). */
async function openFromFamily(page: Page, target: "family-nav-history" | "family-nav-device") {
  await page.getByTestId("tab-family").click();
  await page.getByTestId(target).click();
}

async function completeFirstRun(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("onboarding-overlay")).toBeVisible();
  for (let pageIndex = 0; pageIndex < 4; pageIndex += 1) {
    await page.getByTestId("onboarding-next").click();
  }
  await expect(page.getByTestId("starter-chooser")).toBeVisible();
  await page.getByTestId("starter-bloopi").click();
  await page.getByTestId("starter-confirm").click();
  await expect(page.getByTestId("today-screen")).toBeVisible();
}

test.describe("percorso funzionale web", () => {
  test.beforeEach(async ({ context, page }) => {
    await context.clearCookies();
    await page.clock.install({ time: MORNING });
  });

  test("completa una sessione, mostra la ricompensa e conserva lo storico dopo reload", async ({
    page,
  }) => {
    await completeFirstRun(page);

    await page.getByTestId("manual-start-stop").click();
    await expect(page.getByTestId("manual-timer")).toHaveAttribute("aria-valuemax", "5");

    const reward = page.getByTestId("session-reward-modal");
    await expect(reward).toBeVisible({ timeout: 15_000 });
    await expect(reward).toHaveAttribute("role", "dialog");
    await page.getByTestId("session-reward-dismiss").click();

    await openFromFamily(page, "family-nav-history");
    await expect(page.getByTestId("history-screen")).toBeVisible();
    await expect(page.getByTestId("history-session-0")).toContainText("0:05");

    await page.reload();
    await expect(page.getByTestId("history-session-0")).toContainText("0:05");
  });

  test("svuota lo storico sul web solo dopo la conferma", async ({ page }) => {
    await completeFirstRun(page);
    await page.getByTestId("manual-start-stop").click();
    await expect(page.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("session-reward-dismiss").click();

    await openFromFamily(page, "family-nav-history");
    await expect(page.getByTestId("history-session-0")).toBeVisible();

    page.once("dialog", (dialog) => void dialog.dismiss());
    await page.getByTestId("history-clear").click();
    await expect(page.getByTestId("history-session-0")).toBeVisible();

    page.once("dialog", (dialog) => {
      expect(dialog.type()).toBe("confirm");
      void dialog.accept();
    });
    await page.getByTestId("history-clear").click();
    await expect(page.getByText("Il viaggio inizia qui")).toBeVisible();
    await expect(page.getByTestId("history-session-0")).toHaveCount(0);

    await page.reload();
    await expect(page.getByText("Il viaggio inizia qui")).toBeVisible();
  });

  test("dopo Svuota storico conserva gli acquisti e il portafoglio riparte senza debito", async ({
    page,
  }) => {
    const completeSession = async () => {
      await page.goto("/");
      await page.getByTestId("manual-start-stop").click();
      await expect(page.getByTestId("session-reward-modal")).toBeVisible({ timeout: 15_000 });
      await page.getByTestId("session-reward-dismiss").click();
    };
    // The wallet reads 0 until the reloaded page has hydrated history and progress.
    const readWallet = async () => Number.parseInt(
      (await page.getByTestId("habitat-wallet-value").innerText()).replace(/\D/g, ""),
      10,
    );
    test.setTimeout(120_000);

    await completeFirstRun(page);
    await completeSession();
    await completeSession();
    await page.goto("/habitat");
    await expect.poll(readWallet, { timeout: 15_000 }).toBeGreaterThanOrEqual(28);
    const beforePurchase = await readWallet();
    await page.getByTestId("habitat-item-fresh-garden").click();
    await expect.poll(readWallet).toBe(beforePurchase - 28);

    await page.goto("/history");
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByTestId("history-clear").click();
    await expect(page.getByText("Il viaggio inizia qui")).toBeVisible();

    await completeSession();
    await page.goto("/habitat");
    await expect.poll(readWallet, { timeout: 15_000 }).toBeGreaterThanOrEqual(12);
    await expect(page.getByTestId("habitat-item-fresh-garden")).toHaveAccessibleName(/^Equipaggiat/);
  });

  test("rende raggiungibile la chiusura della ricompensa su schermo compatto", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await completeFirstRun(page);
    await page.getByTestId("manual-start-stop").click();

    const reward = page.getByTestId("session-reward-modal");
    await expect(reward).toBeVisible({ timeout: 15_000 });
    const dismiss = page.getByTestId("session-reward-dismiss");
    await dismiss.scrollIntoViewIfNeeded();
    await expect(dismiss).toBeInViewport();
    await dismiss.click();
    await expect(reward).not.toBeVisible();
  });

  test("conserva la checklist hardware e valida il fallback backup web", async ({
    page,
  }) => {
    await completeFirstRun(page);

    await openFromFamily(page, "family-nav-device");
    await page.getByTestId("device-hardware-test").click();
    await expect(page.getByTestId("hardware-test-screen")).toBeVisible();
    await page.getByTestId("hardware-status-scan-connect-passed").click();
    await expect(page.getByTestId("hardware-checklist-saved-1")).toBeVisible();

    await page.reload();
    await expect(
      page.getByTestId("hardware-status-scan-connect-passed-selected"),
    ).toBeVisible();

    await openFromFamily(page, "family-nav-device");
    await page.getByTestId("device-backup").click();
    await expect(page.getByTestId("backup-screen")).toBeVisible();
    await expect(page.getByTestId("backup-export")).toBeDisabled();
    await page.getByTestId("backup-import-code").fill("backup-non-valido");
    await page.getByTestId("backup-inspect-code").click();
    await expect(page.getByTestId("backup-error")).toBeVisible();
  });

  test("annulla un restore legacy senza perdere dati e importa solo dopo conferma", async ({
    page,
  }) => {
    await completeFirstRun(page);
    await page.getByTestId("manual-start-stop").click();
    await expect(page.getByTestId("session-reward-modal")).toBeVisible({
      timeout: 15_000,
    });
    await page.getByTestId("session-reward-dismiss").click();

    const legacyCode = `BRUSHLINGS-BACKUP-1:${JSON.stringify({
      format: "brushlings-backup",
      version: 1,
      createdAt: MORNING.getTime(),
      profile: { selectedId: "spriggo", hasChosenStarter: true },
      customization: { ownedIds: ["bubble-room"] },
      preferences: {
        onboardingCompleted: true,
        soundsEnabled: true,
        musicEnabled: false,
        hapticsEnabled: true,
        language: "system",
      },
      history: [
        {
          id: "legacy-imported-session",
          startedAt: MORNING.getTime() - 60_000,
          durationSeconds: 120,
          targetSeconds: 120,
          completed: true,
          source: "manual",
        },
      ],
    })}`;

    await openFromFamily(page, "family-nav-device");
    await page.getByTestId("device-backup").click();
    const olderCode = `BRUSHLINGS-BACKUP-1:${JSON.stringify({
      ...JSON.parse(legacyCode.slice("BRUSHLINGS-BACKUP-1:".length)),
      history: [],
    })}`;
    await page.getByTestId("backup-import-code").fill(olderCode);
    await page.getByTestId("backup-inspect-code").click();
    await expect(
      page.getByTestId("backup-comparison-legacy-older"),
    ).toBeVisible();
    await page.getByTestId("backup-import-code").fill(legacyCode);
    await page.getByTestId("backup-inspect-code").click();
    await expect(page.getByTestId("backup-legacy-preview")).toBeVisible();
    const comparison = page.getByTestId("backup-comparison-legacy");
    await expect(comparison).toContainText("Su questo telefono");
    await expect(comparison).toContainText("Nel backup");
    await expect(comparison).toContainText("Sessioni totali");
    await expect(comparison).toContainText("Sessioni consultabili: 1");
    await expect(comparison).toContainText("Il ripristino non unisce i dati");
    await page.getByTestId("backup-restore-legacy").click();
    await expect(page.getByTestId("backup-confirm-legacy-card")).toBeVisible();
    await page.getByTestId("backup-cancel-legacy").click();
    await expect(page.getByTestId("backup-confirm-legacy-card")).toHaveCount(0);
    await openFromFamily(page, "family-nav-history");
    await expect(page.getByTestId("history-session-0")).toContainText("0:05");
    await page.reload();
    await expect(page.getByTestId("history-session-0")).toContainText("0:05");

    await openFromFamily(page, "family-nav-device");
    await page.getByTestId("device-backup").click();
    await page.getByTestId("backup-import-code").fill(legacyCode);
    await page.getByTestId("backup-inspect-code").click();
    await expect(
      page.getByTestId("backup-comparison-legacy-older"),
    ).toHaveCount(0);
    await page.getByTestId("backup-restore-legacy").click();
    await page.getByTestId("backup-import-code").fill(`${legacyCode}invalid`);
    await expect(page.getByTestId("backup-confirm-legacy-card")).toHaveCount(0);
    await page.getByTestId("backup-import-code").fill(legacyCode);
    await page.getByTestId("backup-inspect-code").click();
    await page.getByTestId("backup-restore-legacy").click();
    await page.getByTestId("backup-confirm-legacy").click();
    await expect(page.getByTestId("backup-status")).toBeVisible();
    await openFromFamily(page, "family-nav-history");
    await expect(page.getByTestId("history-session-0")).toContainText("2:00");
    await page.reload();
    await expect(page.getByTestId("history-session-0")).toContainText("2:00");
  });

  test("cambia lingua immediatamente e conserva la scelta dopo reload", async ({
    page,
  }) => {
    // Five languages, each through Settings and the handle screen: longer than the default.
    test.setTimeout(90_000);
    await completeFirstRun(page);
    await page.goto("/settings?group=app");

    const languages = [
      {
        code: "en",
        option: "English",
        title: "Settings",
        deviceTitle: "Toothbrush",
      },
      {
        code: "de",
        option: "Deutsch",
        title: "Einstellungen",
        deviceTitle: "Zahnbürste",
      },
      {
        code: "fr",
        option: "Français",
        title: "Paramètres",
        deviceTitle: "Brosse à dents",
      },
      {
        code: "es",
        option: "Español",
        title: "Ajustes",
        deviceTitle: "Cepillo",
      },
      {
        code: "it",
        option: "Italiano",
        title: "Impostazioni",
        deviceTitle: "Spazzolino",
      },
    ] as const;

    for (const language of languages) {
      await page.getByRole("radio", { name: language.option }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", language.code);
      await expect(
        page.getByText(language.title, { exact: true }).first(),
      ).toBeVisible();
      await openFromFamily(page, "family-nav-device");
      await expect(
        page.getByText(language.deviceTitle, { exact: true }).first(),
      ).toBeVisible();
      await page.goto("/settings?group=app");
    }

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "it");
    await expect(page.getByRole("radio", { name: "Italiano" })).toBeChecked();
    await expect(
      page.getByText("Impostazioni", { exact: true }).first(),
    ).toBeVisible();

    await page.getByRole("radio", { name: "Sistema" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "it");
    await page.reload();
    await expect(page.getByRole("radio", { name: "Sistema" })).toBeChecked();
  });

  test("un collegamento sconosciuto mostra la pagina non trovata tradotta e riporta a Oggi", async ({ page }) => {
    await completeFirstRun(page);

    await page.goto("/collegamento-inesistente");
    const notFound = page.getByTestId("not-found-screen");
    await expect(notFound).toBeVisible();
    await expect(notFound).toContainText("Pagina non trovata");
    await expect(page.getByText("Unmatched Route")).toHaveCount(0);

    await page.getByTestId("not-found-home").click();
    await expect(page.getByTestId("today-screen")).toBeVisible();
    // The sitemap route is disabled in app.config.ts; the development server still serves
    // /_sitemap, so its absence is checked on the web export (no _sitemap.html) instead.
  });

  test("il blocco genitori chiede una moltiplicazione prima delle aree riservate", async ({ page }) => {
    await completeFirstRun(page);

    await page.goto("/settings?group=app");
    await page.getByRole("switch", { name: "Blocco genitori" }).click();
    await page.goto("/parent");
    await expect(page.getByTestId("parent-gate-card")).toBeVisible();

    const answer = async () => {
      const question = (await page.getByTestId("parent-gate-question").textContent()) ?? "";
      const [first, second] = question.match(/\d+/g)!.map(Number);
      return first * second;
    };
    await page.getByTestId("parent-gate-input").fill(String((await answer()) + 1));
    await page.getByTestId("parent-gate-confirm").click();
    await expect(page.getByTestId("parent-gate-wrong")).toBeVisible();
    await expect(page.getByText("Area genitori", { exact: true })).toHaveCount(0);

    await page.getByTestId("parent-gate-input").fill(String(await answer()));
    await page.getByTestId("parent-gate-confirm").click();
    await expect(page.getByText("Area genitori", { exact: true }).first()).toBeVisible();

    // A solved challenge keeps the other parent areas open for a while (in-app navigation:
    // a full page reload starts a new session and asks again).
    await page.getByRole("button", { name: "Apri le impostazioni" }).click();
    await page.getByTestId("settings-group-app").click();
    await expect(page.getByRole("switch", { name: "Blocco genitori" })).toBeVisible();
    await expect(page.getByTestId("parent-gate-card")).toHaveCount(0);
  });
});
