import type { BrushSession } from "@/lib/brush-types";
import { sessionDateKey, sessionSlot } from "@/lib/day-progress";
import { ZONES } from "@/lib/session-companions";

/**
 * «La banda dello spazzolino»: every zone brings in an instrument and at the end the whole band
 * plays. New instruments join after some brushings with the band. The music is made by the app
 * (`band-sound.ts`), all in the same key and on the same chords, so that any of them play together.
 */
export const INSTRUMENTS = ["toothbrush", "drum", "guitar", "piano", "coconuts", "bass", "bird", "bell", "trumpet", "accordion"] as const;
export type InstrumentId = (typeof INSTRUMENTS)[number];
/** Only pictures that phones a few years old have too: no maracas and no flute. */
export const INSTRUMENT_EMOJI: Record<InstrumentId, string> = {
  toothbrush: "🪥", drum: "🥁", guitar: "🎸", piano: "🎹", coconuts: "🥥", bass: "🎻", bird: "🐦", bell: "🔔", trumpet: "🎺", accordion: "🪗",
};
/** How many brushings with the band before each one joins. */
export const JOINS_AFTER: Record<InstrumentId, number> = {
  toothbrush: 0, drum: 0, guitar: 0, piano: 0, coconuts: 3, bass: 7, bird: 12, bell: 18, trumpet: 25, accordion: 33,
};

export type BrushBand = {
  /** When it was switched on (epoch milliseconds); null while it is off. */
  since: number | null;
  /** Who comes in at each zone, in this order; the empty places are filled by the others. */
  players: InstrumentId[];
  /** The brushings done with the band, once for each moment of the day. */
  plays: string[];
};
export const DEFAULT_BAND: BrushBand = { since: null, players: [], plays: [] };
const MAX_PLAYS = 60;
const MOMENT = /^\d{4}-\d{2}-\d{2} (?:morning|evening|none)$/;

export function normalizeBand(value: unknown): BrushBand {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<BrushBand>;
  const plays = Array.isArray(raw.plays) ? raw.plays.filter((moment): moment is string => typeof moment === "string" && MOMENT.test(moment)) : [];
  return {
    since: typeof raw.since === "number" && Number.isFinite(raw.since) && raw.since >= 0 ? raw.since : null,
    players: (Array.isArray(raw.players) ? [...new Set(raw.players)] : []).filter((id): id is InstrumentId => INSTRUMENTS.includes(id)).slice(0, ZONES),
    // The first ones are enough: after the last instrument the number does not matter.
    plays: [...new Set(plays)].sort().slice(0, MAX_PLAYS),
  };
}

export const instrumentsOf = (plays: number): InstrumentId[] => INSTRUMENTS.filter((id) => JOINS_AFTER[id] <= plays);
export const nextInstrument = (plays: number): InstrumentId | null => INSTRUMENTS.find((id) => JOINS_AFTER[id] > plays) ?? null;
/** The one that joined with the last brushing. */
export const newInstrument = (plays: number): InstrumentId | null => INSTRUMENTS.find((id) => JOINS_AFTER[id] > 0 && JOINS_AFTER[id] === plays) ?? null;

/** Always one for each zone: the chosen ones first. */
export function bandPlayers({ players, plays }: BrushBand): InstrumentId[] {
  const owned = instrumentsOf(plays.length);
  return [...new Set([...players.filter((id) => owned.includes(id)), ...owned])].slice(0, ZONES);
}

/** Tapped: it takes the place of the one that has been there the longest, or leaves its own. */
export function withPlayer(band: BrushBand, id: InstrumentId): BrushBand {
  const now = bandPlayers(band);
  if (!instrumentsOf(band.plays.length).includes(id)) return band;
  return { ...band, players: now.includes(id) ? [...now.filter((player) => player !== id), id] : [...now.slice(1), id] };
}

/** The band with the brushings done since it was switched on; null when nothing changes. */
export function bandAfter(band: BrushBand, history: readonly BrushSession[]): BrushBand | null {
  const { since } = band;
  if (since === null || band.plays.length >= MAX_PLAYS) return null;
  const played = history
    .filter((session) => session.completed && session.source !== "demo" && session.timeConfidence !== "approximate" && session.startedAt >= since)
    .map((session) => `${sessionDateKey(session)} ${sessionSlot(session)}`)
    .filter((moment) => !band.plays.includes(moment));
  return played.length ? { ...band, plays: [...new Set([...band.plays, ...played])].sort().slice(0, MAX_PLAYS) } : null;
}

/** How many are playing: one more at each zone. */
export const playingAt = (elapsed: number, target: number): number => (target > 0 ? Math.min(ZONES, Math.floor((elapsed * ZONES) / target) + 1) : 1);

export const mergeBands = (mine: BrushBand, theirs: BrushBand): BrushBand =>
  ({ ...mine, players: mine.players.length ? mine.players : theirs.players, plays: [...new Set([...mine.plays, ...theirs.plays])].sort().slice(0, MAX_PLAYS) });
