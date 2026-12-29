/** Audit del 25 dicembre 2026: backup di famiglia, archivio e passaggio del manico su SQLite reale. */
import { describe, expect, it, vi } from "vitest";

import type { BrushSession } from "@/lib/brush-types";

import { faults, freshInstall, isSimulatedProcessDeath, loadStorage, paths, simulateRestart, type AppModules } from "./harness";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const morning = new Date(2026, 9, 20, 8, 0).getTime();
const DEVICE = "24:E5:AA:00:00:03";

function manual(id: string, startedAt: number, extra: Partial<BrushSession> = {}): BrushSession {
  return { id, startedAt, timeConfidence: "exact", rewardPolicy: "completed-only", durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual", ...extra };
}
const record = (sessionId: number, startedAt: number) => ({
  sessionId, startedAt, timeConfidence: "reconstructed" as const, durationSeconds: 120, targetSeconds: 120, mode: "clean" as const, intensity: "media" as const,
});

async function familyOnPhone(app: AppModules, names: [string, string][]) {
  const { saveFamilyProfiles } = await import("@/lib/family-profiles");
  await saveFamilyProfiles({ version: 1, activeId: "primary", profiles: names.map(([id, name], index) => ({ id, name, createdAt: index + 1 })) });
  for (const [id] of names) {
    await app.storage.getBrushStorage(id).initializeHistoryStorage();
    await app.storage.getBrushStorage(id).saveSessionWithLifetime(manual(`${id}-1`, morning));
  }
}

describe("ripristino di famiglia", () => {
  it("un bambino danneggiato nel file non cambia nulla sul telefono", async () => {
    const app = await loadStorage();
    await familyOnPhone(app, [["primary", "Emma"], ["child-luca", "Luca"]]);
    const family = await import("@/lib/family-backup.native");
    const { parseFamilyBackup } = await import("@/lib/family-backup-format");
    const file = await family.buildFamilyBackup("Bimbo");
    file.children[1].database = file.children[1].database.slice(0, 4000);
    const text = JSON.stringify(file);

    const phone = await freshInstall();
    const { saveFamilyProfiles, loadFamilyProfiles } = await import("@/lib/family-profiles");
    await saveFamilyProfiles({ version: 1, activeId: "primary", profiles: [{ id: "primary", name: "Sara", createdAt: 1 }] });
    await phone.storage.getBrushStorage("primary").initializeHistoryStorage();
    await phone.storage.getBrushStorage("primary").saveSessionWithLifetime(manual("sara-1", morning));
    const restored = await import("@/lib/family-backup.native");
    await expect(restored.restoreFamilyBackup(parseFamilyBackup(text), "Bimbo")).rejects.not.toBeInstanceOf(restored.FamilyRestoreInterrupted);
    expect((await loadFamilyProfiles("x")).profiles.map((profile) => profile.name)).toEqual(["Sara"]);
    expect((await phone.storage.getBrushStorage("primary").loadHistoryBundle()).recentHistory.map((session) => session.id)).toEqual(["sara-1"]);
    expect(paths.listApp().filter((name) => name.includes("sparkly-import"))).toEqual([]);
  });

  it("dichiara il ripristino in corso, così nessun altro scrive nel frattempo", async () => {
    const app = await loadStorage();
    await familyOnPhone(app, [["primary", "Emma"]]);
    const family = await import("@/lib/family-backup.native");
    const { isRestoreOperationActive } = await import("@/lib/history-operation");
    const profiles = await import("@/lib/family-profiles");
    const seen: boolean[] = [];
    vi.spyOn(profiles, "saveFamilyProfiles").mockImplementation(async () => { seen.push(isRestoreOperationActive()); });
    await family.restoreFamilyBackup(await family.buildFamilyBackup("Bimbo"), "Bimbo");
    vi.restoreAllMocks();
    expect(seen).toEqual([true]);
    expect(isRestoreOperationActive()).toBe(false);
  });

  it("accorcia un nome troppo lungo invece di bloccare l'app al prossimo avvio", async () => {
    const app = await loadStorage();
    await familyOnPhone(app, [["primary", "Emma"]]);
    const family = await import("@/lib/family-backup.native");
    const { parseFamilyBackup } = await import("@/lib/family-backup-format");
    const file = await family.buildFamilyBackup("Bimbo");
    file.profiles[0].name = "Emma Maria Antonietta Francesca";
    await family.restoreFamilyBackup(parseFamilyBackup(JSON.stringify(file)), "Bimbo");
    await simulateRestart();
    const { loadFamilyProfiles, saveFamilyProfiles } = await import("@/lib/family-profiles");
    const loaded = await loadFamilyProfiles("Bimbo");
    expect(loaded.profiles[0].name).toBe("Emma Maria Antonietta Fr");
    await expect(saveFamilyProfiles({ ...loaded, profiles: [{ ...loaded.profiles[0], name: "x".repeat(25) }] })).rejects.toThrow();
  });

  it("dice chi non trova posto", async () => {
    const { mergeFamilyProfiles } = await import("@/lib/family-backup-format");
    const profile = (id: string) => ({ id, name: id, createdAt: 1 });
    const current = { version: 1 as const, activeId: "primary", profiles: ["primary", "a", "b", "c", "d", "e", "f"].map(profile) };
    const children = ["x", "y"].map((id) => ({ profileId: id, name: id, sessionCount: 0, database: "AAAA" }));
    const merged = mergeFamilyProfiles(current, { format: "brushlings-family", version: 1, createdAt: 0, profiles: ["x", "y"].map(profile), children });
    expect(merged.restored).toEqual(["x"]);
    expect(merged.skipped).toEqual(["y"]);
  });

  it("il file salva le impostazioni giuste anche dopo un ripristino interrotto", async () => {
    const app = await loadStorage();
    await familyOnPhone(app, [["primary", "Emma"], ["child-luca", "Luca"]]);
    const { getExtrasStorage, DEFAULT_EXTRAS } = await import("@/lib/extras");
    const { getRestoreStorage } = await import("@/lib/restore-journal");
    const { getBrushlingStorage } = await import("@/lib/brushling-storage");
    const { getPreferencesStorage } = await import("@/lib/preferences");
    const { DEFAULT_VILLAGE } = await import("@/lib/village");
    const { DEFAULT_BRACES } = await import("@/lib/braces");
    const { DEFAULT_REMINDERS } = await import("@/lib/reminders");
    const snapshot = {
      profile: await getBrushlingStorage("child-luca").loadBrushlingProfile(),
      customization: await getBrushlingStorage("child-luca").loadCustomizationState(),
      preferences: await getPreferencesStorage("child-luca").loadAppPreferences(),
      parentRewards: [], village: DEFAULT_VILLAGE, braces: DEFAULT_BRACES, themeId: "adventure" as const, reminders: DEFAULT_REMINDERS,
      extras: { ...DEFAULT_EXTRAS, babysitterNote: "allergia al fluoro" },
    };
    // Killed before the database was replaced: the previous settings are still only in the journal.
    await getRestoreStorage("child-luca").beginApplicationRestore(snapshot, { ...snapshot, extras: DEFAULT_EXTRAS });
    await getExtrasStorage("child-luca").save(DEFAULT_EXTRAS);
    await simulateRestart();
    const family = await import("@/lib/family-backup.native");
    await family.buildFamilyBackup("Bimbo");
    const extras = await import("@/lib/extras");
    expect((await extras.getExtrasStorage("child-luca").load()).babysitterNote).toBe("allergia al fluoro");
  });
});

describe("backup automatico", () => {
  it("la cartella scelta mentre il backup è in corso resta scelta", async () => {
    const app = await loadStorage();
    await familyOnPhone(app, [["primary", "Emma"]]);
    const family = await import("@/lib/family-backup.native");
    await family.updateAutoBackup({ enabled: true });
    const run = family.runAutoBackupIfDue(Date.now(), "Bimbo");
    await family.updateAutoBackup({ directoryUri: "content://drive/tree/backup" });
    await run;
    const saved = await family.loadAutoBackup();
    expect(saved.directoryUri).toBe("content://drive/tree/backup");
    expect(saved.enabled).toBe(true);
  });

  it("una copia non riuscita si vede e si riprova il giorno dopo", async () => {
    const app = await loadStorage();
    await familyOnPhone(app, [["primary", "Emma"]]);
    const family = await import("@/lib/family-backup.native");
    await family.updateAutoBackup({ enabled: true, directoryUri: "content://revoked/tree/backup" });
    const now = Date.now();
    expect(await family.runAutoBackupIfDue(now, "Bimbo")).toBe(true);
    expect((await family.loadAutoBackup()).copyFailed).toBe(true);
    expect(await family.runAutoBackupIfDue(now + HOUR, "Bimbo")).toBe(false);
    expect(await family.runAutoBackupIfDue(now + DAY, "Bimbo")).toBe(true);
    // The clock was ahead at the last backup: it does not wait for that date.
    expect(await family.runAutoBackupIfDue(now - 30 * DAY, "Bimbo")).toBe(true);
  });

  it("i file tenuti nell'app si elencano e si riaprono; «cancella tutto» li toglie", async () => {
    const app = await loadStorage();
    await familyOnPhone(app, [["primary", "Emma"], ["child-luca", "Luca"]]);
    const family = await import("@/lib/family-backup.native");
    await family.updateAutoBackup({ enabled: true });
    await family.runAutoBackupIfDue(morning, "Bimbo");
    const [file] = await family.listAutoBackups();
    expect(file.day).toBe("2026-10-20");
    const opened = await family.openAutoBackup(file.uri);
    expect(opened.kind === "open" && opened.backup.children.map((child) => child.name)).toEqual(["Emma", "Luca"]);
    await family.deleteFamilyFiles();
    expect(await family.listAutoBackups()).toEqual([]);
    expect(paths.listApp().filter((name) => name.includes("famiglia-"))).toEqual([]);
  });

  it("un'interruzione non lascia il database di un bambino nella cache", async () => {
    const app = await loadStorage();
    await familyOnPhone(app, [["primary", "Emma"]]);
    const family = await import("@/lib/family-backup.native");
    faults.killAt("fs.read", { match: "sparkly-family-" });
    const outcome = await family.buildFamilyBackup("Bimbo").then(() => "ok", (error) => (isSimulatedProcessDeath(error) ? "killed" : String(error)));
    expect(outcome).toBe("killed");
    expect(paths.listApp().some((name) => name.includes("sparkly-family-"))).toBe(true);
    const next = await simulateRestart();
    await next.storage.initializeHistoryStorage();
    expect(paths.listApp().filter((name) => name.includes("sparkly-family-"))).toEqual([]);
  });
});

describe("archivio", () => {
  it("un codice con valori non validi è rifiutato e lo storico resta", async () => {
    const app = await loadStorage();
    await app.storage.initializeHistoryStorage();
    await app.storage.saveSessionWithLifetime(manual("mine", morning));
    const { parseBackup, serializeBackup, createBackup } = await import("@/lib/backup");
    const { DEFAULT_CUSTOMIZATION_STATE } = await import("@/lib/customization");
    const code = serializeBackup(createBackup([manual("x", morning + 0.5)], { selectedId: "bloopi", hasChosenStarter: true }, DEFAULT_CUSTOMIZATION_STATE));
    expect(() => parseBackup(code)).toThrow();
    await expect(app.storage.replaceHistoryWithLifetime([manual("x", morning + 0.5)], undefined, "r")).rejects.toThrow();
    const next = await simulateRestart();
    await next.storage.initializeHistoryStorage();
    expect((await next.storage.loadHistoryBundle()).recentHistory.map((session) => session.id)).toEqual(["mine"]);
  });

  it("ripristinare un file di prima del passaggio non importa le spazzolate del fratello", async () => {
    const app = await loadStorage();
    const emma = app.storage.getBrushStorage("primary");
    const luca = app.storage.getBrushStorage("child-luca");
    await emma.initializeHistoryStorage();
    await luca.initializeHistoryStorage();
    const { createBackupManifest } = await import("@/lib/backup");
    const { DEFAULT_CUSTOMIZATION_STATE } = await import("@/lib/customization");
    const { deviceKey } = await import("@/lib/lifetime-progress");
    await luca.saveSessionWithLifetime(manual("luca-1", morning));
    const progress = (await luca.loadHistoryBundle()).lifetimeProgress;
    const file = await luca.createCompleteBackupDatabase(JSON.stringify(createBackupManifest({ selectedId: "bloopi", hasChosenStarter: true }, DEFAULT_CUSTOMIZATION_STATE, progress)), "sparkly-brush-b.brushlings");
    const handle = Array.from({ length: 10 }, (_, index) => record(index + 1, morning + (index + 1) * 12 * HOUR));
    await emma.saveDeviceSessionsWithLifetime(DEVICE, handle);
    await luca.adoptDeviceCursorWithLifetime(DEVICE, (await emma.loadHistoryBundle()).lifetimeProgress.deviceCursors[deviceKey(DEVICE)]);
    const inspection = await luca.inspectCompleteBackupDatabase(file.uri);
    await luca.restoreCompleteBackupDatabase(inspection.uri, "r1");
    expect((await luca.saveDeviceSessionsWithLifetime(DEVICE, handle)).importedCount).toBe(0);
  });

  it("una sessione salvata con la data avanti non blocca serie e missioni", async () => {
    const app = await loadStorage();
    await app.storage.initializeHistoryStorage();
    const { computeLifetimeBrushlingStats, computeLifetimeMissionCenter } = await import("@/lib/lifetime-progress");
    const at = (day: number, hour: number) => new Date(2026, 9, 20 + day, hour).getTime();
    vi.useFakeTimers({ toFake: ["Date"], now: at(0, 9) });
    try {
      await app.storage.saveSessionWithLifetime(manual("d0", at(0, 8)));
      const wrong = new Date(2027, 9, 20, 8).getTime();
      vi.setSystemTime(wrong + HOUR);
      await app.storage.saveSessionWithLifetime(manual("future", wrong));
      for (let day = 1; day <= 4; day += 1) {
        for (const hour of [8, 20]) {
          vi.setSystemTime(at(day, hour) + HOUR);
          await app.storage.saveSessionWithLifetime(manual(`${day}-${hour}`, at(day, hour)));
        }
      }
      const { lifetimeProgress } = await app.storage.loadHistoryBundle();
      const stats = computeLifetimeBrushlingStats(lifetimeProgress, at(4, 21));
      expect(stats.currentStreakDays).toBe(5);
      expect(stats.todayCompletedSessions).toBe(2);
      expect(computeLifetimeMissionCenter(lifetimeProgress, at(4, 21)).today.completedCount).toBeGreaterThan(0);
      // The reward of the wrongly dated brushing stays.
      expect(lifetimeProgress.completedSessions).toBe(10);
      const { createBackupManifest } = await import("@/lib/backup");
      const { DEFAULT_CUSTOMIZATION_STATE } = await import("@/lib/customization");
      const file = await app.storage.createCompleteBackupDatabase(JSON.stringify(createBackupManifest({ selectedId: "bloopi", hasChosenStarter: true }, DEFAULT_CUSTOMIZATION_STATE, lifetimeProgress)), "sparkly-brush-c.brushlings");
      await expect(app.storage.inspectCompleteBackupDatabase(file.uri)).resolves.toMatchObject({ sessionCount: 10 });
    } finally {
      vi.useRealTimers();
    }
  });

  it("legge tutta la cronologia di un periodo, oltre le 120 sessioni recenti", async () => {
    const app = await loadStorage();
    await app.storage.initializeHistoryStorage();
    await app.storage.replaceHistoryWithLifetime(Array.from({ length: 180 }, (_, index) => manual(`s${index}`, morning + index * 12 * HOUR)));
    expect((await app.storage.loadHistoryBundle()).recentHistory).toHaveLength(120);
    const sessions = await app.storage.loadSessionsSince(morning);
    expect(sessions).toHaveLength(180);
    expect(sessions[0].id).toBe("s0");
  });
});
