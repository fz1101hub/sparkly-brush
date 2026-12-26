import { contentText } from "@/lib/learning/content";
import { shuffle } from "@/lib/learning/shuffle";
import type { SupportedLocale } from "@/lib/locale-types";

/**
 * «Orto dei cibi»: sort foods into «amici dei denti» and «ogni tanto». The two groups follow the
 * usual paediatric advice (fewer and less frequent free sugars, water as the drink); like every
 * educational text it is listed in docs/contenuti-da-validare-2026-10-27.md for dentist review.
 * Pictures are emoji from Unicode 10 or older, so older Android phones draw them too.
 */
export type FoodGroup = "friend" | "sometimes";

export type Food = {
  id: string;
  group: FoodGroup;
  picture: string;
  name: Record<SupportedLocale, string>;
};

const PLANTS = [
  { id: "cheese", group: "friend", picture: "🧀" },
  { id: "carrot", group: "friend", picture: "🥕" },
  { id: "apple", group: "friend", picture: "🍎" },
  { id: "water", group: "friend", picture: "💧" },
  { id: "milk", group: "friend", picture: "🥛" },
  { id: "broccoli", group: "friend", picture: "🥦" },
  { id: "egg", group: "friend", picture: "🥚" },
  { id: "cucumber", group: "friend", picture: "🥒" },
  { id: "candy", group: "sometimes", picture: "🍬" },
  { id: "lollipop", group: "sometimes", picture: "🍭" },
  { id: "fizzy", group: "sometimes", picture: "🥤" },
  { id: "chocolate", group: "sometimes", picture: "🍫" },
  { id: "cookies", group: "sometimes", picture: "🍪" },
  { id: "donut", group: "sometimes", picture: "🍩" },
  { id: "cake", group: "sometimes", picture: "🍰" },
  { id: "honey", group: "sometimes", picture: "🍯" },
] as const satisfies readonly Omit<Food, "name">[];
export type FoodId = (typeof PLANTS)[number]["id"];

export const FOODS: readonly Food[] = PLANTS.map((food) => ({ ...food, name: contentText((pack) => pack.foods[food.id]) }));

export const GARDEN_ROUND_SIZE = 6;

/** A round with as many friends as «sometimes» foods, in random order. */
export function gardenRound(random: () => number = Math.random, size = GARDEN_ROUND_SIZE): Food[] {
  const pick = (group: FoodGroup, count: number) => shuffle(FOODS.filter((food) => food.group === group), random).slice(0, count);
  const friends = Math.ceil(size / 2);
  return shuffle([...pick("friend", friends), ...pick("sometimes", size - friends)], random);
}
