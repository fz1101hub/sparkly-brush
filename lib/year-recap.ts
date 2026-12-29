import { courageMedals } from "@/lib/courage";
import { addDays } from "@/lib/day-progress";
import type { Extras } from "@/lib/extras";
import type { TranslationKey, TranslationParams } from "@/lib/i18n";
import { escapeHtml, page, type MonthStat } from "@/lib/reports";
import type { VillageState } from "@/lib/village";

/**
 * «Il vostro anno di sorrisi»: one year of a child, from what the app already keeps. Only what was
 * done, never what was missed.
 */
export type YearRecap = {
  year: number;
  sessions: number;
  days: number;
  /** The month with most days; null in a year without brushings. */
  bestMonth: MonthStat | null;
  /** Most days in a row; one marked as sick or on holiday does not break them and does not count. */
  longestRun: number;
  perfectMonths: number;
  lostTeeth: number;
  grownTeeth: number;
  visits: number;
};

type Kept = Pick<Extras, "monthStats" | "brushedDays" | "protectedDays" | "perfectMonths" | "dentalRecords">;
type Teeth = Pick<VillageState, "lostTeeth" | "grownTeeth">;

function longestRun(kept: Kept, year: string): number {
  const inYear = (day: string) => day.startsWith(`${year}-`);
  const offline = kept.protectedDays.filter((item) => item.reason === "offline").map((item) => item.day);
  const brushed = new Set([...kept.brushedDays, ...offline].filter(inYear));
  const forgiven = new Set(kept.protectedDays.filter((item) => item.reason !== "offline").map((item) => item.day));
  let best = 0;
  let run = 0;
  for (let day = `${year}-01-01`; inYear(day); day = addDays(day, 1)) {
    if (brushed.has(day)) run += 1;
    else if (!forgiven.has(day)) run = 0;
    best = Math.max(best, run);
  }
  return best;
}

export function yearRecap(kept: Kept, teeth: Teeth, year: number, today: string): YearRecap {
  const inYear = (day: string | null) => day !== null && day.startsWith(`${year}-`);
  const months = kept.monthStats.filter((stat) => inYear(stat.month));
  const sum = (pick: (stat: MonthStat) => number) => months.reduce((total, stat) => total + pick(stat), 0);
  return {
    year,
    sessions: sum((stat) => stat.sessions),
    days: Math.max(sum((stat) => stat.days), kept.brushedDays.filter(inYear).length),
    bestMonth: months.reduce<MonthStat | null>((best, stat) => (!best || stat.days > best.days || (stat.days === best.days && stat.sessions > best.sessions) ? stat : best), null),
    longestRun: longestRun(kept, String(year)),
    perfectMonths: kept.perfectMonths.filter(inYear).length,
    lostTeeth: teeth.lostTeeth.filter((tooth) => inYear(tooth.day)).length,
    grownTeeth: teeth.grownTeeth.filter((tooth) => inYear(tooth.day)).length,
    visits: courageMedals(kept.dentalRecords, today).filter(inYear).length,
  };
}

/** The years with something to tell, the latest first. */
export function yearsToTell(kept: Kept, teeth: Teeth, today: string): number[] {
  const days = [
    ...kept.monthStats.map((stat) => stat.month),
    ...kept.brushedDays,
    ...[...teeth.lostTeeth, ...teeth.grownTeeth].flatMap((tooth) => (tooth.day ? [tooth.day] : [])),
    ...courageMedals(kept.dentalRecords, today),
  ];
  return [...new Set(days.map((day) => Number(day.slice(0, 4))))].filter((year) => year <= Number(today.slice(0, 4))).sort((first, second) => second - first);
}

/** In the first two weeks of January the year to look at is the one just over. */
export const usualYear = (today: string): number => Number(today.slice(0, 4)) - (today.slice(5) <= "01-14" ? 1 : 0);

/** Today shows the way to it from Boxing Day to Epiphany. */
export const yearSeason = (today: string): boolean => today.slice(5) >= "12-26" || today.slice(5) <= "01-06";

type Translate = (key: TranslationKey, params?: TranslationParams) => string;
export type RecapLine = { id: string; emoji: string; text: string };

/**
 * One line for each thing there is; a year is never told with zeros. `stickers`: those in the album
 * today, null for a year gone by or an album that is not shown.
 */
export function recapLines(recap: YearRecap, stickers: number | null, t: Translate, monthName: (month: string) => string): RecapLine[] {
  const lines: (RecapLine | false)[] = [
    recap.sessions > 0 && { id: "sessions", emoji: "🪥", text: t("year.sessions", { count: recap.sessions }) },
    recap.days > 0 && { id: "days", emoji: "😁", text: t("year.days", { count: recap.days }) },
    recap.bestMonth !== null && recap.bestMonth.days > 0 && { id: "best", emoji: "🌟", text: t("year.best", { month: monthName(recap.bestMonth.month), count: recap.bestMonth.days }) },
    recap.longestRun > 1 && { id: "run", emoji: "🔥", text: t("year.run", { count: recap.longestRun }) },
    recap.perfectMonths > 0 && { id: "perfect", emoji: "🏆", text: t("year.perfect", { count: recap.perfectMonths }) },
    recap.lostTeeth > 0 && { id: "lost", emoji: "🐭", text: t("year.lost", { count: recap.lostTeeth }) },
    recap.grownTeeth > 0 && { id: "grown", emoji: "🌱", text: t("year.grown", { count: recap.grownTeeth }) },
    recap.visits > 0 && { id: "visits", emoji: "🏅", text: t("year.visits", { count: recap.visits }) },
    stickers !== null && stickers > 0 && { id: "stickers", emoji: "⭐", text: t("year.stickers", { count: stickers }) },
  ];
  return lines.filter((line) => line !== false);
}

export function yearRecapHtml(headline: string, lines: readonly RecapLine[], thanks: string, direction: string): string {
  return page(headline, `
    <div class="cert">
      <div class="big">✨</div>
      <h1>${escapeHtml(headline)}</h1>
      ${lines.map((line) => `<p>${line.emoji} ${escapeHtml(line.text)}</p>`).join("")}
      <p class="muted">${escapeHtml(thanks)}</p>
    </div>`, direction);
}
