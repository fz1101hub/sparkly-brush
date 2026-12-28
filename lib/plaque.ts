import { addDays, isCalendarDay } from "@/lib/day-progress";
import { toothFromFdi } from "@/lib/learning/tooth-names";

/**
 * «Le pastiglie colorate»: the plaque-disclosing tablets colour what the toothbrush missed. The
 * family marks the coloured teeth on the map and tries again after a month. A count, not a score.
 */
/** `teeth`: the dentists' FDI numbers, baby and adult teeth together. */
export type PlaqueTest = { id: string; day: string; teeth: number[] };
export const MAX_PLAQUE_TESTS = 24;
const REPEAT_DAYS = 30;

export function normalizePlaqueTests(value: unknown): PlaqueTest[] {
  if (!Array.isArray(value)) return [];
  const tests = (value as (Partial<PlaqueTest> | null)[]).flatMap((item) => (
    item && typeof item.id === "string" && item.id && item.id.length <= 40 && typeof item.day === "string" && isCalendarDay(item.day) && Array.isArray(item.teeth)
      ? [{ id: item.id, day: item.day, teeth: [...new Set(item.teeth.filter((tooth) => typeof tooth === "number" && toothFromFdi(tooth) !== null))].sort((a, b) => a - b) }]
      : []
  ));
  return [...new Map(tests.map((test) => [test.id, test])).values()].sort((first, second) => first.day.localeCompare(second.day)).slice(-MAX_PLAQUE_TESTS);
}

/** The last test next to the one before it, with the teeth coloured both times. */
export function comparePlaque(tests: readonly PlaqueTest[]): { before: number; now: number; again: number[] } | null {
  const [before, now] = tests.slice(-2);
  return before && now ? { before: before.teeth.length, now: now.teeth.length, again: now.teeth.filter((tooth) => before.teeth.includes(tooth)) } : null;
}

export function nextPlaqueTest(tests: readonly PlaqueTest[]): string | null {
  const last = tests[tests.length - 1];
  return last ? addDays(last.day, REPEAT_DAYS) : null;
}
