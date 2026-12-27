/** Quinta serie: «La vostra canzone», l'audio nella cartella dell'app e solo il titolo nel backup. */
import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { documentPicker, freshInstall, loadStorage, paths } from "./harness";

const player = vi.hoisted(() => ({ duration: 180, removed: 0 }));
vi.mock("expo-audio", () => ({
  createAudioPlayer: () => ({ get isLoaded() { return player.duration > 0; }, get duration() { return player.duration; }, remove: () => { player.removed += 1; } }),
}));

const songs = () => paths.listApp().filter((name) => name.includes("canzoni/"));
const leftovers = () => paths.listApp().filter((name) => name.includes("DocumentPicker/") && /\.(mp3|m4a)$/i.test(name));
function onPhone(name: string, bytes = 10): string {
  const file = path.join(paths.testRoot, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.alloc(bytes, 1));
  return file;
}

beforeEach(() => {
  player.duration = 180;
  player.removed = 0;
});

describe("la vostra canzone", () => {
  it("copia il brano, e quando si cambia toglie quello di prima, solo di quel bambino", async () => {
    await loadStorage();
    const files = await import("@/lib/own-song-files.native");
    documentPicker.pick(onPhone("a.mp3"), { name: "La_nostra canzone.MP3" });
    const first = (await files.pickOwnSong("primary"))!;
    files.keepOwnSong("primary", first);
    expect(first).toMatchObject({ title: "La nostra canzone", file: expect.stringMatching(/^primary--[a-z0-9-]+\.mp3$/) });
    expect(files.ownSongUri(first)).toContain(first.file);

    documentPicker.pick(onPhone("b.m4a"), { name: "Sorella.m4a" });
    const sister = (await files.pickOwnSong("child-a-b"))!;
    files.keepOwnSong("child-a-b", sister);
    documentPicker.pick(onPhone("c.mp3"), { name: "Nuova.mp3" });
    const second = (await files.pickOwnSong("primary"))!;
    files.keepOwnSong("primary", second);
    expect(songs()).toHaveLength(2);
    expect(files.ownSongUri(first)).toBeNull();
    expect(files.ownSongUri(sister)).not.toBeNull();
    files.keepOwnSong("primary", null);
    expect(songs()).toHaveLength(1);
    expect(leftovers()).toEqual([]);
    expect(player.removed).toBe(3);
  });

  it("non tiene un file che il telefono non suona o troppo grande, né lascia copie in giro", async () => {
    await loadStorage();
    const files = await import("@/lib/own-song-files.native");
    documentPicker.pick(onPhone("grande.mp3", 25 * 1_048_576 + 1));
    await expect(files.pickOwnSong("primary")).rejects.toMatchObject({ key: "ownSong.error.tooBig" });
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      player.duration = 0;
      documentPicker.pick(onPhone("protetto.m4a"));
      const refused = expect(files.pickOwnSong("primary")).rejects.toMatchObject({ key: "ownSong.error.unreadable" });
      await vi.advanceTimersByTimeAsync(10_000);
      await refused;
    } finally {
      vi.useRealTimers();
    }
    documentPicker.cancel();
    expect(await files.pickOwnSong("primary")).toBeNull();
    expect(songs()).toEqual([]);
    expect(leftovers()).toEqual([]);
  });

  it("nel file di famiglia porta il titolo e non l'audio; «elimina tutti i dati» lo toglie", async () => {
    const app = await loadStorage();
    await app.storage.getBrushStorage("primary").initializeHistoryStorage();
    const files = await import("@/lib/own-song-files.native");
    const { getExtrasStorage } = await import("@/lib/extras");
    documentPicker.pick(onPhone("a.mp3", 3_000_000), { name: "Azzurro.mp3" });
    const song = (await files.pickOwnSong("primary"))!;
    await getExtrasStorage("primary").save({ ...(await getExtrasStorage("primary").load()), ownSong: song, sessionSong: true, courageSeen: ["2026-12-01"], dentistVisit: { day: "2027-01-15", noticeDays: 3, time: "16:30" } });
    const family = await import("@/lib/family-backup.native");
    const text = JSON.stringify(await family.buildFamilyBackup("Bimbo"));
    // Three megabytes of song, and the file does not carry them.
    expect(text.length).toBeLessThan(1_000_000);
    await family.deleteFamilyFiles();
    expect(songs()).toEqual([]);

    await freshInstall();
    const { parseFamilyBackup } = await import("@/lib/family-backup-format");
    await (await import("@/lib/family-backup.native")).restoreFamilyBackup(parseFamilyBackup(text), "Bimbo");
    const back = await (await import("@/lib/extras")).getExtrasStorage("primary").load();
    expect(back).toMatchObject({ ownSong: { title: "Azzurro" }, courageSeen: ["2026-12-01"], dentistVisit: { time: "16:30" } });
    expect((await import("@/lib/own-song-files.native")).ownSongUri(back.ownSong)).toBeNull();
  });
});
