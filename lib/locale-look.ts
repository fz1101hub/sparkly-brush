import type { SupportedLocale } from "@/lib/locale-types";

export type ReadingDirection = "ltr" | "rtl";

/** Arabic is read from right to left: rows, arrows and margins follow it. */
export function readingDirection(locale: SupportedLocale): ReadingDirection {
  return locale === "ar" ? "rtl" : "ltr";
}

export type FontRole = "display" | "black" | "body";

/**
 * The app's font for a piece of text, or null for the one of the phone. The round font of the big
 * titles has no Polish or Romanian accents and no Cyrillic, and the high-legibility one no Cyrillic:
 * one word drawn with two fonts would be harder to read. None of them has Arabic.
 */
export function fontFor(locale: SupportedLocale, role: FontRole, legible: boolean): string | null {
  if (locale === "ar") return null;
  if (legible && locale !== "uk") return role === "body" ? "BrushlingsLegible" : "BrushlingsLegibleBold";
  if (role === "body") return "BrushlingsBody";
  return role === "display" && locale !== "pl" && locale !== "ro" && locale !== "uk" ? "BrushlingsDisplay" : "BrushlingsBlack";
}

/** Size of a page title: a word longer than the free width gets smaller letters instead of being cut in two. */
export function titleSize(title: string, width: number, largest = 30, smallest = 19): number {
  const longest = Math.max(1, ...title.split(/\s+/).map((word) => [...word].length));
  return Math.max(smallest, Math.min(largest, Math.floor(width / (longest * 0.63))));
}
