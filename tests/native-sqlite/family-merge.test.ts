/** Terza serie: i telefoni di mamma e papà diventano uno, senza server, e il file con la password. */
import fs from "node:fs";

import { describe, expect, it } from "vitest";

import type { BrushSession } from "@/lib/brush-types";

import { documentPicker, freshInstall, loadStorage, paths, sharing, simulateRestart, type AppModules } from "./harness";

const HOUR = 3_600_000;
const morning = new Date(2026, 9, 20, 8, 0).getTime();
const DEVICE = "24:E5:AA:00:00:03";

const manual = (id: string, startedAt: number): BrushSession => ({
  id, startedAt, timeConfidence: "exact", rewardPolicy: "completed-only", durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual",
});
const record = (sessionId: number, startedAt: number) => ({
  sessionId, startedAt, timeConfidence: "reconstructed" as const, durationSeconds: 120, targetSeconds: 120, mode: "clean" as const, intensity: "media" as const,
});

async function phoneWith(app: AppModules, names: [string, string][], sessions: Record<string, BrushSession[]>) {
  const { saveFamilyProfiles } = await import("@/lib/family-profiles");
  await saveFamilyProfiles({ version: 1, activeId: "primary", profiles: names.map(([id, name], index) => ({ id, name, createdAt: index + 1 })) });
  for (const [id] of names) {
    await app.storage.getBrushStorage(id).initializeHistoryStorage();
    for (const session of sessions[id] ?? []) await app.storage.getBrushStorage(id).saveSessionWithLifetime(session);
  }
}
const idsOf = async (app: AppModules, profileId: string) => (await app.storage.getBrushStorage(profileId).loadHistoryBundle()).recentHistory.map((session) => session.id).sort();

/** Dad's phone: Emma (his first child) with one brushing of her own and two records of the handle, and Zoe. */
async function dadsFile(): Promise<string> {
  const dad = await loadStorage();
  await phoneWith(dad, [["primary", "Emma"], ["child-zoe", "Zoe"]], { primary: [manual("dad-1", morning + 24 * HOUR)], "child-zoe": [manual("zoe-1", morning)] });
  await dad.storage.getBrushStorage("primary").saveDeviceSessionsWithLifetime(DEVICE, [record(1, morning), record(2, morning + 12 * HOUR)]);
  const { getExtrasStorage, DEFAULT_EXTRAS } = await import("@/lib/extras");
  await getExtrasStorage("primary").save({ ...DEFAULT_EXTRAS, sessionSeconds: 60, brushedDays: ["2026-10-21"] });
  const family = await import("@/lib/family-backup.native");
  return JSON.stringify(await family.buildFamilyBackup("Bimbo"));
}

describe("unire due telefoni", () => {
  it("aggiunge solo le spazzolate che mancano, una volta sola, e chi non c'era", async () => {
    const text = await dadsFile();
    const mum = await freshInstall();
    // The first record of the handle is already here, timed by the app; Luca is only on this phone.
    await phoneWith(mum, [["primary", "Luca"], ["child-emma", "Emma"]], { primary: [manual("luca-1", morning)], "child-emma": [manual("mum-1", morning), manual("mum-2", morning - 12 * HOUR)] });
    const { getExtrasStorage, DEFAULT_EXTRAS } = await import("@/lib/extras");
    await getExtrasStorage("child-emma").save({ ...DEFAULT_EXTRAS, sessionSeconds: 90, brushedDays: ["2026-10-20"] });
    const family = await import("@/lib/family-backup.native");
    const { parseFamilyBackup } = await import("@/lib/family-backup-format");
    const { suggestMergePlan } = await import("@/lib/family-merge");
    const { loadFamilyProfiles } = await import("@/lib/family-profiles");
    const merge = async () => {
      const backup = parseFamilyBackup(text);
      return family.mergeFamilyBackup(backup, suggestMergePlan((await loadFamilyProfiles("x")).profiles, backup), "Bimbo");
    };

    expect(await merge()).toEqual([{ name: "Emma", added: 2 }, { name: "Zoe", added: null }]);
    expect((await loadFamilyProfiles("x")).profiles.map((profile) => `${profile.id}:${profile.name}`)).toEqual(["primary:Luca", "child-emma:Emma", "child-zoe:Zoe"]);
    expect(await idsOf(mum, "primary")).toEqual(["luca-1"]);
    expect(await idsOf(mum, "child-zoe")).toEqual(["zoe-1"]);
    const emma = await mum.storage.getBrushStorage("child-emma").loadHistoryBundle();
    expect(emma.recentHistory).toHaveLength(4);
    expect(emma.lifetimeProgress.completedSessions).toBe(4);
    const extras = await getExtrasStorage("child-emma").load();
    expect(extras.sessionSeconds).toBe(90);
    expect(extras.brushedDays).toEqual(["2026-10-20", "2026-10-21"]);

    expect(await merge()).toEqual([{ name: "Emma", added: 0 }, { name: "Zoe", added: 0 }]);
    expect((await mum.storage.getBrushStorage("child-emma").loadHistoryBundle()).lifetimeProgress.completedSessions).toBe(4);
    expect(paths.listApp().filter((name) => name.includes("sparkly-import"))).toEqual([]);

    // The handle comes to this phone later: the records dad's phone had read are not counted again.
    const after = await mum.storage.getBrushStorage("child-emma").saveDeviceSessionsWithLifetime(DEVICE, [record(1, morning), record(2, morning + 12 * HOUR), record(3, morning + 36 * HOUR)]);
    expect(after.lifetimeProgress.completedSessions).toBe(5);
    const next = await simulateRestart();
    await next.storage.getBrushStorage("child-emma").initializeHistoryStorage();
    expect((await next.storage.getBrushStorage("child-emma").loadHistoryBundle()).recentHistory).toHaveLength(5);
  });

  it("un bambino nuovo che di là era il primo riceve un posto suo", async () => {
    const text = await dadsFile();
    const mum = await freshInstall();
    await phoneWith(mum, [["primary", "Luca"], ["child-ada", "Ada"]], { primary: [manual("luca-1", morning)] });
    const family = await import("@/lib/family-backup.native");
    const { parseFamilyBackup } = await import("@/lib/family-backup-format");
    const { loadFamilyProfiles } = await import("@/lib/family-profiles");
    await family.mergeFamilyBackup(parseFamilyBackup(text), { primary: { kind: "add" }, "child-zoe": { kind: "skip" } }, "Bimbo");
    const { profiles } = await loadFamilyProfiles("x");
    expect(profiles.map((profile) => profile.name)).toEqual(["Luca", "Ada", "Emma"]);
    expect(profiles[2].id).toMatch(/^child-/);
    expect(await idsOf(mum, "primary")).toEqual(["luca-1"]);
    expect(await idsOf(mum, profiles[2].id)).toHaveLength(3);
  });

  it("un file danneggiato non cambia niente", async () => {
    const text = await dadsFile();
    const mum = await freshInstall();
    await phoneWith(mum, [["primary", "Emma"]], { primary: [manual("mum-1", morning)] });
    const family = await import("@/lib/family-backup.native");
    const { parseFamilyBackup } = await import("@/lib/family-backup-format");
    const { loadFamilyProfiles } = await import("@/lib/family-profiles");
    const broken = parseFamilyBackup(text);
    broken.children[1].database = broken.children[1].database.slice(0, 4000);
    await expect(family.mergeFamilyBackup(broken, { primary: { kind: "merge", into: "primary" }, "child-zoe": { kind: "add" } }, "Bimbo")).rejects.not.toBeInstanceOf(family.FamilyRestoreInterrupted);
    expect(await idsOf(mum, "primary")).toEqual(["mum-1"]);
    expect((await loadFamilyProfiles("x")).profiles).toHaveLength(1);
  });
});

describe("file di famiglia con la password", () => {
  it("esce chiuso, si riapre da solo qui e con password o codice altrove", async () => {
    const phone = await loadStorage();
    await phoneWith(phone, [["primary", "Emma"]], { primary: [manual("emma-1", morning)] });
    const lockFile = await import("@/lib/backup-lock");
    const lock = await lockFile.createBackupLock("tre gatti rossi", "gli animali", morning, null);
    await lockFile.keepBackupLock(lock);
    const family = await import("@/lib/family-backup.native");
    await family.exportFamilyBackup("Backup", "Bimbo");
    await family.updateAutoBackup({ enabled: true });
    await family.runAutoBackupIfDue(morning, "Bimbo");
    const [auto] = await family.listAutoBackups();
    expect((await family.openAutoBackup(auto.uri)).kind).toBe("open");
    const saved = sharing.lastSavedCopy();
    const text = fs.readFileSync(saved, "utf8");
    expect(text).toContain("brushlings-family-locked");
    expect(text).not.toContain("Emma");

    await freshInstall();
    const other = await import("@/lib/family-backup.native");
    documentPicker.pick(saved);
    const picked = await other.pickFamilyBackup();
    if (picked?.kind !== "locked") throw new Error("aperto senza password");
    expect(await other.unlockFamilyFile(picked.file, { password: "un cane blu" })).toBeNull();
    const opened = await other.unlockFamilyFile(picked.file, { code: lock.code! });
    expect(opened?.backup.children.map((child) => child.name)).toEqual(["Emma"]);
    // From now on this phone knows the key.
    documentPicker.pick(saved);
    expect((await other.pickFamilyBackup())?.kind).toBe("open");
  });
});
