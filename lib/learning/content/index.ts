import { ar } from "@/lib/learning/content/ar";
import { de } from "@/lib/learning/content/de";
import { en } from "@/lib/learning/content/en";
import { es } from "@/lib/learning/content/es";
import { fr } from "@/lib/learning/content/fr";
import { it } from "@/lib/learning/content/it";
import { nl } from "@/lib/learning/content/nl";
import { pl } from "@/lib/learning/content/pl";
import { pt } from "@/lib/learning/content/pt";
import { ro } from "@/lib/learning/content/ro";
import { uk } from "@/lib/learning/content/uk";
import type { ContentPack } from "@/lib/learning/content/types";
import type { SupportedLocale } from "@/lib/locale-types";

const CONTENT: Record<SupportedLocale, ContentPack> = { it, en, de, fr, es, pt, nl, pl, ro, uk, ar };

/** The same text in every language, read from each language's file. */
export function contentText<T>(read: (pack: ContentPack) => T): Record<SupportedLocale, T> {
  return {
    it: read(CONTENT.it),
    en: read(CONTENT.en),
    de: read(CONTENT.de),
    fr: read(CONTENT.fr),
    es: read(CONTENT.es),
    pt: read(CONTENT.pt),
    nl: read(CONTENT.nl),
    pl: read(CONTENT.pl),
    ro: read(CONTENT.ro),
    uk: read(CONTENT.uk),
    ar: read(CONTENT.ar),
  };
}
