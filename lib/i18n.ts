import { ar } from "@/locales/ar";
import { de } from "@/locales/de";
import { en } from "@/locales/en";
import { es } from "@/locales/es";
import { fr } from "@/locales/fr";
import { nl } from "@/locales/nl";
import { pl } from "@/locales/pl";
import { pt } from "@/locales/pt";
import { ro } from "@/locales/ro";
import { uk } from "@/locales/uk";
import { it, type TranslationCatalog, type TranslationKey } from "@/locales/it";
import { LOCALE_TAGS, type SupportedLocale } from "@/lib/locale-types";

export type TranslationParams = Record<string, string | number>;
/** `{name}` inserts a value; `{name|one|other}` picks a form by the plural category of `name`. */
type PlaceholderNames<Value extends string> =
  Value extends `${string}{${infer Name}}${infer Rest}`
    ? (Name extends `${infer Base}|${string}` ? Base : Name) | PlaceholderNames<Rest>
    : never;

export type TranslationParamsFor<Key extends TranslationKey> = Record<
  PlaceholderNames<(typeof it)[Key]>,
  string | number
>;

type TranslationArguments<Key extends TranslationKey> = [
  PlaceholderNames<(typeof it)[Key]>,
] extends [never]
  ? [params?: never]
  : [params: TranslationParamsFor<Key>];

export type Translate = (
  key: TranslationKey,
  params?: TranslationParams,
) => string;

const TRANSLATIONS: Record<SupportedLocale, TranslationCatalog> = {
  it,
  en,
  de,
  fr,
  es,
  pt,
  nl,
  pl,
  ro,
  uk,
  ar,
};

/** `one`…`other` as in CLDR; the names say in which order a text lists its forms. */
export type PluralCategory = "one" | "two" | "few" | "many" | "other";

const ONE_OTHER: readonly PluralCategory[] = ["one", "other"];

/** The forms a text of each language gives, in this order: `{n|one|other}`, in Polish `{n|one|few|many}`… */
export const PLURAL_FORMS: Record<SupportedLocale, readonly PluralCategory[]> = {
  it: ONE_OTHER,
  en: ONE_OTHER,
  de: ONE_OTHER,
  fr: ONE_OTHER,
  es: ONE_OTHER,
  pt: ONE_OTHER,
  nl: ONE_OTHER,
  pl: ["one", "few", "many"],
  ro: ["one", "few", "other"],
  uk: ["one", "few", "many"],
  ar: ["one", "two", "few", "other"],
};

/**
 * Plural category of the integers the app counts, from the CLDR rules. French uses "one" for 0 and
 * 1; Polish and Ukrainian have "few" for 2–4, 22–24… but not 12–14 (and in Ukrainian 21, 31… are
 * "one"); Romanian "few" for 0 and for the numbers ending in 01–19; Arabic "two" and "few" for the
 * numbers ending in 03–10, while its forms for 0 and for 11 and more are written as one ("other").
 * Values may arrive already formatted ("1.234", "1 234"): only digits are read.
 */
export function pluralCategory(locale: SupportedLocale, value: string | number): PluralCategory {
  const digits = String(value).replace(/\D/g, "");
  const count = typeof value === "number" ? Math.abs(value) : Number(digits);
  const last = PLURAL_FORMS[locale][PLURAL_FORMS[locale].length - 1];
  if (!Number.isFinite(count) || digits === "") return last;
  const lastTwo = count % 100;
  const teen = lastTwo >= 11 && lastTwo <= 14;
  if (locale === "fr") return count < 2 ? "one" : last;
  if (locale === "uk" && count % 10 === 1 && !teen) return "one";
  if (count === 1) return "one";
  if ((locale === "pl" || locale === "uk") && count % 10 >= 2 && count % 10 <= 4 && !teen) return "few";
  if (locale === "ro" && (count === 0 || (lastTwo >= 1 && lastTwo <= 19))) return "few";
  if (locale === "ar" && count === 2) return "two";
  if (locale === "ar" && lastTwo >= 3 && lastTwo <= 10) return "few";
  return last;
}

function renderTranslation(
  locale: SupportedLocale,
  key: TranslationKey,
  params: TranslationParams,
): string {
  const own = TRANSLATIONS[locale][key];
  const template = own ?? it[key] ?? key;
  // A text that falls back to Italian also follows the Italian plurals.
  const rules = own === undefined ? "it" : locale;
  return template.replace(
    /\{([a-zA-Z0-9_]+)((?:\|[^|{}]*){2,4})?\}/g,
    (match, name: string, forms: string | undefined) => {
      const value = params[name];
      if (value === undefined) return match;
      if (forms === undefined) return String(value);
      const choices = forms.slice(1).split("|");
      const index = PLURAL_FORMS[rules].indexOf(pluralCategory(rules, value));
      return choices[index] ?? choices[choices.length - 1];
    },
  );
}

export function translate<Key extends TranslationKey>(
  locale: SupportedLocale,
  key: Key,
  ...args: TranslationArguments<Key>
): string {
  return renderTranslation(locale, key, args[0] ?? {});
}

export function translateDynamic(
  locale: SupportedLocale,
  key: TranslationKey,
  params: TranslationParams = {},
): string {
  return renderTranslation(locale, key, params);
}

export function formatNumber(
  locale: SupportedLocale,
  value: number,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(LOCALE_TAGS[locale], options).format(value);
}

export function formatDate(
  locale: SupportedLocale,
  value: number | Date,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale], options).format(value);
}

export type { TranslationKey };
