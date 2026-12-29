import { addDays, dayDifference, isCalendarDay } from "@/lib/day-progress";
import type { Extras } from "@/lib/extras";
import type { RoutineMoment } from "@/lib/reminder-plan";

/**
 * «Stasera no»: for two weeks a grown-up taps why a brushing was skipped, then the app says what
 * comes back most and proposes one thing to try. Off until it is started: without it nothing in the
 * app points at a missed brushing.
 */
export const SKIP_REASONS = ["tired", "taste", "rush", "play", "hurts", "away"] as const;
export type SkipReason = (typeof SKIP_REASONS)[number];
export const REASON_EMOJI: Record<SkipReason, string> = { tired: "😴", taste: "👅", rush: "⏰", play: "🧸", hurts: "🤕", away: "🎒" };
export type SkippedBrushing = { day: string; moment: RoutineMoment };
export type SkipDiary = { start: string; reasons: (SkippedBrushing & { reason: SkipReason })[] };

export const SKIP_DAYS = 14;
/** Fewer than these for the same reason are not a habit. */
export const SKIP_PATTERN = 3;
const MOMENTS: readonly RoutineMoment[] = ["morning", "evening"];
/** From noon on the morning brushing is not coming any more. */
const MORNING_OVER = 12;

export const skipEnd = (diary: SkipDiary) => addDays(diary.start, SKIP_DAYS - 1);
const sameBrushing = (first: SkippedBrushing, second: SkippedBrushing) => first.day === second.day && first.moment === second.moment;

export function normalizeSkipDiary(value: unknown): SkipDiary | null {
  const raw = value as Partial<SkipDiary> | null;
  if (!raw || typeof raw !== "object" || typeof raw.start !== "string" || !isCalendarDay(raw.start)) return null;
  const end = addDays(raw.start, SKIP_DAYS - 1);
  const reasons = (Array.isArray(raw.reasons) ? raw.reasons : []).filter((item): item is SkipDiary["reasons"][number] => Boolean(item)
    && typeof item.day === "string" && isCalendarDay(item.day) && item.day >= raw.start! && item.day <= end
    && MOMENTS.includes(item.moment) && SKIP_REASONS.includes(item.reason));
  return { start: raw.start, reasons: [...new Map(reasons.map(({ day, moment, reason }) => [`${day} ${moment}`, { day, moment, reason }])).values()] };
}

/**
 * Some days after the end the app no longer remembers every brushing of those two weeks (only the
 * latest ones are kept): from then on only what was written down counts, or done ones would look skipped.
 */
const SETTLED_AFTER_DAYS = 10;
export const skipSettled = (diary: SkipDiary, today: string) => dayDifference(skipEnd(diary), today) > SETTLED_AFTER_DAYS;

/**
 * The brushings of the diary's days that are over and were not done, the latest first. Days ill or
 * on holiday are left out, and so are the past days with a brushing recorded without the phone:
 * nobody knows which of the two it was. A brushing after noon stands for the morning's.
 */
export function skippedBrushings(diary: SkipDiary, done: ReadonlySet<string>, protectedDays: Extras["protectedDays"], today: string, hour: number): SkippedBrushing[] {
  if (skipSettled(diary, today)) {
    const key = ({ day, moment }: SkippedBrushing) => `${day} ${moment === "evening" ? 1 : 0}`;
    return diary.reasons.map(({ day, moment }) => ({ day, moment })).sort((first, second) => key(second).localeCompare(key(first)));
  }
  const excused = new Set(protectedDays.filter((item) => item.reason !== "offline" || item.day !== today).map((item) => item.day));
  const last = Math.min(SKIP_DAYS - 1, dayDifference(diary.start, today));
  const skipped: SkippedBrushing[] = [];
  for (let index = last; index >= 0; index -= 1) {
    const day = addDays(diary.start, index);
    if (excused.has(day)) continue;
    if (day < today && !done.has(`${day} evening`)) skipped.push({ day, moment: "evening" });
    // The diary starts during its first day: that morning was before.
    if (index > 0 && (day < today || hour >= MORNING_OVER) && !done.has(`${day} morning`) && !done.has(`${day} none`)) skipped.push({ day, moment: "morning" });
  }
  return skipped;
}

export const reasonOf = (diary: SkipDiary, skipped: SkippedBrushing): SkipReason | null => diary.reasons.find((item) => sameBrushing(item, skipped))?.reason ?? null;

/** Tapping the same reason again takes it away. */
export function withReason(diary: SkipDiary, skipped: SkippedBrushing, reason: SkipReason): SkipDiary {
  const others = diary.reasons.filter((item) => !sameBrushing(item, skipped));
  return { ...diary, reasons: reasonOf(diary, skipped) === reason ? others : [...others, { day: skipped.day, moment: skipped.moment, reason }] };
}

export type SkipSummary = {
  /** Every reason given at least once, the most frequent first; of two alike, the more recent. */
  counts: { reason: SkipReason; count: number }[];
  /** The one to work on, when it came back often enough. */
  main: SkipReason | null;
};

/** `skipped`: a brushing that arrived later from the toothbrush is not counted any more. */
export function skipSummary(diary: SkipDiary, skipped: readonly SkippedBrushing[]): SkipSummary {
  const given = diary.reasons.filter((item) => skipped.some((other) => sameBrushing(item, other)));
  const latest = (reason: SkipReason) => given.filter((item) => item.reason === reason).reduce((day, item) => (item.day > day ? item.day : day), "");
  const counts = SKIP_REASONS
    .map((reason) => ({ reason, count: given.filter((item) => item.reason === reason).length }))
    .filter(({ count }) => count > 0)
    .sort((first, second) => second.count - first.count || latest(second.reason).localeCompare(latest(first.reason)));
  return { counts, main: counts.length && counts[0].count >= SKIP_PATTERN ? counts[0].reason : null };
}

export const skipOver = (diary: SkipDiary, today: string) => today > skipEnd(diary);
/** On Today for a few days only: whoever does not open it is not chased. */
const RESULT_SHOWN_DAYS = 3;
export const skipJustOver = (diary: SkipDiary, today: string) => skipOver(diary, today) && dayDifference(skipEnd(diary), today) <= RESULT_SHOWN_DAYS;

/** Two phones kept the same diary: together. Two different ones: the later stays. */
export function mergeSkipDiaries(mine: SkipDiary | null, theirs: SkipDiary | null): SkipDiary | null {
  if (!mine || !theirs) return mine ?? theirs;
  if (mine.start !== theirs.start) return mine.start > theirs.start ? mine : theirs;
  return { ...mine, reasons: [...mine.reasons, ...theirs.reasons.filter((item) => !mine.reasons.some((known) => sameBrushing(known, item)))] };
}
