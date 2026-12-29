import { beforeEach, describe, expect, it, vi } from "vitest";

const memory = vi.hoisted(() => new Map<string, string>());
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => memory.get(key) ?? null,
    setItem: async (key: string, value: string) => void memory.set(key, value),
  },
}));

import { parseFamilyBackup } from "@/lib/family-backup-format";
import {
  bossHistories,
  changeGrownUps,
  companionOf,
  GROWN_UPS_KEY,
  grownUpChallenge,
  historyOf,
  loadGrownUps,
  MAX_GROWN_UPS,
  mergeGrownUps,
  NO_GROWN_UPS,
  normalizeGrownUps,
  streakOf,
  withBrushing,
  withGrownUp,
  withoutGrownUp,
  type GrownUps,
} from "@/lib/grown-ups";
import { challengeProgress, familyBossWeeks, nextWeekStart, weekStart } from "@/lib/weekly";

const NOW = new Date(2026, 11, 23, 20, 30).getTime();
const DAY = 86_400_000;
const add = (data: GrownUps, name: string, seed = 0.5) => withGrownUp(data, name, NOW, () => seed)!;

describe("i grandi di casa", () => {
  beforeEach(() => memory.clear());

  it("aggiunge al massimo quattro persone, senza nomi vuoti o doppi", () => {
    let data = add(NO_GROWN_UPS, "  Mamma   Lucia ", 0.1);
    expect(data.people[0].name).toBe("Mamma Lucia");
    expect(withGrownUp(data, "mamma lucia", NOW)).toBeNull();
    expect(withGrownUp(data, "   ", NOW)).toBeNull();
    ["Papà", "Nonna", "Zio"].forEach((name, index) => { data = add(data, name, 0.2 + index / 10); });
    expect(data.people).toHaveLength(MAX_GROWN_UPS);
    expect(new Set(data.people.map((person) => person.id)).size).toBe(MAX_GROWN_UPS);
    expect(withGrownUp(data, "Zia", NOW)).toBeNull();
    expect(normalizeGrownUps(JSON.parse(JSON.stringify(data)))).toEqual(data);
  });

  it("conta ogni spazzolata una volta sola, con serie e sfida della settimana", () => {
    let data = add(NO_GROWN_UPS, "Papà");
    const id = data.people[0].id;
    for (const day of [2, 1, 0]) data = withBrushing(data, id, NOW - day * DAY, 120);
    expect(withBrushing(data, id, NOW, 120)).toBe(data);
    const history = historyOf(data, id);
    expect(history.map((session) => session.startedAt)).toEqual([NOW, NOW - DAY, NOW - 2 * DAY]);
    expect(streakOf(history, NOW)).toBe(3);
    expect(challengeProgress("days", history, [], weekStart(NOW))).toBe(3);
    // The children's «passo extra» week becomes a challenge a grown-up can win.
    let week = weekStart(NOW);
    for (let index = 0; index < 7; index += 1) {
      expect(grownUpChallenge(week)).not.toBe("extra");
      week = nextWeekStart(week);
    }
  });

  it("aiuta contro il boss solo se la famiglia vuole, senza cambiare le settimane passate", () => {
    let data = add(NO_GROWN_UPS, "Mamma");
    const id = data.people[0].id;
    data = withBrushing({ ...data, joinBoss: false }, id, NOW - 7 * DAY, 120);
    data = withBrushing({ ...data, joinBoss: true }, id, NOW, 120);
    data = { ...data, joinBoss: false };
    const [mamma] = bossHistories(data, NOW);
    expect(mamma.history.map((session) => session.startedAt)).toEqual([NOW]);
    const weeks = familyBossWeeks([mamma.history], NOW);
    expect(weeks.at(-1)?.damage).toBe(120);
    expect(weeks.at(-2)?.damage).toBe(0);
  });

  it("sceglie chi spazzola accanto al bambino", () => {
    expect(companionOf(NO_GROWN_UPS)).toBeNull();
    const one = add(NO_GROWN_UPS, "Mamma", 0.1);
    expect(companionOf(one)?.name).toBe("Mamma");
    const two = add(one, "Papà", 0.2);
    expect(companionOf(two)).toBeNull();
    const chosen = { ...two, companion: two.people[1].id };
    expect(companionOf(chosen)?.name).toBe("Papà");
    const left = withoutGrownUp(withBrushing(chosen, two.people[1].id, NOW, 120), two.people[1].id);
    expect(left).toMatchObject({ companion: null, sessions: [] });
    expect(companionOf(left)?.name).toBe("Mamma");
  });

  it("scarta dati rovinati e salva una modifica alla volta", async () => {
    memory.set(GROWN_UPS_KEY, "{");
    expect(await loadGrownUps()).toEqual(NO_GROWN_UPS);
    expect(normalizeGrownUps({
      people: [{ id: "adult-1", name: "Mamma", createdAt: 1 }, { id: "../x", name: "?", createdAt: 1 }, null],
      sessions: [
        { id: "a", person: "adult-1", startedAt: NOW, seconds: 119.6, boss: 1 },
        { id: "b", person: "adult-9", startedAt: NOW, seconds: 120 },
        { id: "c", person: "adult-1", startedAt: NOW, seconds: -4 },
      ],
      companion: "adult-9",
    })).toEqual({
      version: 1,
      people: [{ id: "adult-1", name: "Mamma", createdAt: 1 }],
      sessions: [{ id: "a", person: "adult-1", startedAt: NOW, seconds: 120, boss: false }],
      companion: null,
      joinBoss: true,
    });
    const person = add(NO_GROWN_UPS, "Mamma");
    await changeGrownUps(() => person);
    await Promise.all([NOW, NOW + DAY].map((at) => changeGrownUps((data) => withBrushing(data, person.people[0].id, at, 120))));
    expect((await loadGrownUps()).sessions).toHaveLength(2);
  });

  it("viaggia nel backup di famiglia e si unisce a chi c'è già", () => {
    const file = withBrushing(add(NO_GROWN_UPS, "Mamma", 0.1), add(NO_GROWN_UPS, "Mamma", 0.1).people[0].id, NOW, 120);
    const text = (grownUps?: unknown) => JSON.stringify({
      format: "brushlings-family",
      version: 1,
      createdAt: 5,
      profiles: [{ id: "primary", name: "Emma", createdAt: 1 }],
      children: [{ profileId: "primary", name: "Emma", sessionCount: 1, database: "U1FMaXRl" }],
      grownUps,
    });
    expect(parseFamilyBackup(text(file)).grownUps).toEqual(file);
    // A file made before the grown-ups existed leaves the ones on this phone alone.
    expect(parseFamilyBackup(text()).grownUps).toBeUndefined();
    const here = withBrushing(add(NO_GROWN_UPS, "Papà", 0.2), add(NO_GROWN_UPS, "Papà", 0.2).people[0].id, NOW - DAY, 120);
    const merged = mergeGrownUps(here, file);
    expect(merged.people.map((person) => person.name)).toEqual(["Mamma", "Papà"]);
    expect(merged.sessions).toHaveLength(2);
    expect(mergeGrownUps(merged, file)).toEqual(merged);
  });
});
