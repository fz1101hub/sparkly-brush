import { useMemo } from "react";

import { useI18n } from "@/contexts/locale-context";
import { useFamilyRecord } from "@/hooks/use-family-record";
import { familyStoriesRecord } from "@/lib/family-stories";
import { familyStoryKey } from "@/lib/home-voices";
import { SPEECH_LANGUAGE } from "@/lib/learning/tooth-names";
import { STORIES } from "@/lib/learning/stories";

/** `own`: written at home. `language`: for the phone's voice. */
export type LibraryStory = { key: string; title: string; hero: string; pages: readonly string[]; language: string; own: boolean };

/** The stories written at home, then the app's own. */
export function useLibraryStories(): LibraryStory[] {
  const { locale } = useI18n();
  const written = useFamilyRecord(familyStoriesRecord);
  return useMemo(() => [
    ...(written?.stories ?? []).map((story) => ({ key: familyStoryKey(story.id), title: story.title, hero: story.hero, pages: story.pages, language: SPEECH_LANGUAGE[story.locale], own: true })),
    ...STORIES.map((story) => ({ key: story.id, title: story.text[locale].title, hero: story.hero, pages: story.text[locale].pages, language: SPEECH_LANGUAGE[locale], own: false })),
  ], [locale, written]);
}
