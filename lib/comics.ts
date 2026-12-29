import { isBrushlingId, type BrushlingId } from "@/lib/brushlings";
import { isCalendarDay } from "@/lib/day-progress";
import { cleanLine } from "@/lib/dental-notes";
import { contentText } from "@/lib/learning/content";
import type { ROLE_VOICE } from "@/lib/puppet-theatre";

/**
 * «Il fumetto della creatura»: four pictures the child puts together, each with a place, one or two
 * characters with the face they make, an object and what is said. It starts from a ready joke, to
 * change at will, or from empty pictures.
 */
export const COMIC_PLACES = ["bathroom", "bedroom", "kitchen", "park", "beach", "forest", "space", "castle"] as const;
export type ComicPlace = (typeof COMIC_PLACES)[number];
export const COMIC_FACES = ["happy", "laugh", "wow", "sad", "angry", "sleepy", "scared", "wink"] as const;
export type ComicFace = (typeof COMIC_FACES)[number];
export const FACE_EMOJI: Record<ComicFace, string> = { happy: "😊", laugh: "😂", wow: "😮", sad: "😢", angry: "😠", sleepy: "😴", scared: "😨", wink: "😜" };
export const COMIC_PROPS = ["🪥", "🦷", "🍪", "⭐", "🎈", "🎁", "🚀", "👑", "🧳", "🐟", "🎵", "❤️"] as const;
export type ComicProp = (typeof COMIC_PROPS)[number];
export const DRAWN_ROLES = ["monster", "mouse", "fairy"] as const;
export type DrawnRole = (typeof DRAWN_ROLES)[number];
export type ComicSide = "left" | "right";
export const PANELS = 4;

/** `stage`: how the creature was when it was drawn; 0 for the others. */
export type ComicActor = { who: BrushlingId | DrawnRole; stage: number; face: ComicFace };
/** A ready line is shown in the language of the moment; the child's own words stay as they are. */
export type ComicWords = { ready: ComicIdea; text?: undefined } | { ready?: undefined; text: string };
export type ComicPanel = {
  place: ComicPlace;
  left: ComicActor | null;
  right: ComicActor | null;
  prop: ComicProp | null;
  /** "story": the voice of who tells it, in a box without a point. */
  speaker: ComicSide | "story";
  words: ComicWords;
};
export type Comic = { id: string; madeOn: string; title: { ready: ComicIdea } | { text: string }; panels: ComicPanel[] };

export const COMIC_IDEAS = ["rocket", "biscuit", "hiccup", "dancer", "king", "seaside"] as const;
export type ComicIdea = (typeof COMIC_IDEAS)[number];
export type ComicIdeaText = { title: string; lines: readonly [string, string, string, string] };
export const COMIC_TEXTS = contentText((pack) => pack.comics);

export const MAX_COMICS = 12;
/** Two phones put together keep the comics of both. */
const KEPT_COMICS = 2 * MAX_COMICS;
export const MAX_COMIC_TITLE = 40;
export const MAX_COMIC_WORDS = 80;

type CastRole = "hero" | "monster" | "collector";
type IdeaActor = readonly [CastRole, ComicFace] | null;
type IdeaPanel = readonly [place: ComicPlace, left: IdeaActor, right: IdeaActor, prop: ComicProp | null, speaker: ComicPanel["speaker"]];
/** Who does what in the ready jokes: the same in every language, whose files hold only the words. */
const IDEAS: Record<ComicIdea, readonly [IdeaPanel, IdeaPanel, IdeaPanel, IdeaPanel]> = {
  rocket: [
    ["bathroom", ["hero", "happy"], null, "🚀", "left"],
    ["space", ["hero", "wow"], null, "⭐", "left"],
    ["space", ["hero", "scared"], ["monster", "angry"], "🍪", "right"],
    ["bathroom", ["hero", "laugh"], ["monster", "sleepy"], "🪥", "left"],
  ],
  biscuit: [
    ["kitchen", ["hero", "sad"], null, null, "left"],
    ["kitchen", ["hero", "angry"], ["monster", "scared"], null, "left"],
    ["kitchen", ["hero", "wow"], ["monster", "wink"], "🍪", "right"],
    ["bathroom", ["hero", "laugh"], ["monster", "happy"], "🪥", "left"],
  ],
  hiccup: [
    ["park", null, ["monster", "wow"], null, "right"],
    ["park", ["hero", "happy"], ["monster", "sad"], null, "left"],
    ["castle", ["collector", "wink"], ["monster", "scared"], null, "left"],
    ["castle", ["hero", "laugh"], ["monster", "happy"], "🎈", "right"],
  ],
  dancer: [
    ["bedroom", ["hero", "wow"], null, "🦷", "left"],
    ["kitchen", ["hero", "laugh"], null, "🎵", "story"],
    ["park", ["hero", "wow"], ["monster", "scared"], "🦷", "left"],
    ["bedroom", ["hero", "sleepy"], ["collector", "happy"], "🎁", "right"],
  ],
  king: [
    ["castle", null, ["monster", "sad"], null, "right"],
    ["castle", ["hero", "wow"], ["monster", "sad"], null, "left"],
    ["castle", ["hero", "scared"], ["monster", "wink"], "👑", "right"],
    ["bathroom", ["hero", "laugh"], ["monster", "wow"], "🪥", "left"],
  ],
  seaside: [
    ["bedroom", ["hero", "happy"], null, "🧳", "left"],
    ["beach", ["hero", "wow"], null, null, "story"],
    ["beach", ["hero", "sad"], null, null, "left"],
    ["beach", ["hero", "laugh"], ["collector", "wink"], "🐟", "right"],
  ],
};

/** Who plays the parts: this child's creature as it is today, and who comes for the teeth here. */
export type ComicCast = { hero: { who: BrushlingId; stage: number }; collector: "mouse" | "fairy" };

export function comicFromIdea(idea: ComicIdea, cast: ComicCast, id: string, today: string): Comic {
  const actor = (part: IdeaActor): ComicActor | null => part && {
    ...(part[0] === "hero" ? cast.hero : { who: part[0] === "monster" ? "monster" as const : cast.collector, stage: 0 }),
    face: part[1],
  };
  return {
    id,
    madeOn: today,
    title: { ready: idea },
    panels: IDEAS[idea].map(([place, left, right, prop, speaker]) => ({ place, left: actor(left), right: actor(right), prop, speaker, words: { ready: idea } })),
  };
}

/** The creature alone in four places, with nothing said yet. */
export function emptyComic(cast: ComicCast, id: string, today: string): Comic {
  return {
    id,
    madeOn: today,
    title: { text: "" },
    panels: (["bathroom", "park", "forest", "bedroom"] as const).map((place) => ({ place, left: { ...cast.hero, face: "happy" }, right: null, prop: null, speaker: "left", words: { text: "" } })),
  };
}

/** A line of the jokes belongs to its own picture: the first ones open a story, the last ones end it. */
export const wordsOf = ({ words }: Pick<ComicPanel, "words">, index: number, texts: Record<ComicIdea, ComicIdeaText>): string =>
  (words.ready ? texts[words.ready].lines[index] : words.text);
export const titleOf = ({ title }: Comic, texts: Record<ComicIdea, ComicIdeaText>): string => ("ready" in title ? texts[title.ready].title : title.text);

export type VoiceRole = keyof typeof ROLE_VOICE | "story";
/** Who reads the words of a picture; without anyone on that side it is the story. */
export function voiceOf(panel: ComicPanel): VoiceRole {
  const actor = panel.speaker === "story" ? null : panel[panel.speaker];
  if (!actor) return "story";
  return actor.who === "monster" ? "monster" : actor.who === "mouse" || actor.who === "fairy" ? "collector" : "creature";
}
/** The balloon has a point only over someone. */
export const balloonOf = (panel: ComicPanel): ComicSide | null => (panel.speaker !== "story" && panel[panel.speaker] ? panel.speaker : null);

const LAST_STAGE = 2;
const isIdea = (value: unknown): value is ComicIdea => COMIC_IDEAS.includes(value as ComicIdea);

function cleanActor(value: unknown): ComicActor | null {
  const raw = value as Partial<ComicActor> | null;
  if (!raw || typeof raw !== "object" || typeof raw.who !== "string" || !COMIC_FACES.includes(raw.face as ComicFace)) return null;
  if (!isBrushlingId(raw.who)) return DRAWN_ROLES.includes(raw.who as DrawnRole) ? { who: raw.who as DrawnRole, stage: 0, face: raw.face! } : null;
  return { who: raw.who, stage: Number.isInteger(raw.stage) ? Math.min(LAST_STAGE, Math.max(0, raw.stage!)) : 0, face: raw.face! };
}

function cleanPanel(value: unknown): ComicPanel | null {
  const raw = value as Partial<ComicPanel> | null;
  if (!raw || typeof raw !== "object" || !COMIC_PLACES.includes(raw.place as ComicPlace)) return null;
  const words = raw.words as Partial<{ ready: unknown; text: unknown }> | null | undefined;
  return {
    place: raw.place as ComicPlace,
    left: cleanActor(raw.left),
    right: cleanActor(raw.right),
    prop: COMIC_PROPS.includes(raw.prop as ComicProp) ? (raw.prop as ComicProp) : null,
    speaker: raw.speaker === "left" || raw.speaker === "right" ? raw.speaker : "story",
    words: isIdea(words?.ready) ? { ready: words.ready } : { text: cleanLine(words?.text, MAX_COMIC_WORDS) },
  };
}

export function normalizeComics(value: unknown): Comic[] {
  if (!Array.isArray(value)) return [];
  const comics = (value as (Partial<Comic> | null)[]).flatMap((item): Comic[] => {
    if (!item || typeof item !== "object" || typeof item.id !== "string" || !item.id || item.id.length > 40 || typeof item.madeOn !== "string" || !isCalendarDay(item.madeOn)) return [];
    const panels = Array.isArray(item.panels) ? item.panels.map(cleanPanel) : [];
    if (panels.length !== PANELS || panels.includes(null)) return [];
    const title = item.title as Partial<{ ready: unknown; text: unknown }> | null | undefined;
    return [{ id: item.id, madeOn: item.madeOn, title: isIdea(title?.ready) ? { ready: title.ready } : { text: cleanLine(title?.text, MAX_COMIC_TITLE) }, panels: panels as ComicPanel[] }];
  });
  return [...new Map(comics.map((comic) => [comic.id, comic])).values()].sort((first, second) => first.madeOn.localeCompare(second.madeOn)).slice(-KEPT_COMICS);
}
