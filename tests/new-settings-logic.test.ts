import { beforeEach, describe, expect, it, vi } from "vitest";

const data = vi.hoisted(() => new Map<string, string>());
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(async (key: string) => data.get(key) ?? null),
    setItem: vi.fn(async (key: string, value: string) => {
      data.set(key, value);
    }),
  },
}));

import { DEFAULT_EXTRAS, normalizeExtras } from "@/lib/extras";
import { translateDynamic } from "@/lib/i18n";
import { offlineBrushing } from "@/lib/offline-brushing";
import { planReminders, withOffline } from "@/lib/reminder-plan";
import { DEFAULT_REMINDERS, getReminderService, reminderPlan, reminderText, validateReminders, type ReminderAdapter } from "@/lib/reminders";
import { growthProposal, growthWaitDay, nextSessionLength } from "@/lib/session-growth";
import { isBuildingShown, isDiscoveryShown, isEssential, normalizeHiddenFeatures, withFeature } from "@/lib/visible-features";

const TEXT = reminderText((key, params) => translateDynamic("it", key, params), "Emma");
const time = (at: number) => {
  const date = new Date(at);
  return `${date.getDate()} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

describe("attività che si possono nascondere", () => {
  it("nasconde una cosa alla volta o tutto con la versione essenziale", () => {
    expect(withFeature([], "album", false)).toEqual(["album"]);
    expect(withFeature(["album", "stories"], "album", true)).toEqual(["stories"]);
    expect(isEssential(["village", "album", "stories"])).toBe(false);
    expect(isEssential(["challenges", "village", "album", "stories"])).toBe(true);
    expect(normalizeHiddenFeatures(["stories", "timer", "stories", 3])).toEqual(["stories"]);
    expect(normalizeHiddenFeatures("village")).toEqual([]);
  });

  it("lascia sempre dentista, apparecchio e denti da latte", () => {
    const hidden = ["village", "stories"] as const;
    expect(["school", "dentist", "garden", "library", "mouse", "market"].filter((id) => isBuildingShown(id, hidden))).toEqual(["dentist", "mouse"]);
    expect(isBuildingShown("library", ["village"])).toBe(true);
    expect(isDiscoveryShown("quiz", hidden)).toBe(false);
    expect(isDiscoveryShown("eggs", hidden)).toBe(true);
  });
});

describe("la durata che cresce", () => {
  const NOW = new Date(2026, 9, 27, 10).getTime();
  const day = (ago: number) => {
    const date = new Date(2026, 9, 27 - ago, 12);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };
  const days = (count: number) => Array.from({ length: count }, (_, index) => day(index + 1));
  const base = { ...DEFAULT_EXTRAS, sessionSeconds: 60 as const, brushedDays: days(10) };

  it("propone il passo successivo dopo due settimane regolari", () => {
    expect(nextSessionLength(60)).toBe(90);
    expect(nextSessionLength(120)).toBeNull();
    expect(growthProposal(base, NOW)).toEqual({ from: 60, to: 90, days: 10 });
    expect(growthProposal({ ...base, brushedDays: days(9) }, NOW)).toBeNull();
    // Today does not count yet, days before the two weeks neither.
    expect(growthProposal({ ...base, brushedDays: [...days(9), day(0), day(15)] }, NOW)).toBeNull();
    expect(growthProposal({ ...base, sessionSeconds: 120 }, NOW)).toBeNull();
    expect(growthProposal({ ...base, growthProposals: false }, NOW)).toBeNull();
  });

  it("aspetta due settimane dal cambio e dopo «Più avanti»", () => {
    expect(growthProposal({ ...base, sessionSecondsSince: day(10) }, NOW)).toBeNull();
    expect(growthProposal({ ...base, sessionSecondsSince: day(14) }, NOW)).not.toBeNull();
    const waiting = { ...base, growthWaitUntil: growthWaitDay(NOW) };
    expect(waiting.growthWaitUntil).toBe("2026-11-10");
    expect(growthProposal(waiting, NOW)).toBeNull();
    expect(growthProposal({ ...waiting, brushedDays: ["2026-10-27", "2026-10-28", "2026-10-29", "2026-10-30", "2026-10-31", "2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05"] }, new Date(2026, 10, 10, 9).getTime())).not.toBeNull();
  });

  it("i nuovi dati viaggiano nel backup e quelli rovinati tornano ai valori di partenza", () => {
    const record = { ...base, hiddenFeatures: ["album"], sessionSecondsSince: "2026-10-01", growthWaitUntil: "2026-11-01", growthProposals: false, offlineToday: { day: "2026-10-27", morning: true, evening: false } };
    const saved = normalizeExtras(JSON.parse(JSON.stringify(record)));
    expect(saved).toMatchObject({ hiddenFeatures: ["album"], sessionSecondsSince: "2026-10-01", growthWaitUntil: "2026-11-01", growthProposals: false, offlineToday: record.offlineToday });
    expect(normalizeExtras({ sessionSecondsSince: "ieri", offlineToday: { day: 3 }, growthWaitUntil: 5 })).toMatchObject({ sessionSecondsSince: null, growthWaitUntil: null, offlineToday: null, growthProposals: true, hiddenFeatures: [] });
  });
});

describe("promemoria del fine settimana e pulsanti", () => {
  beforeEach(() => data.clear());
  // Friday 30 October 2026, 07:00.
  const FRIDAY = new Date(2026, 9, 30, 7).getTime();
  const settings = { ...DEFAULT_REMINDERS, enabled: true, morning: "07:30", evening: "20:00", weekend: true, weekendMorning: "09:15", weekendEvening: "20:45" };

  it("sabato e domenica usano gli altri orari", () => {
    const plan = reminderPlan("primary", settings, FRIDAY, undefined, 4);
    expect(plan.map((item) => time(item.at))).toEqual(["30 07:30", "30 20:00", "31 09:15", "31 20:45", "1 09:15", "1 20:45", "2 07:30", "2 20:00"]);
    expect(reminderPlan("primary", { ...settings, weekend: false }, FRIDAY, undefined, 2).map((item) => time(item.at))).toEqual(["30 07:30", "30 20:00", "31 07:30", "31 20:00"]);
  });

  it("controlla gli orari del fine settimana come gli altri", () => {
    expect(validateReminders(settings)).toMatchObject({ weekend: true, weekendMorning: "09:15", weekendEvening: "20:45" });
    expect(() => validateReminders({ ...settings, weekendMorning: "9" })).toThrow("reminders.error.invalidTime");
    expect(() => validateReminders({ ...settings, weekendMorning: "20:45" })).toThrow("reminders.error.sameTime");
    expect(() => validateReminders({ ...settings, lastCall: true, lastCallTime: "20:30" })).toThrow("reminders.error.lastCallBeforeEvening");
    // Settings saved before the weekend times existed keep working.
    expect(validateReminders({ enabled: true, morning: "08:00", evening: "20:00", quiet: false })).toMatchObject({ weekend: false, weekendMorning: "09:00" });
  });

  it("«Tra 10 minuti» aggiunge un solo avviso, che salta se nel frattempo i denti sono lavati", () => {
    const now = new Date(2026, 9, 30, 20, 0).getTime();
    const snooze = { moment: "evening" as const, day: "2026-10-30", at: now + 600_000 };
    const plan = (done: boolean) => planReminders("primary", { enabled: true, morning: "07:30", evening: "20:00", lastCall: false, lastCallTime: "21:00" }, now, { morning: true, evening: done }, 1, snooze);
    expect(plan(false)).toEqual([{ id: "brushlings-primary-snooze", slot: "evening", at: now + 600_000 }]);
    expect(plan(true)).toEqual([]);
  });

  it("l'avviso rimandato resta anche quando l'app riprogramma tutto", async () => {
    vi.useFakeTimers({ now: new Date(2026, 9, 30, 20, 0) });
    try {
      const replace = vi.fn(async (..._args: Parameters<ReminderAdapter["replace"]>) => {});
      const adapter: ReminderAdapter = { available: true, pendingLimit: null, replace };
      const service = getReminderService("primary");
      await service.save(settings, TEXT, adapter);
      await service.snooze("evening", TEXT, adapter, { morning: true, evening: false });
      await service.reconcile(TEXT, adapter, false, { morning: true, evening: false });
      const ids = () => replace.mock.lastCall![4].map((item) => item.id);
      expect(ids()).toContain("brushlings-primary-snooze");
      await service.reconcile(TEXT, adapter, false, { morning: true, evening: true });
      expect(ids()).not.toContain("brushlings-primary-snooze");
      vi.setSystemTime(new Date(2026, 9, 30, 20, 11));
      await service.reconcile(TEXT, adapter);
      expect(ids()).not.toContain("brushlings-primary-snooze");
    } finally {
      vi.useRealTimers();
    }
  });

  it("«Già fatto» segna il giorno e ferma i promemoria di quella spazzolata", () => {
    const now = new Date(2026, 9, 30, 20, 5).getTime();
    const once = offlineBrushing({ ...DEFAULT_EXTRAS, protectedDays: [{ day: "2026-10-30", reason: "sick" }] }, "2026-10-30", "evening", now);
    expect(once.protectedDays).toEqual([{ day: "2026-10-30", reason: "offline" }]);
    expect(once.offlineToday).toEqual({ day: "2026-10-30", morning: false, evening: true });
    expect(withOffline({ morning: true, evening: false }, once.offlineToday, now)).toEqual({ morning: true, evening: true });
    expect(withOffline({ morning: false, evening: false }, once.offlineToday, now + 86_400_000)).toEqual({ morning: false, evening: false });
    // A notification from yesterday, still in the list: only its day is recorded.
    const late = offlineBrushing(DEFAULT_EXTRAS, "2026-10-29", "evening", now);
    expect(late.protectedDays).toEqual([{ day: "2026-10-29", reason: "offline" }]);
    expect(late.offlineToday).toBeNull();
  });
});
