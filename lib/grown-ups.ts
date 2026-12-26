import AsyncStorage from "@react-native-async-storage/async-storage";

import type { BrushSession } from "@/lib/brush-types";
import { localDateKey } from "@/lib/day-progress";
import { MAX_PROFILE_NAME_LENGTH } from "@/lib/family-profiles";
import { forgivingStreak } from "@/lib/forgiving-streak";
import { challengeOfWeek, type ChallengeId } from "@/lib/weekly";

/**
 * The grown-ups of the family: their own brushings, timed alone, next to the child («Spazzoliamo
 * insieme») or with everyone. One record for the whole family, on this phone and in the family
 * backup. A grown-up has no creature, coins or handle: only a history and a part in the challenges.
 */
export const GROWN_UPS_KEY = "brushlings.grown-ups.v1";
export const MAX_GROWN_UPS = 4;
/** Two brushings a day for one grown-up over almost three years. */
export const MAX_GROWN_UP_SESSIONS = 2_000;
export const GROWN_UP_TARGET_SECONDS = 120;
/** As far back as the children's recent history: older weeks of the boss are never reopened. */
const BOSS_HISTORY_MS = 60 * 86_400_000;

export type GrownUp = { id: string; name: string; createdAt: number };
/** `boss`: it counts against the family's weekly boss, as chosen when it was recorded. */
export type GrownUpSession = { id: string; person: string; startedAt: number; seconds: number; boss: boolean };
export type GrownUps = {
  version: 1;
  people: GrownUp[];
  sessions: GrownUpSession[];
  /** Who brushes next to the child when «Spazzoliamo insieme» is on. */
  companion: string | null;
  joinBoss: boolean;
};

export const NO_GROWN_UPS: GrownUps = { version: 1, people: [], sessions: [], companion: null, joinBoss: true };

const cleanName = (name: string) => [...name.trim().replace(/\s+/g, " ")].slice(0, MAX_PROFILE_NAME_LENGTH).join("").trim();

export function normalizeGrownUps(raw: unknown): GrownUps {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<GrownUps>;
  const people = new Map<string, GrownUp>();
  for (const item of Array.isArray(value.people) ? value.people : []) {
    if (item && typeof item.id === "string" && /^[a-z0-9-]{1,64}$/.test(item.id) && typeof item.name === "string" && cleanName(item.name) && people.size < MAX_GROWN_UPS) {
      people.set(item.id, { id: item.id, name: cleanName(item.name), createdAt: Number.isFinite(item.createdAt) ? item.createdAt : 0 });
    }
  }
  const sessions = new Map<string, GrownUpSession>();
  for (const item of Array.isArray(value.sessions) ? value.sessions : []) {
    if (item && typeof item.id === "string" && item.id.length <= 100 && people.has(item.person)
      && Number.isFinite(item.startedAt) && item.startedAt > 0
      && Number.isFinite(item.seconds) && item.seconds > 0 && item.seconds <= 3_600) {
      sessions.set(item.id, { id: item.id, person: item.person, startedAt: item.startedAt, seconds: Math.round(item.seconds), boss: item.boss === true });
    }
  }
  return {
    version: 1,
    people: [...people.values()],
    sessions: [...sessions.values()].sort((first, second) => first.startedAt - second.startedAt).slice(-MAX_GROWN_UP_SESSIONS),
    companion: typeof value.companion === "string" && people.has(value.companion) ? value.companion : null,
    joinBoss: value.joinBoss !== false,
  };
}

/** null when the name is empty, already used or the family has no more room. */
export function withGrownUp(data: GrownUps, name: string, now: number, random: () => number = Math.random): GrownUps | null {
  const clean = cleanName(name);
  const known = data.people.some((person) => person.name.toLocaleLowerCase() === clean.toLocaleLowerCase());
  if (!clean || known || data.people.length >= MAX_GROWN_UPS) return null;
  const id = `adult-${now.toString(36)}-${random().toString(36).slice(2, 8)}`;
  return { ...data, people: [...data.people, { id, name: clean, createdAt: now }] };
}

/** The person goes with all their brushings. */
export function withoutGrownUp(data: GrownUps, id: string): GrownUps {
  return normalizeGrownUps({
    ...data,
    people: data.people.filter((person) => person.id !== id),
    sessions: data.sessions.filter((session) => session.person !== id),
  });
}

/** The same start and person are the same brushing: recording it again changes nothing. */
export function withBrushing(data: GrownUps, person: string, startedAt: number, seconds: number): GrownUps {
  const id = `${startedAt}-${person}`;
  if (data.sessions.some((session) => session.id === id)) return data;
  return { ...data, sessions: [...data.sessions, { id, person, startedAt, seconds, boss: data.joinBoss }] };
}

/** Who brushes next to the child: the one chosen, or the only one there is. */
export function companionOf(data: GrownUps): GrownUp | null {
  return data.people.find((person) => person.id === data.companion) ?? (data.people.length === 1 ? data.people[0] : null);
}

const asBrushSession = (session: GrownUpSession): BrushSession => ({
  id: session.id,
  startedAt: session.startedAt,
  timeConfidence: "exact",
  rewardPolicy: "completed-only",
  durationSeconds: session.seconds,
  targetSeconds: GROWN_UP_TARGET_SECONDS,
  completed: true,
  source: "manual",
});

/** One person's brushings, newest first, in the shape the weekly challenges read. */
export function historyOf(data: GrownUps, person: string): BrushSession[] {
  return data.sessions.filter((session) => session.person === person).map(asBrushSession).reverse();
}

export function bossHistories(data: GrownUps, now: number): { id: string; name: string; history: BrushSession[] }[] {
  return data.people.map(({ id, name }) => ({
    id,
    name,
    history: data.sessions
      .filter((session) => session.person === id && session.boss && session.startedAt >= now - BOSS_HISTORY_MS)
      .map(asBrushSession),
  }));
}

/** The same forgiving streak the children have. */
export function streakOf(history: readonly BrushSession[], now: number): number {
  return forgivingStreak(new Set(history.map((session) => localDateKey(session.startedAt))), new Set(), now).days;
}

/** The family's challenge of the week; the «passo extra» is only the children's, days replace it. */
export function grownUpChallenge(weekStart: number): ChallengeId {
  const id = challengeOfWeek(weekStart);
  return id === "extra" ? "days" : id;
}

/** After a family restore: the people and brushings of the file join the ones on this phone. */
export function mergeGrownUps(current: GrownUps, restored: GrownUps): GrownUps {
  return normalizeGrownUps({
    ...current,
    people: [...restored.people, ...current.people.filter((person) => !restored.people.some((item) => item.id === person.id))],
    sessions: [...current.sessions, ...restored.sessions],
    companion: current.companion ?? restored.companion,
    joinBoss: current.people.length ? current.joinBoss : restored.joinBoss,
  });
}

let writes: Promise<unknown> = Promise.resolve();

async function read(): Promise<GrownUps> {
  const raw = await AsyncStorage.getItem(GROWN_UPS_KEY);
  if (!raw) return NO_GROWN_UPS;
  try {
    return normalizeGrownUps(JSON.parse(raw));
  } catch {
    return NO_GROWN_UPS;
  }
}

/** After any change still being saved, for example by the screens of the child just left. */
export function loadGrownUps(): Promise<GrownUps> {
  return writes.catch(() => undefined).then(read);
}

/** One change at a time, on what is saved now. */
export function changeGrownUps(change: (previous: GrownUps) => GrownUps): Promise<GrownUps> {
  const operation = writes.catch(() => undefined).then(async () => {
    const next = normalizeGrownUps(change(await read()));
    await AsyncStorage.setItem(GROWN_UPS_KEY, JSON.stringify(next));
    return next;
  });
  writes = operation;
  return operation;
}
