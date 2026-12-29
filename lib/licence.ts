import { isCalendarDay } from "@/lib/day-progress";
import type { TranslationKey, TranslationParams } from "@/lib/i18n";
import { escapeHtml } from "@/lib/reports";

/**
 * «La patente dello spazzolino»: five things to learn, each confirmed by a grown-up on the day it
 * is done well. With all five the licence can be printed. It never says that the child can do
 * without a grown-up.
 */
export const LICENCE_SKILLS = ["paste", "surfaces", "back", "time", "spit"] as const;
export type LicenceSkill = (typeof LICENCE_SKILLS)[number];
/** The day each skill was confirmed. */
export type Licence = Partial<Record<LicenceSkill, string>>;

export function normalizeLicence(value: unknown): Licence {
  const raw = (value && typeof value === "object" ? value : {}) as Licence;
  return Object.fromEntries(LICENCE_SKILLS.flatMap((skill) => (typeof raw[skill] === "string" && isCalendarDay(raw[skill]!) ? [[skill, raw[skill]]] : [])));
}

export const learnedSkills = (licence: Licence) => LICENCE_SKILLS.filter((skill) => licence[skill]);
/** The day of the last skill, with all five; null before. */
export function licenceDay(licence: Licence): string | null {
  const days = learnedSkills(licence).map((skill) => licence[skill]!);
  return days.length === LICENCE_SKILLS.length ? days.sort()[days.length - 1] : null;
}

/** A card to cut out and fold in half: the front on the right, the skills on the left. */
export function licenceHtml(name: string, emoji: string, date: string, t: (key: TranslationKey, params?: TranslationParams) => string): string {
  const skills = LICENCE_SKILLS.map((skill) => `<li>${escapeHtml(t(`licence.skill.${skill}`))}</li>`).join("");
  return `<!doctype html><html dir="${t("print.direction") === "rtl" ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>${escapeHtml(t("licence.title"))}</title><style>
  body { font-family: -apple-system, Roboto, "Segoe UI", sans-serif; color: #17213A; margin: 24px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .card { display: flex; border: 2px dashed #56617D; max-width: 640px; }
  .half { flex: 1; min-width: 0; padding: 18px; min-height: 220px; overflow-wrap: anywhere; }
  .half + .half { border-inline-start: 1px dotted #56617D; }
  .front { background: #FFDDE8; }
  h1 { font-size: 20px; margin: 0 0 10px; } .face { font-size: 54px; line-height: 1.2; } .name { font-size: 24px; font-weight: 800; }
  li { font-size: 13px; line-height: 1.5; } p { font-size: 13px; line-height: 1.5; } ul { padding-inline-start: 18px; margin: 6px 0; }
</style></head><body><div class="card"><div class="half front"><h1>${escapeHtml(t("licence.title"))}</h1><div class="face">${escapeHtml(emoji)}</div><div class="name">${escapeHtml(name || "________________")}</div><p>${escapeHtml(t("licence.issued", { date }))}</p></div>
<div class="half"><p>${escapeHtml(t("licence.canDo"))}</p><ul>${skills}</ul><p>${escapeHtml(t("licence.withYou"))}</p></div></div><p>${escapeHtml(t("licence.cut"))}</p></body></html>`;
}
