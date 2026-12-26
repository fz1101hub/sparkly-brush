import type { FoodId } from "@/lib/learning/garden";
import type { QuizTexts } from "@/lib/learning/quiz-content";
import type { SeasonTexts } from "@/lib/learning/serial-story";
import type { StoryId, StoryText } from "@/lib/learning/stories";
import type { ToothType } from "@/lib/learning/tooth-names";
import type { BubbleId } from "@/lib/village-lab";

/**
 * The educational texts of one language: tooth names, foods, bubbles, serial story, library and
 * quiz. What does not change with the language (ids, pictures, sources, right answers) stays in
 * the files of each activity; a missing text does not compile.
 */
export type ContentPack = {
  toothNames: Record<ToothType, string>;
  foods: Record<FoodId, string>;
  bubbles: Record<BubbleId, string>;
  seasons: readonly [SeasonTexts, SeasonTexts];
  stories: Record<StoryId, StoryText>;
  quiz: QuizTexts;
};
