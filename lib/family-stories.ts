import { BRUSHLINGS, isBrushlingId, type BrushlingId } from "@/lib/brushlings";
import { createFamilyRecord } from "@/lib/family-record";
import { HOME_VOICE_PAGES } from "@/lib/home-voices";
import { DEFAULT_LOCALE, isSupportedLocale, type SupportedLocale } from "@/lib/locale-types";

/**
 * «Le storie di casa»: stories the parents write, read in the library like the others, by the
 * phone or by a voice from home. One record for the family, on this phone and in the family file.
 */
export const MAX_FAMILY_STORIES = 20;
export const MAX_STORY_TITLE = 60;
export const MAX_STORY_PAGE = 400;

/** `locale`: the language it was written in, for the phone's voice. */
export type FamilyStory = { id: string; title: string; hero: BrushlingId; locale: SupportedLocale; pages: string[] };
export type FamilyStories = { version: 1; stories: FamilyStory[] };

const oneLine = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/[\p{Cc}\s]+/gu, " ").trim().slice(0, max) : "");
/** A page keeps its lines, without a crowd of empty ones. */
const pageText = (value: unknown) => (typeof value === "string"
  ? value.replace(/\r\n?/g, "\n").replace(/[^\P{Cc}\n]+/gu, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_STORY_PAGE)
  : "");

/** null: the title or every page is missing. Empty pages between the others are closed up. */
export function cleanStory(raw: { id: string; title: unknown; hero: unknown; locale: unknown; pages: unknown }): FamilyStory | null {
  const title = oneLine(raw.title, MAX_STORY_TITLE);
  const pages = (Array.isArray(raw.pages) ? raw.pages : []).map(pageText).filter(Boolean).slice(0, HOME_VOICE_PAGES);
  if (!title || !pages.length) return null;
  return {
    id: raw.id,
    title,
    hero: typeof raw.hero === "string" && isBrushlingId(raw.hero) ? raw.hero : BRUSHLINGS[0].id,
    locale: isSupportedLocale(raw.locale) ? raw.locale : DEFAULT_LOCALE,
    pages,
  };
}

export function normalizeFamilyStories(raw: unknown): FamilyStories {
  const list = (raw as Partial<FamilyStories> | null)?.stories;
  const stories = new Map<string, FamilyStory>();
  for (const item of Array.isArray(list) ? list : []) {
    const clean = item && typeof item.id === "string" && /^[a-z0-9-]{1,30}$/.test(item.id) ? cleanStory(item) : null;
    if (clean && stories.size < MAX_FAMILY_STORIES) stories.set(clean.id, clean);
  }
  return { version: 1, stories: [...stories.values()] };
}

export const familyStoriesRecord = createFamilyRecord("brushlings.family-stories.v1", normalizeFamilyStories);

export const newStories = (mine: FamilyStories, theirs: FamilyStories): FamilyStory[] =>
  theirs.stories.filter((story) => !mine.stories.some((item) => item.id === story.id));

/** From a family file: the stories missing here are added; the ones here stay as they are. */
export const joinFamilyStories = (mine: FamilyStories, theirs: FamilyStories): FamilyStories =>
  normalizeFamilyStories({ stories: [...mine.stories, ...newStories(mine, theirs)] });
