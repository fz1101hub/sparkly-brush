import { createContext, useContext } from "react";

import { readingDirection } from "@/lib/locale-look";
import { DEFAULT_LOCALE, type SupportedLocale } from "@/lib/locale-types";

/** The language on screen, for fonts and reading direction: usable also outside the translations. */
export const LocaleLookContext = createContext<SupportedLocale>(DEFAULT_LOCALE);

export function useLookLocale(): SupportedLocale {
  return useContext(LocaleLookContext);
}

export function useIsRtl(): boolean {
  return readingDirection(useLookLocale()) === "rtl";
}
