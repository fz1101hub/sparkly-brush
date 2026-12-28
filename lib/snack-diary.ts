import { addDays, isCalendarDay } from "@/lib/day-progress";

/**
 * «Il diario delle merende»: what is eaten and drunk in four days, for the dentist, who looks at
 * how often sugar reaches the teeth. No calories, no votes, no advice.
 */
export const SNACK_MOMENTS = ["breakfast", "morning", "lunch", "afternoon", "dinner", "evening", "night"] as const;
export type SnackMoment = (typeof SNACK_MOMENTS)[number];
export const SNACK_KINDS = ["sweets", "biscuits", "fruit", "savoury", "dairy", "milk", "juice", "fizzy", "water"] as const;
export type SnackKind = (typeof SNACK_KINDS)[number];
export type Snack = { id: string; day: string; moment: SnackMoment; kind: SnackKind };
/** The first of the four days, and what was written. */
export type SnackDiary = { start: string; snacks: Snack[] };

export const DIARY_DAYS = 4;
export const MAX_SNACKS = 120;

export const diaryEnd = (diary: SnackDiary) => addDays(diary.start, DIARY_DAYS - 1);

export function normalizeSnackDiary(value: unknown): SnackDiary | null {
  const raw = value as Partial<SnackDiary> | null;
  if (!raw || typeof raw !== "object" || typeof raw.start !== "string" || !isCalendarDay(raw.start)) return null;
  const end = addDays(raw.start, DIARY_DAYS - 1);
  const snacks = (Array.isArray(raw.snacks) ? raw.snacks : []).filter((item): item is Snack => Boolean(item)
    && typeof item.id === "string" && item.id.length > 0 && item.id.length <= 40
    && typeof item.day === "string" && isCalendarDay(item.day) && item.day >= raw.start! && item.day <= end
    && SNACK_MOMENTS.includes(item.moment) && SNACK_KINDS.includes(item.kind));
  return {
    start: raw.start,
    snacks: [...new Map(snacks.map(({ id, day, moment, kind }) => [id, { id, day, moment, kind }])).values()].slice(0, MAX_SNACKS),
  };
}

/** The moment proposed at this hour: most snacks are written down right away. */
export function snackMomentAt(hour: number): SnackMoment {
  if (hour < 5 || hour >= 23) return "night";
  if (hour < 9) return "breakfast";
  if (hour < 12) return "morning";
  if (hour < 15) return "lunch";
  if (hour < 19) return "afternoon";
  return hour < 21 ? "dinner" : "evening";
}

/** By day and moment, in the order they come. */
export function snacksByDay(diary: SnackDiary): { day: string; moments: { moment: SnackMoment; snacks: Snack[] }[] }[] {
  return Array.from({ length: DIARY_DAYS }, (_, index) => addDays(diary.start, index)).flatMap((day) => {
    const moments = SNACK_MOMENTS.map((moment) => ({ moment, snacks: diary.snacks.filter((snack) => snack.day === day && snack.moment === moment) })).filter(({ snacks }) => snacks.length);
    return moments.length ? [{ day, moments }] : [];
  });
}

/** Two phones filled the same diary: together. Two different ones: the later stays. */
export function mergeSnackDiaries(mine: SnackDiary | null, theirs: SnackDiary | null): SnackDiary | null {
  if (!mine || !theirs) return mine ?? theirs;
  if (mine.start > diaryEnd(theirs)) return mine;
  if (theirs.start > diaryEnd(mine)) return theirs;
  const start = mine.start < theirs.start ? mine.start : theirs.start;
  return normalizeSnackDiary({ start, snacks: [...mine.snacks, ...theirs.snacks.filter((snack) => !mine.snacks.some((known) => known.id === snack.id))] });
}
