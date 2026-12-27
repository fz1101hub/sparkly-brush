import { cleanLine } from "@/lib/dental-notes";
import { createFamilyRecord } from "@/lib/family-record";
import { MAX_PROFILE_NAME_LENGTH } from "@/lib/family-profiles";
import { STORIES } from "@/lib/learning/stories";

/**
 * «Storie con la vostra voce»: a story of the library read by someone of the family, one recording
 * for each page. One record for the family: the list is here, the audio in files on this phone
 * (home-voice-files.native.ts) and, as text, in the family backup.
 */
export const HOME_VOICE_PAGES = 4;
/** A page is two or three sentences: twice the time they need. */
export const HOME_VOICE_MAX_SECONDS = 40;
/** Base64 of 40 s of mono AAC at 32 kbit/s is about 220 000 characters: twice that is the cap. */
export const MAX_HOME_VOICE_BASE64 = 480_000;
export const MAX_HOME_READINGS = 12;

/** `file`: only its name, since the app's folder changes place with an update on iOS. */
export type VoicePage = { file: string; seconds: number };
export type HomeReading = { id: string; story: string; reader: string; createdAt: number; pages: (VoicePage | null)[] };
export type HomeVoices = { version: 1; readings: HomeReading[] };

/** In the family backup: the same reading with its audio inside. */
export type SavedReading = Omit<HomeReading, "pages"> & { pages: ({ audio: string; seconds: number } | null)[] };

const ID = /^[a-z0-9-]{1,40}$/;
/** A story written at home (family-stories.ts) is told apart from the library's by this name. */
export const familyStoryKey = (id: string) => `casa-${id}`;
export const isFamilyStoryKey = (key: string) => key.startsWith("casa-");
const isStory = (key: unknown): key is string => typeof key === "string" && (/^casa-[a-z0-9-]{1,30}$/.test(key) || STORIES.some((story) => story.id === key));
const FILE = /^[a-z0-9-]{1,80}\.m4a$/;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const cleanSeconds = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? Math.min(HOME_VOICE_MAX_SECONDS, Math.max(1, Math.round(value))) : 1);
export const cleanReader = (name: unknown) => cleanLine(name, MAX_PROFILE_NAME_LENGTH);

function normalizeReading<Page>(raw: unknown, page: (value: Record<string, unknown>) => Page | null): (Omit<HomeReading, "pages"> & { pages: (Page | null)[] }) | null {
  const value = raw as Partial<HomeReading> | null;
  const reader = cleanReader(value?.reader);
  if (!value || typeof value.id !== "string" || !ID.test(value.id) || !isStory(value.story) || !reader || !Array.isArray(value.pages)) return null;
  const pages = Array.from({ length: HOME_VOICE_PAGES }, (_, index) => {
    const item = value.pages![index] as unknown;
    return item && typeof item === "object" ? page(item as Record<string, unknown>) : null;
  });
  return { id: value.id, story: value.story!, reader, createdAt: Number.isFinite(value.createdAt) ? Number(value.createdAt) : 0, pages };
}

const byId = <T extends { id: string }>(items: readonly (T | null)[]): T[] =>
  [...new Map(items.flatMap((item) => (item ? [[item.id, item] as const] : []))).values()].slice(0, MAX_HOME_READINGS);

export function normalizeHomeVoices(raw: unknown): HomeVoices {
  const list = (raw as Partial<HomeVoices> | null)?.readings;
  return {
    version: 1,
    readings: byId((Array.isArray(list) ? list : []).map((item) => normalizeReading<VoicePage>(item, ({ file, seconds }) =>
      typeof file === "string" && FILE.test(file) ? { file, seconds: cleanSeconds(seconds) } : null))),
  };
}

export const normalizeSavedReadings = (raw: unknown): SavedReading[] =>
  byId((Array.isArray(raw) ? raw : []).map((item) => normalizeReading(item, ({ audio, seconds }) =>
    typeof audio === "string" && audio.length <= MAX_HOME_VOICE_BASE64 && BASE64.test(audio) ? { audio, seconds: cleanSeconds(seconds) } : null)))
    .filter((reading) => reading.pages.some(Boolean));

export const newReadings = (mine: HomeVoices, saved: readonly SavedReading[]): SavedReading[] =>
  saved.filter((reading) => !mine.readings.some((item) => item.id === reading.id));

export const homeVoicesRecord = createFamilyRecord("brushlings.home-voices.v1", normalizeHomeVoices);

/** `pages`: how many the story has; one written at home can be shorter. */
export const missingPages = (reading: HomeReading, pages: number) => reading.pages.slice(0, pages).filter((page) => !page).length;

/** What a child can listen to: with a page missing the story would stop half-way. */
export const readingsOf = (voices: HomeVoices | null, story: string, pages: number) =>
  (voices?.readings ?? []).filter((reading) => reading.story === story && missingPages(reading, pages) === 0);
