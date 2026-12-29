import { contentText } from "@/lib/learning/content";
import { shuffle } from "@/lib/learning/shuffle";

/**
 * «La creatura fa i capricci»: this time it is the creature that does not want to brush, and the
 * child finds the words to convince it. No answer is a mistake: some just work better.
 */
export const EXCUSES = ["tired", "boring", "taste", "yesterday", "playing", "nobody"] as const;
export type ExcuseId = (typeof EXCUSES)[number];
/** `good`: two ways that work; `weak`: one that does not convince; `thanks`: the creature gives in. */
export type TantrumLines = { excuse: string; good: readonly [string, string]; weak: string; thanks: string };
export const TANTRUM = contentText((pack) => pack.tantrum);
export const TANTRUM_ROUNDS = 3;

export type Reply = "good0" | "good1" | "weak";
export type TantrumRound = { id: ExcuseId; replies: Reply[] };

export function replyText(lines: TantrumLines, reply: Reply): string {
  return reply === "weak" ? lines.weak : lines.good[reply === "good0" ? 0 : 1];
}

export function tantrumRounds(random: () => number = Math.random): TantrumRound[] {
  return shuffle(EXCUSES, random).slice(0, TANTRUM_ROUNDS).map((id) => ({
    id,
    replies: shuffle<Reply>(["good0", "good1", "weak"], random),
  }));
}
