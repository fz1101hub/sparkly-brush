import { addDays, dayDifference } from "@/lib/day-progress";
import { contentText } from "@/lib/learning/content";

/**
 * «L'indovinello a due tempi»: the question is there all day, the answer opens with the evening
 * brushing. One a day, in this order, then from the beginning again. A skipped evening does not
 * lose the answer: it opens the day after, with the first brushing.
 */
export const RIDDLES = [
  "comb", "shadow", "snowman", "towel", "echo", "zebra", "stairs", "toothbrush", "rainbow", "hole", "umbrella",
  "book", "candle", "snail", "name", "sponge", "moon", "footprints", "toothpaste", "mirror", "egg",
] as const;
export type RiddleId = (typeof RIDDLES)[number];
export type RiddleText = { question: string; answer: string };
export const RIDDLE_TEXTS = contentText((pack) => pack.riddles);

const FIRST_DAY = "2026-01-01";

export function riddleOf(day: string): RiddleId {
  const index = dayDifference(FIRST_DAY, day) % RIDDLES.length;
  return RIDDLES[(index + RIDDLES.length) % RIDDLES.length];
}

export type DayRiddle = { day: string; id: RiddleId; open: boolean };

/** `moments`: the brushings from yesterday on (`brushingMoments`). */
export function dayRiddles(today: string, moments: ReadonlySet<string>): { today: DayRiddle; yesterday: DayRiddle } {
  const before = addDays(today, -1);
  const since = [...moments];
  return {
    today: { day: today, id: riddleOf(today), open: moments.has(`${today} evening`) },
    yesterday: {
      day: before,
      id: riddleOf(before),
      open: moments.has(`${before} evening`) || moments.has(`${before} offline`) || since.some((moment) => moment.startsWith(today)),
    },
  };
}
