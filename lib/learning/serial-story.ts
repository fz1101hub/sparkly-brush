import { contentText } from "@/lib/learning/content";
import type { SupportedLocale } from "@/lib/locale-types";

/**
 * «Storie a puntate» (voce 7): one episode per brushing, in four parts, one for each zone of the
 * mouth, read with the phone's voice and ending with a small suspense. A season has 14 episodes;
 * an episode is marked heard only when the session is completed, so a missed one comes back.
 */
export type EpisodeText = { title: string; parts: readonly [string, string, string, string] };
export type Episode = Record<SupportedLocale, EpisodeText>;
export type SeasonTexts = { title: string; episodes: readonly EpisodeText[] };

export const SEASON_COUNT = 2;
export const SEASON_LENGTH = 14;

export const SEASON_TITLES: readonly Record<SupportedLocale, string>[] = Array.from({ length: SEASON_COUNT }, (_, season) =>
  contentText((pack) => pack.seasons[season].title));

/** Every season in a row: a child who has heard the first goes on with the second. */
export const EPISODES: readonly Episode[] = Array.from({ length: SEASON_COUNT * SEASON_LENGTH }, (_, index) =>
  contentText((pack) => pack.seasons[Math.floor(index / SEASON_LENGTH)].episodes[index % SEASON_LENGTH]));

/** The place of an episode as the family reads it: season and number inside the season. */
export function episodePlace(index: number): { season: number; episode: number } {
  return { season: Math.floor(index / SEASON_LENGTH), episode: (index % SEASON_LENGTH) + 1 };
}

/** The next episode to hear: the first not heard yet, so a missed one comes back; then they all restart. */
export function nextEpisode(heard: readonly number[]): number {
  const index = EPISODES.findIndex((_, episode) => !heard.includes(episode));
  return index === -1 ? 0 : index;
}

/** The episodes heard once this one is over; the first after the last season starts again. */
export function heardAfter(heard: readonly number[], played: number): number[] {
  const kept = heard.length >= EPISODES.length ? [] : heard;
  return [...new Set([...kept, played])].sort((first, second) => first - second);
}
