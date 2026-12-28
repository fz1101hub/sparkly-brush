import { isCalendarDay } from "@/lib/day-progress";
import { cleanLine } from "@/lib/dental-notes";
import type { Extras } from "@/lib/extras";
import { contentText } from "@/lib/learning/content";
import { shuffle } from "@/lib/learning/shuffle";
import type { SupportedLocale } from "@/lib/locale-types";

/**
 * «La caccia al tesoro»: a grown-up hides something in the house and every brushing opens a clue.
 * The ready places are all within a small child's reach from the floor: no oven, no washing
 * machine, no window, no shelf to climb.
 */
export const HUNT_PLACES = ["pillow", "shoes", "fridge", "sofa", "books", "table", "coat", "toys", "backpack", "towel", "plant", "chair"] as const;
export type HuntPlace = (typeof HUNT_PLACES)[number];
/** `where`: for the grown-up who hides; `riddle`: for the child who looks. */
export type HuntPlaceText = { where: string; riddle: string };
export const HUNT_TEXTS = contentText((pack) => pack.hunt);

export const HUNT_STEPS = [3, 4, 5, 6] as const;
export type HuntSteps = (typeof HUNT_STEPS)[number];
export const MAX_CLUE_TEXT = 140;
/** A ready place, in the language of the moment, or the grown-up's own words. */
export type HuntClue = { place: HuntPlace; text?: undefined } | { place?: undefined; text: string };
export type TreasureHunt = {
  id: string;
  startedOn: string;
  /** The brushings of the first day already done when it was prepared: they open nothing. */
  before: string[];
  clues: HuntClue[];
  /** How many clues the child opened: it never goes back. */
  opened: number;
  foundOn: string | null;
};

const MAX_BEFORE = 6;

function cleanClue(value: unknown): HuntClue | null {
  const raw = value as Partial<{ place: HuntPlace; text: string }> | null;
  if (!raw || typeof raw !== "object") return null;
  if (HUNT_PLACES.includes(raw.place as HuntPlace)) return { place: raw.place as HuntPlace };
  const text = cleanLine(raw.text, MAX_CLUE_TEXT);
  return text ? { text } : null;
}

export function normalizeHunt(value: unknown): TreasureHunt | null {
  const raw = value as Partial<TreasureHunt> | null;
  if (!raw || typeof raw !== "object" || typeof raw.id !== "string" || !raw.id || raw.id.length > 40 || typeof raw.startedOn !== "string" || !isCalendarDay(raw.startedOn)) return null;
  const clues = (Array.isArray(raw.clues) ? raw.clues : []).map(cleanClue);
  // A clue missing in the middle would send the child to the wrong place.
  if (!HUNT_STEPS.includes(clues.length as HuntSteps) || clues.includes(null)) return null;
  const opened = Number.isInteger(raw.opened) ? Math.min(clues.length, Math.max(0, raw.opened!)) : 0;
  return {
    id: raw.id,
    startedOn: raw.startedOn,
    before: Array.isArray(raw.before) ? raw.before.filter((moment): moment is string => typeof moment === "string" && moment.length <= 24).slice(0, MAX_BEFORE) : [],
    clues: clues as HuntClue[],
    opened,
    foundOn: opened === clues.length && typeof raw.foundOn === "string" && isCalendarDay(raw.foundOn) ? raw.foundOn : null,
  };
}

/** The brushings that open nothing: tomorrow those recorded without the app have another name. */
export const alreadyDone = (today: string, moments: ReadonlySet<string>, { offlineToday }: Pick<Extras, "offlineToday">): string[] =>
  [...moments, ...(offlineToday?.day === today ? [`${today} offline`] : [])];

export function huntPlaces(count: number, random: () => number = Math.random): HuntPlace[] {
  return shuffle(HUNT_PLACES, random).slice(0, count);
}

/** Another place, not one already in the hunt. */
export function nextPlace(clues: readonly HuntClue[], current: HuntPlace | undefined): HuntPlace {
  const used = new Set(clues.map((clue) => clue.place));
  const from = current ? HUNT_PLACES.indexOf(current) + 1 : 0;
  return [...HUNT_PLACES.slice(from), ...HUNT_PLACES.slice(0, from)].find((place) => !used.has(place)) ?? HUNT_PLACES[0];
}

/** How many clues can be read now, the ones already opened included. */
export function cluesEarned(hunt: TreasureHunt, moments: ReadonlySet<string>): number {
  const before = new Set(hunt.before);
  return Math.min(hunt.clues.length, Math.max(hunt.opened, [...moments].filter((moment) => !before.has(moment)).length));
}

export const clueText = (clue: HuntClue, locale: SupportedLocale) => clue.text ?? HUNT_TEXTS[locale][clue.place!].riddle;
export const clueWhere = (clue: HuntClue, locale: SupportedLocale) => clue.text ?? HUNT_TEXTS[locale][clue.place!].where;

/** The same hunt on two phones goes on from the further point; of two, the one still to finish. */
export function mergeHunts(mine: TreasureHunt | null, theirs: TreasureHunt | null): TreasureHunt | null {
  if (!mine || !theirs) return mine ?? theirs;
  if (mine.id === theirs.id) return { ...mine, opened: Math.max(mine.opened, theirs.opened), foundOn: mine.foundOn ?? theirs.foundOn };
  return mine.foundOn && !theirs.foundOn ? theirs : mine;
}
