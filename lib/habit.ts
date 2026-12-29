import { isCalendarDay } from "@/lib/day-progress";

/**
 * «Addio al ciuccio o al pollice»: a kind calendar, one small step at a time. A star is never taken
 * back and the days are not counted in a row: a hard day leaves everything as it was. Praise works
 * better than reproach (AAPD and AAP, in docs/contenuti-da-validare-2026-10-27.md).
 */
export const HABIT_KINDS = ["pacifier", "thumb"] as const;
export type HabitKind = (typeof HABIT_KINDS)[number];
/** Only to sleep → only at night → goodbye. */
export const HABIT_STAGES = ["sleep", "night", "goodbye"] as const;
export type HabitStage = (typeof HABIT_STAGES)[number];
/** Stars of a step before the app proposes the next one, or the party after the last. */
export const STARS_FOR_NEXT = { sleep: 7, night: 7, goodbye: 14 } as const satisfies Record<HabitStage, number>;

export type HabitDay = { day: string; stage: HabitStage; star: boolean };
export type Habit = { kind: HabitKind; stage: HabitStage; startedOn: string; days: HabitDay[]; doneOn: string | null };
const MAX_DAYS = 400;

export function normalizeHabit(raw: unknown): Habit | null {
  const value = raw as Partial<Habit> | null | undefined;
  if (
    !value || !HABIT_KINDS.includes(value.kind as HabitKind) || !HABIT_STAGES.includes(value.stage as HabitStage)
    || typeof value.startedOn !== "string" || !isCalendarDay(value.startedOn)
  ) return null;
  const days = (Array.isArray(value.days) ? value.days as (Partial<HabitDay> | null)[] : []).flatMap((item) => (
    item && typeof item.day === "string" && isCalendarDay(item.day) && HABIT_STAGES.includes(item.stage as HabitStage)
      ? [{ day: item.day, stage: item.stage as HabitStage, star: item.star === true }]
      : []
  ));
  return {
    kind: value.kind!,
    stage: value.stage!,
    startedOn: value.startedOn,
    days: [...new Map(days.map((item) => [item.day, item])).values()].sort((first, second) => first.day.localeCompare(second.day)).slice(-MAX_DAYS),
    doneOn: typeof value.doneOn === "string" && isCalendarDay(value.doneOn) ? value.doneOn : null,
  };
}

export const newHabit = (kind: HabitKind, stage: HabitStage, today: string): Habit => ({ kind, stage, startedOn: today, days: [], doneOn: null });

/** Today's answer; tapping the other one changes it. */
export const markHabitDay = (habit: Habit, day: string, star: boolean): Habit => ({
  ...habit,
  days: [...habit.days.filter((item) => item.day !== day), { day, stage: habit.stage, star }],
});

export const habitStars = (habit: Habit): number => habit.days.filter((item) => item.star).length;
export const stageStars = (habit: Habit): number => habit.days.filter((item) => item.star && item.stage === habit.stage).length;

/** What the app proposes to the parent: the next step, the party, or nothing yet. */
export function habitProposal(habit: Habit): HabitStage | "party" | null {
  if (habit.doneOn || stageStars(habit) < STARS_FOR_NEXT[habit.stage]) return null;
  return habit.stage === "goodbye" ? "party" : HABIT_STAGES[HABIT_STAGES.indexOf(habit.stage) + 1];
}

/** Two phones: the days of both, a star wins over a hard day; the further step stays. */
export function mergeHabits(mine: Habit | null, theirs: Habit | null): Habit | null {
  if (!mine || !theirs || mine.kind !== theirs.kind) return mine ?? theirs;
  const days = new Map(theirs.days.map((item) => [item.day, item]));
  for (const item of mine.days) if (item.star || !days.get(item.day)?.star) days.set(item.day, item);
  return normalizeHabit({
    ...mine,
    stage: HABIT_STAGES[Math.max(HABIT_STAGES.indexOf(mine.stage), HABIT_STAGES.indexOf(theirs.stage))],
    startedOn: mine.startedOn < theirs.startedOn ? mine.startedOn : theirs.startedOn,
    days: [...days.values()],
    doneOn: mine.doneOn ?? theirs.doneOn,
  });
}
