/** Terza serie: le storie lette in famiglia e il quiz di casa, nei file del telefono e nel backup. */
import { describe, expect, it } from "vitest";

import { freshInstall, loadStorage, paths, simulateRestart } from "./harness";

const audio = (text: string) => Buffer.from(text).toString("base64");
const nonna = { id: "r1", story: "water", reader: "nonna", createdAt: 1 };
const recordings = () => paths.listApp().filter((name) => name.includes("storie") && name.endsWith(".m4a"));

async function readAll(reading: typeof nonna) {
  const { saveHomeVoicePage } = await import("@/lib/home-voice-files.native");
  for (let page = 0; page < 4; page += 1) await saveHomeVoicePage(reading, page, audio(`${reading.id}-${page}`), 10);
}

describe("storie con la voce di casa", () => {
  it("rifare una pagina o eliminare una storia non lascia audio dimenticati", async () => {
    await loadStorage();
    const files = await import("@/lib/home-voice-files.native");
    await readAll(nonna);
    expect(recordings()).toHaveLength(4);
    await Promise.all([files.saveHomeVoicePage(nonna, 0, audio("di nuovo"), 12), files.saveHomeVoicePage({ ...nonna, id: "r2", reader: "papà" }, 0, audio("papà"), 9)]);
    expect(recordings()).toHaveLength(5);
    await files.removeHomeReading("r1");
    expect(recordings()).toHaveLength(1);
    await simulateRestart();
    const { homeVoicesRecord } = await import("@/lib/home-voices");
    expect((await homeVoicesRecord.load()).readings.map((reading) => reading.reader)).toEqual(["papà"]);
  });

  it("tornano su un telefono nuovo con il file di famiglia, insieme al quiz di casa", async () => {
    const app = await loadStorage();
    await app.storage.getBrushStorage("primary").initializeHistoryStorage();
    await readAll(nonna);
    const { familyQuizRecord } = await import("@/lib/family-quiz");
    await familyQuizRecord.change((quiz) => ({ ...quiz, questions: [{ id: "q1", question: "Chi russa?", answers: ["Papà", "Il gatto"], fact: "" }] }));
    const text = JSON.stringify(await (await import("@/lib/family-backup.native")).buildFamilyBackup("Bimbo"));

    await freshInstall();
    const family = await import("@/lib/family-backup.native");
    const { parseFamilyBackup } = await import("@/lib/family-backup-format");
    await family.restoreFamilyBackup(parseFamilyBackup(text), "Bimbo");
    await family.mergeFamilyBackup(parseFamilyBackup(text), { primary: { kind: "merge", into: "primary" } }, "Bimbo");
    const { homeVoicesRecord, readingsOf } = await import("@/lib/home-voices");
    const { homeVoiceUri } = await import("@/lib/home-voice-files.native");
    const { File } = await import("expo-file-system");
    const [reading, ...others] = readingsOf(await homeVoicesRecord.load(), "water", 4);
    expect(others).toEqual([]);
    expect(await new File(homeVoiceUri(reading.pages[2]!)).text()).toBe("r1-2");
    expect(recordings()).toHaveLength(4);
    expect((await (await import("@/lib/family-quiz")).familyQuizRecord.load()).questions).toHaveLength(1);

    await family.deleteFamilyFiles();
    expect(recordings()).toEqual([]);
  });
});
