import type { DentalRecord } from "@/lib/reports";
import { isCalendarDay } from "@/lib/day-progress";
import { cleanLine } from "@/lib/dental-notes";
import { latinDigits } from "@/lib/first-aid";
import { csvCell } from "@/lib/reports";

/** Months between two check-ups: the dentist says how many, the app only counts them. */
export const CHECKUP_MONTHS = [3, 4, 6, 12] as const;
export type CheckupMonths = (typeof CHECKUP_MONTHS)[number];
/** From this many days before it the app reminds to book. */
export const CHECKUP_NOTICE_DAYS = 30;

type Visit = { day: string };

/** The same day some months later; the last of the month where that day does not exist. */
export function addMonthsToDay(day: string, months: number): string {
  const [year, month, date] = day.split("-").map(Number);
  const last = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(date, last))).toISOString().slice(0, 10);
}

/** A planned visit whose day is over: the parent says whether it took place. */
export const visitToConfirm = (visit: Visit | null, today: string): boolean => visit !== null && visit.day < today;

/**
 * When the next check-up is due: counted from the last visit in the booklet, only while no other
 * visit is planned. null: nothing to say.
 */
export function nextCheckup(
  { checkupMonths, dentalRecords, dentistVisit }: { checkupMonths: CheckupMonths | null; dentalRecords: readonly DentalRecord[]; dentistVisit: Visit | null },
  today: string,
): string | null {
  if (!checkupMonths || dentistVisit) return null;
  const last = dentalRecords.filter((record) => record.kind === "visit" && record.day <= today).map((record) => record.day).sort().at(-1);
  return last ? addMonthsToDay(last, checkupMonths) : null;
}

export const checkupSoon = (due: string | null, today: string): boolean =>
  due !== null && Date.parse(due) - Date.parse(today) <= CHECKUP_NOTICE_DAYS * 86_400_000;

/** `cents`: hundredths, so that sums are exact; `currency`: the phone's when it was written. */
export type DentalExpense = { id: string; day: string; cents: number; currency: string; note: string };
export const MAX_EXPENSES = 200;
export const MAX_EXPENSE_NOTE = 80;
/** High enough for the currencies where a visit costs millions; 200 of these still add up exactly. */
export const MAX_EXPENSE_CENTS = 99_999_999_999;
/** Their amounts have three decimals: «12.500» is twelve and a half, not twelve thousand. */
const THREE_DECIMALS = new Set(["BHD", "JOD", "KWD", "LYD", "OMR", "TND"]);

/** «45», «45,50», «1.234,50», «1,234.50»; null when it is not an amount. A third decimal is rounded. */
export function parseAmount(text: string, currency: string): number | null {
  const clean = latinDigits(text).replace(/\u066b/g, ",").replace(/[\s\u066c'’]/g, "").replace(/^[\p{Sc}\p{L}]{1,4}|[\p{Sc}\p{L}]{1,4}$/gu, "");
  const three = THREE_DECIMALS.has(currency);
  const match = (three ? /^(\d+)()([.,])(\d{3})$/.exec(clean) : null)
    ?? /^(\d{1,3}(?:([.,])\d{3}(?:\2\d{3})*)?|\d+)(?:([.,])(\d{1,3}))?$/.exec(clean);
  if (!match || (match[2] && match[2] === match[3]) || (match[4]?.length === 3 && !three)) return null;
  const cents = Number(match[1].replace(/[.,]/g, "")) * 100 + Math.round(Number((match[4] ?? "").padEnd(3, "0")) / 10);
  return cents > 0 && cents <= MAX_EXPENSE_CENTS ? cents : null;
}

export function normalizeExpenses(value: unknown): DentalExpense[] {
  if (!Array.isArray(value)) return [];
  const items = (value as (Partial<DentalExpense> | null)[]).flatMap((item) => (
    item && typeof item.id === "string" && item.id.length > 0 && item.id.length <= 40
    && typeof item.day === "string" && isCalendarDay(item.day)
    && Number.isInteger(item.cents) && item.cents! > 0 && item.cents! <= MAX_EXPENSE_CENTS
    && typeof item.currency === "string" && /^[A-Z]{3}$/.test(item.currency)
      ? [{ id: item.id, day: item.day, cents: item.cents!, currency: item.currency, note: cleanLine(item.note, MAX_EXPENSE_NOTE) }]
      : []
  ));
  return [...new Map(items.map((item) => [item.id, item])).values()].sort((first, second) => first.day.localeCompare(second.day)).slice(-MAX_EXPENSES);
}

export type YearTotal = { year: string; currency: string; cents: number };

/** One total for each year of payment (and currency), the latest first. */
export function yearTotals(expenses: readonly DentalExpense[]): YearTotal[] {
  const totals = new Map<string, YearTotal>();
  for (const { day, currency, cents } of expenses) {
    const year = day.slice(0, 4);
    const key = `${year} ${currency}`;
    totals.set(key, { year, currency, cents: (totals.get(key)?.cents ?? 0) + cents });
  }
  return [...totals.values()].sort((first, second) => second.year.localeCompare(first.year) || first.currency.localeCompare(second.currency));
}

/** For a spreadsheet: every child's expenses, by day of payment. */
export function expensesCsv(rows: readonly (DentalExpense & { child: string })[], header: readonly string[]): string {
  const lines = [...rows].sort((first, second) => first.day.localeCompare(second.day))
    .map(({ day, child, cents, currency, note }) => [day, child, (cents / 100).toFixed(2), currency, note]);
  return `\ufeff${[header, ...lines].map((line) => line.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
