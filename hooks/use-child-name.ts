import { useOptionalFamily } from "@/contexts/family-context-value";
import { translate } from "@/lib/i18n";
import { SUPPORTED_LOCALES } from "@/lib/locale-types";

/** The names the app gives by itself: it is saved in the language of that day, which may change later. */
const NAMELESS = new Set(SUPPORTED_LOCALES.map((locale) => translate(locale, "family.profile.defaultName")));

/** The active child's name; empty for a profile still called «Il mio sorriso», not one to greet. */
export function useChildName(): string {
  const name = useOptionalFamily()?.active.name ?? "";
  return NAMELESS.has(name) ? "" : name;
}
