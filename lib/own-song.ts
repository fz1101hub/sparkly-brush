import { cleanLine } from "@/lib/dental-notes";

/**
 * «La vostra canzone»: an audio file of the family's, copied in the app's folder, that plays during
 * the brushing in place of the app's tune. The title travels in the backup, the audio does not: a
 * song weighs more than everything else together, and it is not the family's to hand around.
 */
export type OwnSong = { file: string; title: string };

export const MAX_SONG_TITLE = 80;
/** About ten minutes of good music. */
export const MAX_SONG_BYTES = 25 * 1_048_576;

/** «child-…--….mp3»: the child's profile, then a name of its own. */
const SONG_FILE = /^[a-z0-9-]{1,100}\.[a-z0-9]{1,5}$/;
export const songFilePrefix = (profileId: string): string => `${profileId}--`;

export function normalizeOwnSong(raw: unknown): OwnSong | null {
  const value = raw as Partial<OwnSong> | null;
  if (!value || typeof value.file !== "string" || !SONG_FILE.test(value.file)) return null;
  const title = cleanLine(value.title, MAX_SONG_TITLE);
  return title ? { file: value.file, title } : null;
}

/** «Azzurro.mp3» → «Azzurro»; without a usable name, the file's own. */
export const songTitle = (fileName: string): string => cleanLine(fileName.replace(/\.[^.]{1,5}$/, "").replace(/_/g, " "), MAX_SONG_TITLE) || cleanLine(fileName, MAX_SONG_TITLE);

const EXTENSION = /\.([a-z0-9]{1,5})$/i;
/** The player tells the kind of audio from the extension, when there is one. */
export const songExtension = (fileName: string): string => EXTENSION.exec(fileName)?.[1].toLowerCase() ?? "mp3";

/** From here on it is a session that goes on after a pause: the song goes on too. */
const RESUMED_AFTER_SECONDS = 5;
/** Where the song must be after `elapsed` seconds of brushing; a short one starts over. */
export const songPosition = (elapsed: number, duration: number): number =>
  elapsed < RESUMED_AFTER_SECONDS || !Number.isFinite(duration) || duration <= 0 ? 0 : elapsed % duration;

export const SONG_VOLUME = 0.6;
/** Under the voice that guides the child or tells the story. */
export const SONG_VOLUME_UNDER_VOICE = 0.2;
export const SONG_FADE_SECONDS = 6;

/** The song goes down in the last seconds: when it is silent, the brushing is done. */
export function songVolume(elapsed: number, target: number, voice: boolean): number {
  const full = voice ? SONG_VOLUME_UNDER_VOICE : SONG_VOLUME;
  const left = target - elapsed;
  return left >= SONG_FADE_SECONDS ? full : Math.max(0, Math.round((full * left * 100) / SONG_FADE_SECONDS) / 100);
}
