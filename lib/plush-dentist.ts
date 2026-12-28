import { isCalendarDay } from "@/lib/day-progress";
import { cleanLine } from "@/lib/dental-notes";
import type { TranslationKey, TranslationParams } from "@/lib/i18n";
import { escapeHtml, page } from "@/lib/reports";

/** «Il dentista dei peluche»: the child is the dentist, so the real visit is less of a surprise. */
export const PLUSH_KINDS = ["bear", "rabbit", "dog", "cat", "dinosaur", "unicorn", "doll", "other"] as const;
export type PlushKind = (typeof PLUSH_KINDS)[number];
export const PLUSH_EMOJI: Record<PlushKind, string> = { bear: "🧸", rabbit: "🐰", dog: "🐶", cat: "🐱", dinosaur: "🦖", unicorn: "🦄", doll: "🪆", other: "🎁" };
export const PLUSH_FINDINGS = ["shiny", "honey", "crumbs", "ticklish", "brave", "sleepy"] as const;
export type PlushFinding = (typeof PLUSH_FINDINGS)[number];
export const PLUSH_ADVICE = ["hug", "brush", "story", "water", "nap", "again"] as const;
export type PlushAdvice = (typeof PLUSH_ADVICE)[number];

export type PlushVisit = { id: string; day: string; name: string; kind: PlushKind; teeth: number; findings: PlushFinding[]; advice: PlushAdvice[] };
export const MAX_PLUSH_NAME = 24;
export const MAX_PLUSH_TEETH = 40;
export const MAX_PLUSH_VISITS = 12;

export function normalizePlushVisits(value: unknown): PlushVisit[] {
  if (!Array.isArray(value)) return [];
  const visits = (value as (Partial<PlushVisit> | null)[]).flatMap((item): PlushVisit[] => {
    const name = cleanLine(item?.name, MAX_PLUSH_NAME);
    if (!item || typeof item.id !== "string" || !item.id || item.id.length > 40 || !name || typeof item.day !== "string" || !isCalendarDay(item.day)) return [];
    return [{
      id: item.id,
      day: item.day,
      name,
      kind: PLUSH_KINDS.includes(item.kind as PlushKind) ? (item.kind as PlushKind) : "other",
      teeth: Number.isInteger(item.teeth) ? Math.min(MAX_PLUSH_TEETH, Math.max(0, item.teeth!)) : 0,
      findings: PLUSH_FINDINGS.filter((finding) => Array.isArray(item.findings) && item.findings.includes(finding)),
      advice: PLUSH_ADVICE.filter((advice) => Array.isArray(item.advice) && item.advice.includes(advice)),
    }];
  });
  return [...new Map(visits.map((visit) => [visit.id, visit])).values()].sort((first, second) => first.day.localeCompare(second.day)).slice(-MAX_PLUSH_VISITS);
}

/** The report to hang on the bed, with room for a drawing and for the dentist's signature. */
export function plushReportHtml(visit: PlushVisit, dentist: string, date: string, t: (key: TranslationKey, params?: TranslationParams) => string): string {
  const list = (title: string, items: readonly string[]) => (items.length ? `<h2>${escapeHtml(title)}</h2><ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : "");
  return page(t("plush.report"), `
    <h1>${PLUSH_EMOJI[visit.kind]} ${escapeHtml(t("plush.report"))}</h1>
    <p>${escapeHtml(t("plush.patient", { name: visit.name }))} · ${escapeHtml(date)}</p>
    <p>${escapeHtml(t("plush.teethCount", { count: visit.teeth }))}</p>
    ${list(t("plush.findings"), visit.findings.map((finding) => t(`plush.finding.${finding}`)))}
    ${list(t("plush.advice"), visit.advice.map((advice) => t(`plush.advice.${advice}`)))}
    <h2>${escapeHtml(t("plush.draw", { name: visit.name }))}</h2><div style="height:260px;border:1px dashed #56617D;border-radius:12px"></div>
    <p>${escapeHtml(t("plush.signed"))} ${dentist ? escapeHtml(dentist) : "________________"}</p>`, t("print.direction"));
}
