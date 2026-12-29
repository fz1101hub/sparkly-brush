/**
 * The whole family in one file (voce 69) and the automatic weekly backup (voce 44) on the real
 * SQLite emulation: every child comes back on a new phone with sessions, settings and profile.
 */
import { describe, expect, it } from "vitest";

import type { BrushSession } from "@/lib/brush-types";

import { freshInstall, loadStorage } from "./harness";

function manual(id: string, startedAt: number): BrushSession {
  return {
    id,
    startedAt,
    timeConfidence: "exact",
    rewardPolicy: "completed-only",
    durationSeconds: 120,
    targetSeconds: 120,
    completed: true,
    source: "manual",
  };
}

const morning = new Date(2026, 9, 20, 8, 0).getTime();

describe("backup di famiglia su SQLite reale", () => {
  it("salva e ripristina tutti i bambini in un solo file", async () => {
    const app = await loadStorage();
    const { saveFamilyProfiles } = await import("@/lib/family-profiles");
    const { getExtrasStorage, DEFAULT_EXTRAS } = await import("@/lib/extras");
    await saveFamilyProfiles({
      version: 1,
      activeId: "primary",
      profiles: [{ id: "primary", name: "Emma", createdAt: 1 }, { id: "child-luca", name: "Luca", createdAt: 2 }],
    });
    await app.storage.getBrushStorage("primary").initializeHistoryStorage();
    await app.storage.getBrushStorage("child-luca").initializeHistoryStorage();
    await app.storage.getBrushStorage("primary").saveSessionWithLifetime(manual("emma-1", morning));
    await app.storage.getBrushStorage("primary").saveSessionWithLifetime(manual("emma-2", morning + 12 * 3_600_000));
    await app.storage.getBrushStorage("child-luca").saveSessionWithLifetime(manual("luca-1", morning));
    await getExtrasStorage("child-luca").save({ ...DEFAULT_EXTRAS, sessionSeconds: 60 });
    const { changeGrownUps, withBrushing, withGrownUp } = await import("@/lib/grown-ups");
    await changeGrownUps((current) => {
      const next = withGrownUp(current, "Mamma", morning)!;
      return withBrushing(next, next.people[0].id, morning, 120);
    });

    const family = await import("@/lib/family-backup.native");
    const { parseFamilyBackup } = await import("@/lib/family-backup-format");
    const text = JSON.stringify(await family.buildFamilyBackup("Bimbo"));
    const backup = parseFamilyBackup(text);
    expect(backup.children.map((child) => `${child.name}:${child.sessionCount}`)).toEqual(["Emma:2", "Luca:1"]);

    const phone = await freshInstall();
    const restoredFamily = await import("@/lib/family-backup.native");
    const restored = await restoredFamily.restoreFamilyBackup(parseFamilyBackup(text), "Bimbo");
    expect(restored).toEqual(["primary", "child-luca"]);
    const { loadFamilyProfiles } = await import("@/lib/family-profiles");
    expect((await loadFamilyProfiles("Bimbo")).profiles.map((profile) => profile.name)).toEqual(["Emma", "Luca"]);
    expect((await phone.storage.getBrushStorage("primary").loadHistoryBundle()).recentHistory.map((session) => session.id).sort()).toEqual(["emma-1", "emma-2"]);
    expect((await phone.storage.getBrushStorage("child-luca").loadHistoryBundle()).lifetimeProgress.completedSessions).toBe(1);
    const extras = await import("@/lib/extras");
    expect((await extras.getExtrasStorage("child-luca").load()).sessionSeconds).toBe(60);

    // The grown-ups come back too, and restoring twice leaves no doubles.
    const grownUps = await import("@/lib/grown-ups");
    const mum = async () => {
      const data = await grownUps.loadGrownUps();
      return data.people.map((person) => `${person.name}:${grownUps.historyOf(data, person.id).length}`);
    };
    expect(await mum()).toEqual(["Mamma:1"]);
    await restoredFamily.restoreFamilyBackup(parseFamilyBackup(text), "Bimbo");
    expect(await mum()).toEqual(["Mamma:1"]);
  });

  it("il backup automatico si fa una volta a settimana e tiene gli ultimi quattro", async () => {
    await loadStorage();
    const family = await import("@/lib/family-backup.native");
    const { Directory, Paths } = await import("expo-file-system");
    const day = 86_400_000;
    const start = new Date(2026, 9, 1, 9).getTime();
    expect(await family.runAutoBackupIfDue(start, "Bimbo")).toBe(false);
    await family.updateAutoBackup({ enabled: true });
    for (let week = 0; week < 6; week += 1) {
      expect(await family.runAutoBackupIfDue(start + week * 7 * day, "Bimbo")).toBe(true);
      expect(await family.runAutoBackupIfDue(start + week * 7 * day + day, "Bimbo")).toBe(false);
    }
    const files = new Directory(Paths.document, "backup").list().map((entry) => entry.name).sort();
    expect(files).toHaveLength(4);
    expect(files[0]).toBe("famiglia-2026-10-15.brushlings-family");
  });

  it("storie di casa, spese, calendario e compleanno tornano con il file; provarlo non cambia niente", async () => {
    const app = await loadStorage();
    await app.storage.getBrushStorage("primary").initializeHistoryStorage();
    await app.storage.getBrushStorage("primary").saveSessionWithLifetime(manual("emma-1", morning));
    const { getExtrasStorage, DEFAULT_EXTRAS } = await import("@/lib/extras");
    const { newHabit, markHabitDay } = await import("@/lib/habit");
    const { familyStoriesRecord } = await import("@/lib/family-stories");
    const { comicFromIdea } = await import("@/lib/comics");
    const { boardTrip, moonTripRecord, NO_MOON_TRIPS, withFamilySeconds } = await import("@/lib/moon-trip");
    const mine = {
      ...DEFAULT_EXTRAS, checkupMonths: 6 as const, doctorPhone: "116117", birthday: "12-27",
      dentalExpenses: [{ id: "e1", day: "2026-05-01", cents: 4550, currency: "EUR", note: "visita" }],
      habit: markHabitDay(newHabit("pacifier", "sleep", "2026-12-01"), "2026-12-02", true),
      comics: [comicFromIdea("hiccup", { hero: { who: "bloopi", stage: 1 }, collector: "mouse" }, "c1", "2026-12-28")],
    };
    const trip = withFamilySeconds(boardTrip(NO_MOON_TRIPS, { name: "I cugini", creature: "bloopi", stage: 1 }, { goal: 120, id: "t1" }, "crew", "2026-12-28"), "t1", 600, "2026-12-28");
    await moonTripRecord.change(() => trip);
    await getExtrasStorage("primary").save(mine);
    await familyStoriesRecord.change((current) => ({ ...current, stories: [{ id: "s1", title: "Il drago", hero: "bloopi", locale: "it", pages: ["C’era una volta."] }] }));
    const { parseFamilyBackup } = await import("@/lib/family-backup-format");
    const text = JSON.stringify(await (await import("@/lib/family-backup.native")).buildFamilyBackup("Emma"));

    const phone = await freshInstall();
    const family = await import("@/lib/family-backup.native");
    const stories = (await import("@/lib/family-stories")).familyStoriesRecord;
    const extras = await import("@/lib/extras");
    const moon = (await import("@/lib/moon-trip")).moonTripRecord;
    // «Prova un file»: read and counted, and this phone stays empty.
    expect(await family.checkFamilyBackup(parseFamilyBackup(text))).toEqual({ children: 1, sessions: 1 });
    expect((await stories.load()).stories).toEqual([]);
    expect((await moon.load()).trip).toBeNull();
    expect((await extras.getExtrasStorage("primary").load()).dentalExpenses).toEqual([]);
    await phone.storage.getBrushStorage("primary").initializeHistoryStorage();
    expect((await phone.storage.getBrushStorage("primary").loadHistoryBundle()).lifetimeProgress.completedSessions).toBe(0);
    const broken = parseFamilyBackup(text);
    await expect(family.checkFamilyBackup({ ...broken, children: [{ ...broken.children[0], database: Buffer.from("non è un database").toString("base64") }] })).rejects.toThrow();

    await family.restoreFamilyBackup(parseFamilyBackup(text), "Emma");
    const back = await extras.getExtrasStorage("primary").load();
    expect(back.comics).toEqual(mine.comics);
    expect(await moon.load()).toEqual(trip);
    expect(back).toMatchObject({ checkupMonths: 6, doctorPhone: "116117", birthday: "12-27", dentalExpenses: mine.dentalExpenses, habit: mine.habit });
    expect((await stories.load()).stories.map((story) => story.title)).toEqual(["Il drago"]);
    await family.mergeFamilyBackup(parseFamilyBackup(text), { primary: { kind: "merge", into: "primary" } }, "Emma");
    expect((await stories.load()).stories).toHaveLength(1);
    expect((await extras.getExtrasStorage("primary").load()).dentalExpenses).toHaveLength(1);
  });

  it("condividere un file non basta a dirlo al sicuro: lo dice il genitore", async () => {
    const app = await loadStorage();
    await app.storage.getBrushStorage("primary").initializeHistoryStorage();
    const { backupHealthRecord, noteShared } = await import("@/lib/backup-health");
    const before = Date.now();
    // Closing the share sheet without choosing anything looks the same from here.
    const { createdAt } = await (await import("@/lib/family-backup.native")).exportFamilyBackup("File di famiglia", "Emma");
    expect((await backupHealthRecord.load()).sharedAt).toBeNull();
    expect(createdAt).toBeGreaterThanOrEqual(before);
    await noteShared(createdAt);
    expect((await backupHealthRecord.load()).sharedAt).toBe(createdAt);
  });

  it("una storia che non ci sta non lascia le sue registrazioni senza testo", async () => {
    const app = await loadStorage();
    await app.storage.getBrushStorage("primary").initializeHistoryStorage();
    const { familyStoriesRecord, MAX_FAMILY_STORIES } = await import("@/lib/family-stories");
    const { familyStoryKey, homeVoicesRecord } = await import("@/lib/home-voices");
    const family = await import("@/lib/family-backup.native");
    const story = (id: string) => ({ id, title: id, hero: "bloopi" as const, locale: "it" as const, pages: ["testo"] });
    const reading = (id: string, of: string) => ({ id, story: of, reader: "Nonna", createdAt: 1, pages: [{ audio: "AAAA", seconds: 3 }, null, null, null] });
    const file = {
      ...(await family.buildFamilyBackup("Emma")),
      familyStories: { version: 1 as const, stories: [story("entra"), story("fuori")] },
      homeVoices: [reading("v1", familyStoryKey("fuori")), reading("v2", familyStoryKey("entra")), reading("v3", "bosco")],
    };
    const { STORIES } = await import("@/lib/learning/stories");
    file.homeVoices[2].story = STORIES[0].id;
    await familyStoriesRecord.change((current) => ({ ...current, stories: Array.from({ length: MAX_FAMILY_STORIES - 1 }, (_, index) => story(`mia-${index}`)) }));
    await family.mergeFamilyBackup(file, { primary: { kind: "merge", into: "primary" } }, "Emma");
    expect((await familyStoriesRecord.load()).stories.at(-1)?.id).toBe("entra");
    expect((await homeVoicesRecord.load()).readings.map((item) => item.id)).toEqual(["v2", "v3"]);
  });
});
