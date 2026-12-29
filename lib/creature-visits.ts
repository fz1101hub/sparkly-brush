import { isBrushlingId, type BrushlingId } from "@/lib/brushlings";
import { addDays, dayDifference, isCalendarDay } from "@/lib/day-progress";
import { cleanCreatureName } from "@/lib/creature-name";
import { foldText } from "@/lib/settings-search";
import { encodeCode, findCode } from "@/lib/share-code";

/**
 * «La creatura va in visita»: a message with the creature, a small present and a greeting chosen
 * from a list. Pasted by a friend, the creature stays in their village for three days and the
 * present remains. The child's name is never in it, and the only free words are the creature's name.
 */
export const VISIT_GIFTS = ["balloon", "kite", "shell", "strawberry", "socks", "star", "puzzle", "crayon", "flower", "bell", "ball", "book"] as const;
export type VisitGift = (typeof VISIT_GIFTS)[number];
export const GIFT_EMOJI: Record<VisitGift, string> = {
  balloon: "🎈", kite: "🪁", shell: "🐚", strawberry: "🍓", socks: "🧦", star: "⭐", puzzle: "🧩", crayon: "🖍️", flower: "🌼", bell: "🔔", ball: "⚽", book: "📖",
};
export const VISIT_GREETINGS = ["play", "gift", "brush", "story"] as const;
export type VisitGreeting = (typeof VISIT_GREETINGS)[number];

type Traveller = { creature: BrushlingId; stage: number; name: string; gift: VisitGift; greeting: VisitGreeting };
export type SentVisit = Traveller & { id: string; sentOn: string };
export type CreatureVisit = Traveller & { id: string; arrivedOn: string };

const PREFIX = "SBV1-";
const ID = /^[a-z0-9-]{1,40}$/;
export const VISIT_DAYS = 3;
/** An invitation forgotten in the chat for longer is asked again. */
export const VISIT_CODE_DAYS = 30;
export const MAX_VISITS = 60;
const MAX_SENT = 40;
const LAST_STAGE = 2;

function cleanTraveller(value: Partial<Traveller>): Traveller | null {
  const name = typeof value.name === "string" ? cleanCreatureName(value.name) : "";
  if (typeof value.creature !== "string" || !isBrushlingId(value.creature) || !name || !Number.isInteger(value.stage) || value.stage! < 0 || value.stage! > LAST_STAGE) return null;
  if (!VISIT_GIFTS.includes(value.gift as VisitGift) || !VISIT_GREETINGS.includes(value.greeting as VisitGreeting)) return null;
  return { creature: value.creature, stage: value.stage!, name, gift: value.gift!, greeting: value.greeting! };
}

/** A creature called like the child, or with the child's name inside, travels with its first name. */
export function travelName(given: string | undefined, childName: string, own: string): string {
  const child = foldText(childName.trim());
  return given && !(child && foldText(given).includes(child)) ? given : own;
}

export function visitCode({ id, creature, stage, name, gift, greeting, sentOn }: SentVisit): string {
  return encodeCode(PREFIX, [id, creature, stage, encodeURIComponent(name), gift, greeting, sentOn].join("|"));
}

export type VisitProblem = "missing" | "broken" | "old" | "known" | "mine";
export type ReadVisit = { visit: SentVisit } | { problem: VisitProblem };

/** `message`: all the text of the message, with the code somewhere inside. */
export function readVisitMessage(message: string, today: string, visits: readonly CreatureVisit[], sent: readonly string[]): ReadVisit {
  const code = findCode(PREFIX, message);
  if ("problem" in code) return code;
  const [id, creature, stage, name, gift, greeting, sentOn, ...more] = code.text.split("|");
  if (more.length || !ID.test(id) || !isCalendarDay(sentOn ?? "")) return { problem: "broken" };
  let traveller: Traveller | null = null;
  try {
    traveller = cleanTraveller({ creature: creature as BrushlingId, stage: Number(stage), name: decodeURIComponent(name), gift: gift as VisitGift, greeting: greeting as VisitGreeting });
  } catch {
    // A name that is not text: the same as a damaged code.
  }
  const age = dayDifference(sentOn, today);
  if (!traveller || age < -1) return { problem: "broken" };
  if (sent.includes(id)) return { problem: "mine" };
  if (visits.some((visit) => visit.id === id)) return { problem: "known" };
  if (age > VISIT_CODE_DAYS) return { problem: "old" };
  return { visit: { ...traveller, id, sentOn } };
}

export function normalizeVisits(value: unknown): CreatureVisit[] {
  if (!Array.isArray(value)) return [];
  const visits = (value as (Partial<CreatureVisit> | null)[]).flatMap((item): CreatureVisit[] => {
    const traveller = item && typeof item === "object" ? cleanTraveller(item) : null;
    if (!traveller || typeof item!.id !== "string" || !ID.test(item!.id) || typeof item!.arrivedOn !== "string" || !isCalendarDay(item!.arrivedOn)) return [];
    return [{ ...traveller, id: item!.id, arrivedOn: item!.arrivedOn }];
  });
  return [...new Map(visits.map((visit) => [visit.id, visit])).values()].sort((first, second) => first.arrivedOn.localeCompare(second.arrivedOn)).slice(-MAX_VISITS);
}

export const normalizeSentVisits = (value: unknown): string[] =>
  (Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === "string" && ID.test(id)))].slice(-MAX_SENT) : []);

export const lastDayOf = (visit: CreatureVisit) => addDays(visit.arrivedOn, VISIT_DAYS - 1);
/** The creatures in the village today, the last to come first. */
export const visitorsOf = (visits: readonly CreatureVisit[], today: string) =>
  visits.filter((visit) => visit.arrivedOn <= today && lastDayOf(visit) >= today).reverse();

/** The presents received, once each, with how many of them. */
export function giftShelf(visits: readonly CreatureVisit[]): { gift: VisitGift; count: number }[] {
  return VISIT_GIFTS.map((gift) => ({ gift, count: visits.filter((visit) => visit.gift === gift).length })).filter(({ count }) => count > 0);
}
