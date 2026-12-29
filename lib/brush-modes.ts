import { ZONES } from "@/lib/session-companions";

/**
 * The «special brushings»: a commentator for the voice, one day a month with the zones in the
 * opposite order and, in the evening, a dark sky in place of the usual screen. They change what is
 * said and shown, never how long a brushing is or what it is worth.
 */
export const COMMENTATORS = ["sport", "pirate", "robot", "nature"] as const;
export type CommentatorId = (typeof COMMENTATORS)[number];
export const COMMENTATOR_EMOJI: Record<CommentatorId, string> = { sport: "🎙️", pirate: "🏴‍☠️", robot: "🤖", nature: "🌿" };
export const COMMENTATOR_VOICE: Record<CommentatorId, { pitch: number; rate: number }> = {
  sport: { pitch: 1.15, rate: 1.1 },
  pirate: { pitch: 0.7, rate: 0.9 },
  robot: { pitch: 0.5, rate: 0.95 },
  nature: { pitch: 0.9, rate: 0.8 },
};

/** `zones`: said when the second, third and last zone begin; `asides`: half-way through a zone. */
export type CommentaryLines = { start: string; zones: readonly [string, string, string]; asides: readonly string[]; end: string };
export type CommentaryCue = { line: "start" } | { line: "zone"; step: number } | { line: "aside"; step: number };

/** Under this a remark would still be going on when the next zone is announced. */
const SHORTEST_ZONE_WITH_ASIDES = 20;

export function commentaryCue(previousElapsed: number, elapsed: number, targetSeconds: number): CommentaryCue | null {
  if (elapsed <= previousElapsed) return null;
  const zone = targetSeconds / ZONES;
  if (previousElapsed === 0) return elapsed < zone ? { line: "start" } : null;
  const crossed = (moment: number) => previousElapsed < moment && elapsed >= moment;
  for (let step = ZONES - 1; step >= 0; step -= 1) {
    if (step > 0 && crossed(step * zone)) return { line: "zone", step };
    if (zone >= SHORTEST_ZONE_WITH_ASIDES && crossed((step + 0.5) * zone)) return { line: "aside", step };
  }
  return null;
}

/** `seed`: another one at each brushing, so that the remarks change. */
export function commentaryLine(lines: CommentaryLines, cue: CommentaryCue, seed: number): string {
  if (cue.line === "start") return lines.start;
  return cue.line === "zone" ? lines.zones[cue.step - 1] : lines.asides[(seed + cue.step) % lines.asides.length];
}

/** One day a month, from the 5th to the 27th, the same for the whole family. */
export function isBackwardsDay(day: string): boolean {
  const [year, month, date] = day.split("-").map(Number);
  return date === 5 + (((year * 12 + month) * 7) % 23);
}

/** The zone to brush at each step of the brushing: from the last to the first on a backwards day. */
export const zoneAt = (step: number, backwards: boolean) => (backwards ? ZONES - 1 - step : step);

export const reverseText = (text: string) => [...text].reverse().join("");

/** Every zone has its constellation: the stars light up one by one while that zone is brushed. */
export function starsLit(elapsedSeconds: number, targetSeconds: number, step: number, stars: number): number {
  const zone = targetSeconds / ZONES;
  const into = elapsedSeconds - step * zone;
  if (into <= 0) return 0;
  return into >= zone ? stars : Math.min(stars - 1, Math.floor((into / zone) * stars));
}

export type Constellation = { id: "bear" | "cassiopeia" | "swan" | "orion"; stars: readonly (readonly [number, number])[]; lines: readonly (readonly [number, number])[] };
/** In a square of 100: drawn from the real shapes, simplified. */
export const CONSTELLATIONS: readonly Constellation[] = [
  {
    id: "bear",
    stars: [[8, 30], [25, 26], [38, 36], [52, 46], [58, 68], [84, 72], [88, 48]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
  },
  { id: "cassiopeia", stars: [[10, 34], [30, 62], [50, 42], [70, 70], [90, 36]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { id: "swan", stars: [[50, 10], [50, 34], [22, 24], [78, 46], [50, 60], [50, 88]], lines: [[0, 1], [1, 4], [4, 5], [2, 1], [1, 3]] },
  {
    id: "orion",
    stars: [[30, 14], [70, 18], [42, 48], [50, 50], [58, 52], [28, 86], [72, 84]],
    lines: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]],
  },
];
