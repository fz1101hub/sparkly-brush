import type { FoodId } from "@/lib/learning/garden";
import type { QuizTexts } from "@/lib/learning/quiz-content";
import type { SeasonTexts } from "@/lib/learning/serial-story";
import type { StoryId, StoryText } from "@/lib/learning/stories";
import type { ToothType } from "@/lib/learning/tooth-names";
import type { CommentaryLines, CommentatorId } from "@/lib/brush-modes";
import type { ComicIdea, ComicIdeaText } from "@/lib/comics";
import type { MoonStopId, MoonStopText } from "@/lib/moon-trip";
import type { SceneId, SceneText } from "@/lib/puppet-theatre";
import type { RiddleId, RiddleText } from "@/lib/riddles";
import type { ExcuseId, TantrumLines } from "@/lib/tantrum";
import type { HuntPlace, HuntPlaceText } from "@/lib/treasure-hunt";
import type { BubbleId } from "@/lib/village-lab";
import type { TourCustomId, TourStopId } from "@/lib/world-tour";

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
  /** What the commentators say: {name} the child, {zone} the part of the mouth. */
  commentary: Record<CommentatorId, CommentaryLines>;
  tantrum: Record<ExcuseId, TantrumLines>;
  riddles: Record<RiddleId, RiddleText>;
  hunt: Record<HuntPlace, HuntPlaceText>;
  scenes: Record<SceneId, SceneText>;
  /** The journey around the world: every city, and what happens to a baby tooth in some of them. */
  cities: Record<TourStopId, string>;
  customs: Record<TourCustomId, string>;
  /** The invented corners of the village paper, one of each every week. */
  paperWeather: readonly string[];
  paperAds: readonly string[];
  /** What there is between the Earth and the Moon, and the ready jokes of the comic. */
  moon: Record<MoonStopId, MoonStopText>;
  comics: Record<ComicIdea, ComicIdeaText>;
};
