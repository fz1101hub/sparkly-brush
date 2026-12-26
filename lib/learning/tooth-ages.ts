import type { Tooth } from "@/lib/learning/tooth-names";

/**
 * The ages at which each adult tooth usually comes through, from the American Dental
 * Association's eruption chart for permanent teeth (from the middle of the mouth to the back).
 * Shown as «di solito», never as a check: every child has their own times.
 */
const USUAL_AGES: Record<Tooth["arch"], readonly (readonly [number, number])[]> = {
  upper: [[7, 8], [8, 9], [11, 12], [10, 11], [10, 12], [6, 7], [12, 13], [17, 21]],
  lower: [[6, 7], [7, 8], [9, 10], [10, 12], [11, 12], [6, 7], [11, 13], [17, 21]],
};

export function usualAge(tooth: Pick<Tooth, "arch" | "position">): { from: number; to: number } {
  const [from, to] = USUAL_AGES[tooth.arch][tooth.position];
  return { from, to };
}
