import { describe, expect, it } from "vitest";

import { albumView, awardStickers, BIRTHDAY_STICKERS, EMPTY_AWARDS } from "@/lib/album";
import { isBirthday, normalizeBirthday } from "@/lib/birthday";
import type { BrushSession } from "@/lib/brush-types";
import { addMonthsToDay } from "@/lib/dental-plan";
import { habitProposal, habitStars, markHabitDay, mergeHabits, newHabit, normalizeHabit, stageStars, type Habit } from "@/lib/habit";

const dayAt = (index: number) => new Date(Date.UTC(2026, 10, 1 + index)).toISOString().slice(0, 10);
const withStars = (habit: Habit, from: number, count: number) => Array.from({ length: count }, (_, index) => dayAt(from + index)).reduce((current, day) => markHabitDay(current, day, true), habit);
const session = (id: string, at: Date, completed = true): BrushSession => ({
  id, startedAt: at.getTime(), timeConfidence: "exact", rewardPolicy: "completed-only", durationSeconds: 120, targetSeconds: 120, completed, source: "manual",
});

describe("addio al ciuccio o al pollice", () => {
  it("un giorno difficile non toglie niente", () => {
    const five = withStars(newHabit("pacifier", "sleep", dayAt(0)), 0, 5);
    const hard = markHabitDay(five, dayAt(5), false);
    expect(habitStars(hard)).toBe(5);
    expect(habitStars(markHabitDay(hard, dayAt(6), true))).toBe(6);
    // The days are not counted in a row: a gap costs nothing.
    expect(habitProposal(withStars(hard, 20, 2))).toBe("night");
  });

  it("si può cambiare la risposta di oggi, una sola per giorno", () => {
    const habit = markHabitDay(markHabitDay(newHabit("thumb", "sleep", dayAt(0)), dayAt(0), true), dayAt(0), false);
    expect(habit.days).toHaveLength(1);
    expect(habitStars(habit)).toBe(0);
  });

  it("propone un passo alla volta e alla fine la festa", () => {
    const start = newHabit("pacifier", "sleep", dayAt(0));
    expect(habitProposal(withStars(start, 0, 6))).toBeNull();
    const night: Habit = { ...withStars(start, 0, 7), stage: "night" };
    expect(stageStars(night)).toBe(0);
    expect(habitStars(night)).toBe(7);
    expect(habitProposal(night)).toBeNull();
    const last: Habit = { ...withStars(night, 7, 7), stage: "goodbye" };
    expect(habitProposal(withStars(last, 14, 13))).toBeNull();
    const done = withStars(last, 14, 14);
    expect(habitProposal(done)).toBe("party");
    expect(habitProposal({ ...done, doneOn: dayAt(28) })).toBeNull();
  });

  it("un file inventato non rompe il calendario", () => {
    for (const wrong of [null, "x", {}, { kind: "bottle", stage: "sleep", startedOn: dayAt(0) }, { kind: "thumb", stage: "boh", startedOn: dayAt(0) }, { kind: "thumb", stage: "sleep", startedOn: "ieri" }]) expect(normalizeHabit(wrong)).toBeNull();
    expect(normalizeHabit({ kind: "thumb", stage: "sleep", startedOn: dayAt(0), days: [null, { day: "x", stage: "sleep", star: true }, { day: dayAt(1), stage: "sleep", star: "sì" }], doneOn: 3 }))
      .toEqual({ kind: "thumb", stage: "sleep", startedOn: dayAt(0), days: [{ day: dayAt(1), stage: "sleep", star: false }], doneOn: null });
  });

  it("due telefoni sommano le stelle e tengono il passo più avanti", () => {
    const mine = markHabitDay(withStars(newHabit("thumb", "sleep", dayAt(2)), 2, 2), dayAt(4), false);
    const theirs: Habit = { ...withStars(newHabit("thumb", "sleep", dayAt(0)), 3, 3), stage: "night" };
    const merged = mergeHabits(mine, theirs)!;
    expect(merged.startedOn).toBe(dayAt(0));
    expect(merged.stage).toBe("night");
    expect(merged.days.map((item) => `${item.day}:${item.star}`)).toEqual([2, 3, 4, 5].map((index) => `${dayAt(index)}:true`));
    expect(mergeHabits(merged, theirs)).toEqual(merged);
    expect(mergeHabits(null, theirs)).toEqual(theirs);
    expect(mergeHabits(mine, newHabit("pacifier", "sleep", dayAt(0)))).toEqual(mine);
  });
});

describe("compleanno", () => {
  it("accetta solo giorni che esistono e festeggia il 29 febbraio ogni anno", () => {
    expect(normalizeBirthday("02-29")).toBe("02-29");
    for (const wrong of ["02-30", "04-31", "13-01", "00-10", "1-1", "2026-01-01", 5, null]) expect(normalizeBirthday(wrong)).toBeNull();
    expect(isBirthday("12-27", "2026-12-27")).toBe(true);
    expect(isBirthday("12-27", "2026-12-28")).toBe(false);
    expect(isBirthday(null, "2026-12-27")).toBe(false);
    expect(isBirthday("02-29", "2027-02-28")).toBe(true);
    expect(isBirthday("02-29", "2028-02-28")).toBe(false);
    expect(isBirthday("02-29", "2028-02-29")).toBe(true);
    expect(isBirthday("02-28", "2027-02-28")).toBe(true);
  });

  it("una spazzolata completa regala una figurina, una sola all'anno", () => {
    const morning = session("a", new Date(2026, 11, 27, 8));
    const evening = session("b", new Date(2026, 11, 27, 20));
    expect(awardStickers(EMPTY_AWARDS, [session("x", new Date(2026, 11, 27, 9), false)], "12-27")).toBeNull();
    const first = awardStickers(EMPTY_AWARDS, [morning], "12-27")!;
    expect(first.birthdays).toEqual(["2026"]);
    const second = awardStickers(first, [morning, evening], "12-27")!;
    expect(second.birthdays).toEqual(["2026"]);
    // Changing the date does not give another one in the same year.
    expect(awardStickers(second, [session("c", new Date(2026, 11, 28, 8))], "12-28")!.birthdays).toEqual(["2026"]);
    expect(awardStickers(second, [session("d", new Date(2027, 11, 27, 8))], "12-27")!.birthdays).toEqual(["2026", "2027"]);
    expect(awardStickers(EMPTY_AWARDS, [morning])!.birthdays).toEqual([]);
  });

  it("senza la data l'album si completa lo stesso", () => {
    const without = albumView(200, EMPTY_AWARDS, 1);
    const withDay = albumView(200, EMPTY_AWARDS, 1, true);
    expect(withDay.total - without.total).toBe(BIRTHDAY_STICKERS.length);
    // Who took the date away keeps the sticker and its page.
    const kept = albumView(0, { ...EMPTY_AWARDS, birthdays: ["2026"] }, 0);
    expect(kept.total).toBe(withDay.total);
    expect(kept.owned.has(BIRTHDAY_STICKERS[0].id)).toBe(true);
    expect(addMonthsToDay("2028-02-29", 12)).toBe("2029-02-28");
  });
});
