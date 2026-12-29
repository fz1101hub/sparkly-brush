import type { CollectibleItemId } from "@/lib/game-inventory";
import { contentText } from "@/lib/learning/content";
import type { SupportedLocale } from "@/lib/locale-types";

/**
 * «Laboratorio delle bolle»: the collectibles found by brushing are the materials. Owning enough
 * of them lets the child brew a bubble; nothing is used up, so coins, the den and the lifetime
 * progress never change here.
 */
export type BubbleRecipe = {
  id: string;
  picture: string;
  color: string;
  needs: Partial<Record<CollectibleItemId, number>>;
  name: Record<SupportedLocale, string>;
};

const RECIPES = [
  {
    id: "rainbow",
    picture: "🌈",
    color: "#F9D7F0",
    needs: { "bubble-pearl": 1, "smile-star": 1 },
  },
  {
    id: "forest",
    picture: "🌿",
    color: "#D5F2D9",
    needs: { "fresh-leaf": 2, "bubble-pearl": 1 },
  },
  {
    id: "spark",
    picture: "⚡",
    color: "#FFF1B8",
    needs: { "spark-crystal": 2, "bubble-pearl": 1 },
  },
  {
    id: "moon",
    picture: "🌙",
    color: "#DCD6FF",
    needs: { "moon-shard": 2, "spark-crystal": 1 },
  },
  {
    id: "smile",
    picture: "😁",
    color: "#FFE0B8",
    needs: { "bubble-pearl": 2, "fresh-leaf": 2, "spark-crystal": 2, "moon-shard": 2, "smile-star": 2 },
  },
] as const satisfies readonly Omit<BubbleRecipe, "name">[];
export type BubbleId = (typeof RECIPES)[number]["id"];

export const BUBBLE_RECIPES: readonly BubbleRecipe[] = RECIPES.map((recipe) => ({
  ...recipe,
  name: contentText((pack) => pack.bubbles[recipe.id]),
}));

/** What is still missing for a recipe, given the collectibles found so far. */
export function missingMaterials(
  recipe: BubbleRecipe,
  owned: Readonly<Record<CollectibleItemId, number>>,
): Partial<Record<CollectibleItemId, number>> {
  const missing: Partial<Record<CollectibleItemId, number>> = {};
  for (const [id, count] of Object.entries(recipe.needs) as [CollectibleItemId, number][]) {
    const have = owned[id] ?? 0;
    if (have < count) missing[id] = count - have;
  }
  return missing;
}

export function canBrew(recipe: BubbleRecipe, owned: Readonly<Record<CollectibleItemId, number>>): boolean {
  return Object.keys(missingMaterials(recipe, owned)).length === 0;
}

export function bubbleRecipeById(id: string): BubbleRecipe | undefined {
  return BUBBLE_RECIPES.find((recipe) => recipe.id === id);
}
