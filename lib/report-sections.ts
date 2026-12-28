import { cureEnd, cureTotal, type Cure } from "@/lib/cure";
import { healthRows, type HealthCard } from "@/lib/health-card";
import type { TranslationKey, TranslationParams } from "@/lib/i18n";
import type { PlaqueTest } from "@/lib/plaque";
import type { ReportSection } from "@/lib/reports";
import { snacksByDay, type SnackDiary } from "@/lib/snack-diary";

type Translate = (key: TranslationKey, params?: TranslationParams) => string;

/** Allergies and medicines: the first thing whoever opens the report must see. */
export function healthSection(card: HealthCard, t: Translate): ReportSection[] {
  const rows = healthRows(card).map(({ field, text }) => [t(`health.${field}`), text]);
  return rows.length ? [{ title: t("health.title"), rows }] : [];
}

/** The cures with what was given, the disclosing tablets and the snack diary. `teeth`: FDI numbers written for the dentist. */
export function careSections(
  extras: { cures: readonly Cure[]; plaqueTests: readonly PlaqueTest[]; snackDiary: SnackDiary | null },
  t: Translate,
  day: (key: string) => string,
  teeth: (numbers: readonly number[]) => string,
): ReportSection[] {
  const { cures, plaqueTests, snackDiary } = extras;
  return [
    {
      title: t("cure.title"),
      rows: cures.map((cure) => [
        t("cure.period", { from: day(cure.start), to: day(cureEnd(cure)) }),
        cure.what,
        cure.times.join(" · "),
        t("cure.count", { done: cure.done.length, total: cureTotal(cure) }),
      ]),
    },
    {
      title: t("plaque.title"),
      rows: plaqueTests.map((test) => [day(test.day), t("plaque.count", { count: test.teeth.length }), teeth(test.teeth)]),
    },
    {
      title: t("snacks.title"),
      rows: snackDiary
        ? snacksByDay(snackDiary).flatMap((group) => group.moments.map((part) => [
          day(group.day),
          t(`snacks.moment.${part.moment}`),
          part.snacks.map((snack) => t(`snacks.kind.${snack.kind}`)).join(", "),
        ]))
        : [],
    },
  ].filter((section) => section.rows.length > 0);
}
