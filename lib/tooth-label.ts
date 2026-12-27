import type { MouthPlace } from "@/lib/dental-notes";
import type { TranslationKey, TranslationParams } from "@/lib/i18n";
import { TOOTH_NAMES, toothFromFdi, type Tooth } from "@/lib/learning/tooth-names";
import type { SupportedLocale } from "@/lib/locale-types";

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/** «molare, arcata inferiore, a destra»: right and left are the child's own. */
export function toothLabel(tooth: Tooth, locale: SupportedLocale, t: Translate): string {
  return t("toothMap.toothLabel", {
    name: TOOTH_NAMES[locale][tooth.type],
    arch: t(tooth.arch === "upper" ? "toothMap.upper" : "toothMap.lower"),
    side: t(tooth.side === "right" ? "toothMap.right" : "toothMap.left"),
  });
}

/** Where it hurts, in words. `fdi`: with the number dentists use, for their report. */
export function placeLabel(place: MouthPlace, locale: SupportedLocale, t: Translate, fdi = false): string {
  if (typeof place === "string") return t(`where.soft.${place}`);
  const found = toothFromFdi(place);
  if (!found) return "";
  const kind = t(found.dentition === "primary" ? "where.babyTooth" : "where.adultTooth");
  return `${fdi ? `${place} · ` : ""}${toothLabel(found.tooth, locale, t)} (${kind})`;
}
