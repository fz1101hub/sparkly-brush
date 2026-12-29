import type { BrushlingId } from "@/lib/brushlings";
import { contentText } from "@/lib/learning/content";
import type { SupportedLocale } from "@/lib/locale-types";

/**
 * «Biblioteca delle storie»: short stories of the Brushlings, four pages each, read aloud with
 * the phone's voice. Each one carries a small piece of advice, listed with the other educational
 * texts in docs/contenuti-da-validare-2026-10-27.md.
 */
export type StoryText = { title: string; pages: readonly [string, string, string, string] };
export type Story = { id: string; hero: BrushlingId; text: Record<SupportedLocale, StoryText> };

const HEROES = {
  plaque: "bloopi",
  "lost-tooth": "spriggo",
  braces: "flarello",
  water: "voltuff",
  "night-snack": "moonbit",
  "first-visit": "voltuff",
  "new-molar": "spriggo",
} as const satisfies Record<string, BrushlingId>;
export type StoryId = keyof typeof HEROES;

export const STORIES: readonly Story[] = (Object.keys(HEROES) as StoryId[]).map((id) => ({
  id,
  hero: HEROES[id],
  text: contentText((pack) => pack.stories[id]),
}));
