import type { BrushSession } from "@/lib/brush-types";
import { isBrushlingId, type BrushlingId } from "@/lib/brushlings";
import { dayDifference, isCalendarDay, localDateKey, sessionDateKey, sessionSlot } from "@/lib/day-progress";
import { cleanLine } from "@/lib/dental-notes";
import { createFamilyRecord } from "@/lib/family-record";
import { contentText } from "@/lib/learning/content";
import { encodeCode, findCode } from "@/lib/share-code";

/**
 * «Fino alla Luna insieme»: several families (cousins, friends, classmates) add up their minutes of brushing until a rocket
 * reaches the Moon. Nothing goes through a server: each family sends a message with what it knows
 * of every crew. Of a crew only the largest number counts, so a message that arrives late, twice or
 * through someone else never adds the same minutes again. Nobody wins: only the total is shown.
 */
export const MOON_KM = 384_400;
export const MOON_GOALS = [120, 240, 480, 1200] as const;
export type MoonGoal = (typeof MOON_GOALS)[number];
/** As many as the families of a class. */
export const MAX_CREWS = 30;
export const MAX_CREW_NAME = 20;
const MAX_LANDINGS = 24;
/** Morning and evening, two minutes each: brushing longer or more often takes nobody further. */
const MOMENT_SECONDS = 120;
/** For the grown-up who chooses how long the trip is. */
export const daysWith = (goal: MoonGoal, children: number) => Math.ceil((goal * 60) / (children * 2 * MOMENT_SECONDS));

/** What there is on the way, from the ground up. */
export const MOON_STOPS = [
  { id: "liftoff", km: 0, emoji: "🚀" },
  { id: "space", km: 100, emoji: "✨" },
  { id: "station", km: 400, emoji: "🛰️" },
  { id: "navigation", km: 20_200, emoji: "📡" },
  { id: "still", km: 35_786, emoji: "📺" },
  { id: "orange", km: 100_000, emoji: "🍊" },
  { id: "halfway", km: 192_200, emoji: "🎉" },
  { id: "light", km: 300_000, emoji: "💡" },
  { id: "pull", km: 346_000, emoji: "🧲" },
  { id: "moon", km: MOON_KM, emoji: "🌕" },
] as const;
export type MoonStopId = (typeof MOON_STOPS)[number]["id"];
export type MoonStopText = { title: string; text: string };
export const MOON_TEXTS = contentText((pack) => pack.moon);

/** `updatedOn`: the last day the crew's own phone counted something. */
export type Crew = { id: string; name: string; creature: BrushlingId; stage: number; seconds: number; updatedOn: string };
export type MoonTrip = {
  id: string;
  goal: MoonGoal;
  startedOn: string;
  /** From this day this family's brushings count. */
  joinedOn: string;
  /** This family's crew first. */
  crews: Crew[];
  landedOn: string | null;
};
export type MoonLanding = { id: string; day: string; crews: string[] };
/**
 * `crewId`: the same for every trip of this family, also after moving to another phone; `left`: the
 * rocket this family got off, to find its minutes again if it comes back.
 */
export type MoonTrips = { version: 1; crewId: string | null; trip: MoonTrip | null; left: Pick<MoonTrip, "id" | "joinedOn"> | null; landings: MoonLanding[] };
export const NO_MOON_TRIPS: MoonTrips = { version: 1, crewId: null, trip: null, left: null, landings: [] };

const ID = /^[a-z0-9-]{1,40}$/;
const LAST_STAGE = 2;
const isId = (value: unknown): value is string => typeof value === "string" && ID.test(value);
const isDay = (value: unknown): value is string => typeof value === "string" && isCalendarDay(value);
const isGoal = (value: unknown): value is MoonGoal => MOON_GOALS.includes(value as MoonGoal);
export const cleanCrewName = (name: unknown) => cleanLine(name, MAX_CREW_NAME);

function cleanCrew(value: unknown, goal: MoonGoal): Crew | null {
  const raw = value as Partial<Crew> | null;
  if (!raw || typeof raw !== "object" || !isId(raw.id) || typeof raw.creature !== "string" || !isBrushlingId(raw.creature) || !isDay(raw.updatedOn)) return null;
  const name = cleanCrewName(raw.name);
  if (!name || !Number.isInteger(raw.stage) || raw.stage! < 0 || raw.stage! > LAST_STAGE || !Number.isInteger(raw.seconds) || raw.seconds! < 0) return null;
  return { id: raw.id, name, creature: raw.creature, stage: raw.stage!, seconds: Math.min(goal * 60, raw.seconds!), updatedOn: raw.updatedOn };
}

/**
 * Of the same crew: the largest number, with the name and the creature of the latest message. What
 * this family is called (`own`) is decided here.
 */
function mergeCrews(mine: readonly Crew[], theirs: readonly Crew[], own: string | null): Crew[] {
  const crews = new Map(mine.map((crew) => [crew.id, crew]));
  for (const crew of theirs) {
    const known = crews.get(crew.id);
    if (!known) {
      if (crews.size < MAX_CREWS) crews.set(crew.id, crew);
      continue;
    }
    const later = crew.id !== own && (crew.updatedOn > known.updatedOn || (crew.updatedOn === known.updatedOn && crew.seconds > known.seconds));
    crews.set(crew.id, { ...(later ? crew : known), seconds: Math.max(crew.seconds, known.seconds) });
  }
  return [...crews.values()];
}

export const fuelOf = ({ crews }: Pick<MoonTrip, "crews">) => crews.reduce((sum, crew) => sum + crew.seconds, 0);
export const kmOf = (trip: Pick<MoonTrip, "crews" | "goal">) => Math.min(MOON_KM, Math.floor((fuelOf(trip) / (trip.goal * 60)) * MOON_KM));
/** The places already passed; the first one needs a first brushing. */
export const stopsReached = (trip: Pick<MoonTrip, "crews" | "goal">) => (fuelOf(trip) ? MOON_STOPS.filter((stop) => stop.km <= kmOf(trip)) : []);
export const nextStop = (trip: Pick<MoonTrip, "crews" | "goal">) => MOON_STOPS[stopsReached(trip).length] ?? null;

function cleanTrip(value: unknown): MoonTrip | null {
  const raw = value as Partial<MoonTrip> | null;
  if (!raw || typeof raw !== "object" || !isId(raw.id) || !isGoal(raw.goal) || !isDay(raw.startedOn) || !isDay(raw.joinedOn)) return null;
  const { goal } = raw;
  const crews = mergeCrews([], (Array.isArray(raw.crews) ? raw.crews : []).flatMap((crew) => cleanCrew(crew, goal) ?? []), null);
  if (!crews.length) return null;
  return { id: raw.id, goal, startedOn: raw.startedOn, joinedOn: raw.joinedOn, crews, landedOn: isDay(raw.landedOn) ? raw.landedOn : null };
}

export function normalizeMoonTrips(value: unknown): MoonTrips {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<MoonTrips>;
  const landings = new Map<string, MoonLanding>();
  for (const item of Array.isArray(raw.landings) ? raw.landings : []) {
    if (!item || !isId(item.id) || !isDay(item.day) || !Array.isArray(item.crews)) continue;
    landings.set(item.id, { id: item.id, day: item.day, crews: item.crews.map(cleanCrewName).filter(Boolean).slice(0, MAX_CREWS) });
  }
  const crewId = isId(raw.crewId) ? raw.crewId : null;
  const trip = cleanTrip(raw.trip);
  const { left } = raw;
  return {
    version: 1,
    crewId,
    // Without its own crew this phone would have nothing to count on.
    trip: trip && crewId && trip.crews.some((crew) => crew.id === crewId) ? { ...trip, crews: [...trip.crews].sort((first, second) => Number(second.id === crewId) - Number(first.id === crewId)) } : null,
    left: left && isId(left.id) && isDay(left.joinedOn) ? { id: left.id, joinedOn: left.joinedOn } : null,
    landings: [...landings.values()].sort((first, second) => first.day.localeCompare(second.day)).slice(-MAX_LANDINGS),
  };
}

export const moonTripRecord = createFamilyRecord("brushlings.moon-trip.v1", normalizeMoonTrips);

/** The day all the minutes together reach the Moon, written once. */
function landed(data: MoonTrips, today: string): MoonTrips {
  const { trip } = data;
  if (!trip || trip.landedOn || fuelOf(trip) < trip.goal * 60) return data;
  return {
    ...data,
    trip: { ...trip, landedOn: today },
    landings: [...data.landings.filter((landing) => landing.id !== trip.id), { id: trip.id, day: today, crews: trip.crews.map((crew) => crew.name) }],
  };
}

export type OwnCrew = Pick<Crew, "name" | "creature" | "stage">;
/** A trip prepared here (`invited` null) or the one of the message, from today for this family. */
export function boardTrip(data: MoonTrips, own: OwnCrew, start: { invited: MoonMessage } | { goal: MoonGoal; id: string }, newCrewId: string, today: string): MoonTrips {
  const crewId = data.crewId ?? newCrewId;
  const invited = "invited" in start ? start.invited : null;
  const mine: Crew = { ...own, name: cleanCrewName(own.name), id: crewId, seconds: 0, updatedOn: today };
  const id = invited ? invited.id : (start as { id: string }).id;
  return landed({
    ...data,
    crewId,
    trip: {
      id,
      goal: invited ? invited.goal : (start as { goal: MoonGoal }).goal,
      startedOn: invited?.startedOn ?? today,
      joinedOn: data.left?.id === id ? data.left.joinedOn : today,
      // Back on a rocket left before: the minutes given then are still on it.
      crews: mergeCrews([mine], invited?.crews ?? [], crewId),
      landedOn: null,
    },
    left: data.left?.id === id ? null : data.left,
  }, today);
}

export const leaveTrip = (data: MoonTrips): MoonTrips => ({ ...data, trip: null, left: data.trip && !data.trip.landedOn ? { id: data.trip.id, joinedOn: data.trip.joinedOn } : null });

/** This family's crew as it is now: for a new name, or for the creature of today. */
export const withOwnCrew = (data: MoonTrips, own: Partial<OwnCrew>): MoonTrips => ({
  ...data,
  trip: data.trip && { ...data.trip, crews: data.trip.crews.map((crew) => (crew.id === data.crewId ? { ...crew, ...own, name: cleanCrewName(own.name) || crew.name } : crew)) },
});

/**
 * This family's seconds since it got on, from the sessions of each child: once for the morning and
 * once for the evening, two minutes at most. Demo and interrupted brushings are not fuel.
 */
export function familySeconds(children: readonly (readonly BrushSession[])[], since: string): number {
  let total = 0;
  for (const sessions of children) {
    const moments = new Map<string, number>();
    for (const session of sessions) {
      const day = sessionDateKey(session);
      if (!session.completed || session.source === "demo" || day < since) continue;
      const moment = `${day} ${sessionSlot(session)}`;
      moments.set(moment, Math.max(moments.get(moment) ?? 0, Math.min(MOMENT_SECONDS, Math.round(session.durationSeconds))));
    }
    for (const seconds of moments.values()) total += seconds;
  }
  return total;
}

/** The trip with this family's new minutes; the same object when nothing changes. */
export function withFamilySeconds(data: MoonTrips, tripId: string, seconds: number, today: string): MoonTrips {
  const { trip, crewId } = data;
  const mine = trip?.crews.find((crew) => crew.id === crewId);
  if (!trip || !mine || trip.id !== tripId || trip.landedOn || seconds <= mine.seconds) return data;
  return landed({ ...data, trip: { ...trip, crews: trip.crews.map((crew) => (crew === mine ? { ...mine, seconds, updatedOn: today } : crew)) } }, today);
}

const PREFIX = "SBL1-";
export type MoonMessage = Pick<MoonTrip, "id" | "goal" | "startedOn" | "crews">;

/** Everything this phone knows of the trip, its own crew first. */
export function moonCode({ id, goal, startedOn, crews }: MoonMessage): string {
  const people = crews.map((crew) => [crew.id, encodeURIComponent(crew.name), crew.creature, crew.stage, crew.seconds, crew.updatedOn].join(","));
  return encodeCode(PREFIX, [id, goal, startedOn, people.join(";")].join("|"));
}

export type MoonProblem = "missing" | "broken" | "over" | "full" | "same";
/** "fuel": news for the trip under way, with who has just got on; "invite": a trip this family is not on. */
export type ReadMoon = { kind: "fuel"; km: number; joined: string[]; message: MoonMessage } | { kind: "invite"; message: MoonMessage } | { problem: MoonProblem };

function parseMoon(text: string, today: string): MoonMessage | null {
  const [id, goal, startedOn, people, ...more] = text.split("|");
  if (more.length || !isId(id) || !isGoal(Number(goal)) || !isDay(startedOn) || !people) return null;
  const crews: Crew[] = [];
  for (const person of people.split(";")) {
    const [crewId, name, creature, stage, seconds, updatedOn, ...rest] = person.split(",");
    let crew: Crew | null = null;
    try {
      crew = cleanCrew({ id: crewId, name: decodeURIComponent(name ?? ""), creature, stage: Number(stage || "x"), seconds: Number(seconds || "x"), updatedOn }, Number(goal) as MoonGoal);
    } catch {
      // A name that is not text: the same as a damaged code.
    }
    // A day still to come: tomorrow at most, for who lives further east.
    if (!crew || rest.length || dayDifference(crew.updatedOn, today) < -1) return null;
    crews.push(crew);
  }
  return crews.length <= MAX_CREWS && new Set(crews.map((crew) => crew.id)).size === crews.length ? { id, goal: Number(goal) as MoonGoal, startedOn, crews } : null;
}

/** `text`: all the text that was pasted, with the code somewhere inside. */
export function readMoonMessage(text: string, data: MoonTrips, today: string): ReadMoon {
  const code = findCode(PREFIX, text);
  if ("problem" in code) return code;
  const message = parseMoon(code.text, today);
  if (!message) return { problem: "broken" };
  const { trip, crewId } = data;
  if (trip?.id === message.id) {
    if (trip.landedOn) return { problem: "over" };
    const crews = mergeCrews(trip.crews, message.crews, crewId);
    const joined = crews.slice(trip.crews.length).map((crew) => crew.name);
    const missing = message.crews.some((crew) => !crews.some((known) => known.id === crew.id));
    const news = joined.length > 0 || crews.some((crew) => crew.seconds !== trip.crews.find((known) => known.id === crew.id)?.seconds);
    if (!news) return { problem: missing ? "full" : "same" };
    return { kind: "fuel", km: kmOf({ ...trip, crews }) - kmOf(trip), joined, message };
  }
  if (data.landings.some((landing) => landing.id === message.id) || fuelOf(message) >= message.goal * 60) return { problem: "over" };
  if (message.crews.length >= MAX_CREWS && !message.crews.some((crew) => crew.id === crewId)) return { problem: "full" };
  return { kind: "invite", message };
}

export function withMessage(data: MoonTrips, message: MoonMessage, today: string): MoonTrips {
  const { trip } = data;
  return trip?.id === message.id && !trip.landedOn ? landed({ ...data, trip: { ...trip, crews: mergeCrews(trip.crews, message.crews, data.crewId) } }, today) : data;
}

/** From a family file: the same trip is put together; of two trips the one still flying, or the one here. */
export function joinMoonTrips(mine: MoonTrips, theirs: MoonTrips, today = localDateKey(Date.now())): MoonTrips {
  const landings = [...theirs.landings, ...mine.landings];
  const [here, there] = [mine.trip, theirs.trip];
  if (here && there && here.id === there.id) {
    return landed(normalizeMoonTrips({
      ...mine,
      trip: {
        ...here,
        joinedOn: there.joinedOn < here.joinedOn ? there.joinedOn : here.joinedOn,
        crews: mergeCrews(here.crews, there.crews, mine.crewId),
        landedOn: here.landedOn ?? there.landedOn,
      },
      landings,
    }), today);
  }
  const base = there && (!here || (here.landedOn && !there.landedOn)) ? theirs : mine;
  return normalizeMoonTrips({ ...base, crewId: base.crewId ?? theirs.crewId, landings });
}
