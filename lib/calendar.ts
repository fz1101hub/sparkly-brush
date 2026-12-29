import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";

/** A month on screen; `month` from 0, as in Date. */
export type CalendarMonth = { year: number; month: number };

export function monthOf(key: string): CalendarMonth {
  const date = parseLocalDateKey(key);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function addMonths({ year, month }: CalendarMonth, months: number): CalendarMonth {
  const index = year * 12 + month + months;
  return { year: Math.floor(index / 12), month: ((index % 12) + 12) % 12 };
}

/**
 * The weeks of a month as day keys, null outside the month. `firstWeekday`: 0 Sunday, 1 Monday,
 * 6 Saturday.
 */
export function monthWeeks({ year, month }: CalendarMonth, firstWeekday: number): (string | null)[][] {
  const days = new Date(year, month + 1, 0).getDate();
  const before = (new Date(year, month, 1).getDay() - firstWeekday + 7) % 7;
  const cells: (string | null)[] = Array.from({ length: before }, () => null);
  // At noon: a day whose midnight does not exist (daylight saving) keeps its own key.
  for (let day = 1; day <= days; day += 1) cells.push(localDateKey(new Date(year, month, day, 12).getTime()));
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

export type DayLimits = { min?: string; max?: string };

export const dayAllowed = (key: string, { min, max }: DayLimits) => (!min || key >= min) && (!max || key <= max);

/** Whether any day of the month can be chosen: the arrows stop where nothing is left. */
export function monthAllowed(shown: CalendarMonth, limits: DayLimits): boolean {
  const prefix = `${shown.year}-${String(shown.month + 1).padStart(2, "0")}`;
  return (!limits.min || prefix >= limits.min.slice(0, 7)) && (!limits.max || prefix <= limits.max.slice(0, 7));
}

/** Five-minute steps, with the saved minute too when it is not one of them. */
export function minuteChoices(current: number): number[] {
  const steps = Array.from({ length: 12 }, (_, index) => index * 5);
  return steps.includes(current) ? steps : [...steps, current].sort((first, second) => first - second);
}
