import { addDays, isCalendarDay, localDateKey } from "@/lib/day-progress";
import { cleanLine } from "@/lib/dental-notes";

/**
 * «La cura del dentista»: a mouthwash, a gel or a medicine for a few days, exactly as the dentist
 * wrote it. The app only counts the times and reminds them; it ends by itself after the last day.
 */
export const CURE_TIMES: Record<1 | 2 | 3 | 4, readonly string[]> = {
  1: ["20:30"],
  2: ["08:00", "20:30"],
  3: ["08:00", "14:00", "20:30"],
  4: ["08:00", "12:00", "16:00", "20:30"],
};
export const CURE_DAYS = [3, 5, 7, 10, 14, 21, 30] as const;
export const MAX_CURES = 6;
export const MAX_CURE_NAME = 60;
const MAX_DAYS = 60;
const MAX_TIMES = 4;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** `done`: the times already given, as «2026-12-28 20:30». */
export type Cure = { id: string; what: string; times: string[]; start: string; days: number; done: string[] };
export type Dose = { key: string; time: string; done: boolean };

const doseKey = (day: string, time: string) => `${day} ${time}`;

/** The last day of the cure, included. */
export const cureEnd = (cure: Cure) => addDays(cure.start, cure.days - 1);
export const isCureOn = (cure: Cure, day: string) => day >= cure.start && day <= cureEnd(cure);
export const cureTotal = (cure: Cure) => cure.days * cure.times.length;

/** What to give on that day, in the order of the day; nothing before the first or after the last. */
export function dosesOn(cure: Cure, day: string): Dose[] {
  return isCureOn(cure, day)
    ? cure.times.map((time) => ({ key: doseKey(day, time), time, done: cure.done.includes(doseKey(day, time)) }))
    : [];
}

export function toggleDose(cures: readonly Cure[], id: string, key: string): Cure[] {
  return cures.map((cure) => (cure.id !== id ? cure : {
    ...cure,
    done: cure.done.includes(key) ? cure.done.filter((item) => item !== key) : [...cure.done, key],
  }));
}

/** The next reminders, the soonest first: only the times still to give. */
export function cureReminders(cures: readonly Cure[], now: number, limit: number): { at: number; what: string }[] {
  const today = localDateKey(now);
  return cures.flatMap((cure) => Array.from({ length: cure.days }, (_, index) => addDays(cure.start, index))
    .filter((day) => day >= today)
    .flatMap((day) => dosesOn(cure, day).filter((dose) => !dose.done).map((dose) => ({ at: new Date(`${day}T${dose.time}:00`).getTime(), what: cure.what }))))
    .filter(({ at }) => at > now)
    .sort((first, second) => first.at - second.at)
    .slice(0, limit);
}

/** The same for all the children together: the phone keeps few notifications, whoever they are for. */
export function familyCureReminders(children: readonly { id: string; cures: readonly Cure[] }[], now: number, limit: number): { id: string; doses: { at: number; what: string }[] }[] {
  const next = children
    .flatMap(({ id, cures }) => cureReminders(cures, now, limit).map((dose) => ({ id, dose })))
    .sort((first, second) => first.dose.at - second.dose.at)
    .slice(0, limit);
  return children.map(({ id }) => ({ id, doses: next.filter((item) => item.id === id).map((item) => item.dose) }));
}

/** Only times that exist in the cure count as given, and none is written twice. */
export function normalizeCures(value: unknown): Cure[] {
  if (!Array.isArray(value)) return [];
  const cures = (value as (Partial<Cure> | null)[]).flatMap((item): Cure[] => {
    const what = cleanLine(item?.what, MAX_CURE_NAME);
    if (!item || typeof item.id !== "string" || !item.id || item.id.length > 40 || !what) return [];
    if (typeof item.start !== "string" || !isCalendarDay(item.start) || !Number.isInteger(item.days) || item.days! < 1 || item.days! > MAX_DAYS) return [];
    const times = Array.isArray(item.times) ? [...new Set(item.times.filter((time) => typeof time === "string" && TIME.test(time)))].sort().slice(0, MAX_TIMES) : [];
    if (!times.length) return [];
    const cure: Cure = { id: item.id, what, times, start: item.start, days: item.days!, done: [] };
    const possible = new Set(Array.from({ length: cure.days }, (_, index) => addDays(cure.start, index)).flatMap((day) => times.map((time) => doseKey(day, time))));
    return [{ ...cure, done: Array.isArray(item.done) ? [...new Set(item.done.filter((key) => possible.has(key)))].sort() : [] }];
  });
  return [...new Map(cures.map((cure) => [cure.id, cure])).values()].sort((first, second) => first.start.localeCompare(second.start)).slice(-MAX_CURES);
}

/** The same cure on two phones: given on one is given. */
export function mergeCures(mine: readonly Cure[], theirs: readonly Cure[]): Cure[] {
  return [
    ...mine.map((cure) => ({ ...cure, done: [...new Set([...cure.done, ...(theirs.find((other) => other.id === cure.id)?.done ?? [])])] })),
    ...theirs.filter((cure) => !mine.some((known) => known.id === cure.id)),
  ];
}
