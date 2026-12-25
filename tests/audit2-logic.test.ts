/** Audit del 25 dicembre 2026: regole di gioco, promemoria, widget e rapporti. */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { beforeEach, describe, expect, it, vi } from "vitest";

const memory = vi.hoisted(() => new Map<string, string>());
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(async (key: string) => memory.get(key) ?? null),
    setItem: vi.fn(async (key: string, value: string) => void memory.set(key, value)),
    removeItem: vi.fn(async (key: string) => void memory.delete(key)),
  },
}));

import type { BrushSession } from "@/lib/brush-types";
import { DEFAULT_EXTRAS, getExtrasStorage, normalizeExtras } from "@/lib/extras";
import { awardStickers, EMPTY_AWARDS } from "@/lib/album";
import { motivationUpdates, shareBossWins } from "@/lib/motivation";
import { normalizeParentRewards, restartOpenRewards, type ParentReward } from "@/lib/parent-rewards";
import { doneTodayFrom, plannedDays } from "@/lib/reminder-plan";
import { dentistReport, dentistReportCsv, mergeMonthStats } from "@/lib/reports";
import { didYouKnow } from "@/lib/session-tips";
import { familyBossWeeks, weekStart } from "@/lib/weekly";
import { EMPTY_WIDGET, widgetView } from "@/lib/widget-summary";

const DAY = 86_400_000;
const at = (day: number, hour: number, month = 11) => new Date(2026, month, day, hour).getTime();
const brushing = (startedAt: number, extra: Partial<BrushSession> = {}): BrushSession => ({
  id: `s-${startedAt}`, startedAt, timeConfidence: "exact", durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual", ...extra,
});

describe("boss di famiglia", () => {
  it("la forza di una settimana già vista non cambia con il passare del tempo", () => {
    const now = at(9, 12);
    // One brushing a day: never the full amount, so the boss gets easier and stays so.
    const history = Array.from({ length: 90 }, (_, index) => brushing(now - index * DAY));
    const seen = new Map<string, number>();
    for (let week = 0; week < 6; week += 1) {
      for (const boss of familyBossWeeks([history], now + week * 7 * DAY)) {
        if (seen.has(boss.weekKey)) expect(boss.hp).toBe(seen.get(boss.weekKey));
        seen.set(boss.weekKey, boss.hp);
      }
    }
    expect(Math.min(...seen.values())).toBeGreaterThanOrEqual(840);
  });

  it("vince anche il fratello che non apre l'app quella settimana, senza doppioni", async () => {
    memory.clear();
    await getExtrasStorage("child-luca").save({ ...DEFAULT_EXTRAS, bossWins: ["2026-11-30"] });
    await shareBossWins(["child-luca"], ["2026-11-30", "2026-12-07"]);
    await shareBossWins(["child-luca"], ["2026-12-07"]);
    expect((await getExtrasStorage("child-luca").load()).bossWins).toEqual(["2026-11-30", "2026-12-07"]);
    expect(AsyncStorage.setItem).toHaveBeenCalledTimes(2);
  });
});

describe("dati derivati dalla cronologia", () => {
  it("i giorni spazzolati restano anche quando escono dalle 120 sessioni recenti", () => {
    const first = motivationUpdates(DEFAULT_EXTRAS, { history: [brushing(at(1, 8)), brushing(at(1, 20)), brushing(at(2, 8))], familyHistories: [], completedSessions: 3, now: at(2, 9) });
    expect(first.brushedDays).toEqual(["2026-12-01", "2026-12-02"]);
    const second = motivationUpdates({ ...DEFAULT_EXTRAS, ...first }, { history: [brushing(at(20, 8))], familyHistories: [], completedSessions: 4, now: at(20, 9) });
    expect(second.brushedDays).toEqual(["2026-12-01", "2026-12-02", "2026-12-20"]);
    expect(normalizeExtras({ brushedDays: ["2026-12-01", "x", 3] }).brushedDays).toEqual(["2026-12-01"]);
  });

  it("la stessa spazzolata con un nuovo id non dà un'altra figurina", () => {
    // A Sunday in December: a rare sticker and a winter one.
    const live = brushing(at(6, 8), { id: "live-1" });
    const awards = awardStickers(EMPTY_AWARDS, [live]);
    expect((awards?.rare.length ?? 0) + (awards?.season.length ?? 0)).toBeGreaterThan(0);
    expect(awardStickers(awards ?? EMPTY_AWARDS, [{ ...live, id: "handle-7", source: "device" }])).toBeNull();
  });

  it("una data incerta non zittisce il promemoria e non riempie i giorni del rapporto", () => {
    const uncertain = brushing(at(5, 20), { timeConfidence: "approximate" });
    expect(doneTodayFrom([uncertain], at(5, 21))).toEqual({ morning: false, evening: false });
    expect(mergeMonthStats([], [uncertain], at(5, 21))).toEqual([]);
    const report = dentistReport([uncertain, brushing(at(4, 8))], at(5, 21), 30);
    expect(report.completedSessions).toBe(2);
    expect(report.daysWithBrushing).toBe(1);
    expect(report.undatedSessions).toBe(1);
  });

  it("il CSV si apre con gli accenti giusti anche in Excel", () => {
    expect(dentistReportCsv(dentistReport([], at(5, 21), 30), ((key: string) => key) as never).charCodeAt(0)).toBe(0xfeff);
  });

  it("dopo «cancella cronologia» i premi aperti ripartono da zero, quelli raggiunti restano", () => {
    const baseline = { completedSessions: 90, perfectDays: 40, dayKey: "2026-11-01" };
    const rewards = [
      { id: "a", title: "Gelato", requirement: "sessions-10", createdAt: 1, baseline },
      { id: "b", title: "Cinema", requirement: "sessions-10", createdAt: 1, baseline, reachedAt: 5 },
    ] as unknown as ParentReward[];
    const [open, reached] = restartOpenRewards(rewards, "2026-12-25");
    expect(open.baseline).toEqual({ completedSessions: 0, perfectDays: 0, dayKey: "2026-12-25" });
    expect(reached.baseline).toEqual(baseline);
    expect(normalizeParentRewards([{ ...rewards[0], id: "x".repeat(65) }])).toEqual([]);
  });
});

describe("promemoria", () => {
  it("otto bambini non superano le 64 notifiche che iOS conserva", () => {
    expect(plannedDays(1, 64)).toBe(14);
    expect(plannedDays(8, null)).toBe(14);
    for (let children = 1; children <= 8; children += 1) expect(children * 3 * plannedDays(children, 64)).toBeLessThanOrEqual(54);
  });
});

describe("widget", () => {
  const summary = {
    ...EMPTY_WIDGET, name: "Emma", title: "Sparkly Brush", day: "2026-12-25", morning: true, evening: true, streak: 9, streakLabel: "giorni",
    texts: { allDone: "fatto", nextMorning: "mattina", nextEvening: "sera" },
  };
  it("il giorno dopo non dice più «fatto» e non mostra una serie vecchia", () => {
    expect(widgetView(summary, at(25, 21))).toMatchObject({ next: "fatto", streak: "🔥 9 giorni" });
    expect(widgetView(summary, at(26, 7))).toMatchObject({ next: "mattina", streak: "🔥 9 giorni" });
    expect(widgetView(summary, at(26, 15)).next).toBe("sera");
    expect(widgetView(summary, at(28, 7)).streak).toBe("😁");
    expect(widgetView({ ...summary, morning: false, evening: false }, at(25, 1)).next).toBe("mattina");
  });
});

it("«Lo sapevi?» si capisce da solo in ogni lingua", () => {
  for (const locale of ["it", "en", "de", "fr", "es"] as const) {
    for (let index = 0; index < 80; index += 1) expect(didYouKnow(index, locale)).not.toMatch(/^(vero|falso|true|false|richtig|falsch|vrai|faux|verdadero)\b/iu);
  }
});

it("weekStart è un lunedì", () => {
  expect(new Date(weekStart(at(25, 12))).getDay()).toBe(1);
});
