import { isCalendarDay } from "@/lib/day-progress";

/**
 * What the parent notes between two visits: the discomforts with their day and the questions to
 * ask. Notes only: no diagnosis, no advice drawn from them. They go in the report for the dentist.
 */
export const DISCOMFORT_KINDS = ["toothache", "ulcer", "gums", "sensitive", "knock", "other"] as const;
export type DiscomfortKind = (typeof DISCOMFORT_KINDS)[number];
export type Discomfort = { id: string; kind: DiscomfortKind; day: string; note: string };

export type DentistQuestion = { id: string; text: string; asked: boolean };

export const MAX_DISCOMFORTS = 200;
export const MAX_DISCOMFORT_NOTE = 200;
export const MAX_QUESTIONS = 30;
export const MAX_QUESTION_LENGTH = 160;

/** Unique across the phones of a family: the time and a random part. */
export function newNoteId(now = Date.now()): string {
  return `${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const isId = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 40;

/** One line, no control characters. */
export function cleanLine(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/[\p{Cc}\s]+/gu, " ").trim().slice(0, max) : "";
}

function byId<T extends { id: string }>(items: readonly T[]): T[] {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

export function normalizeDiscomforts(value: unknown): Discomfort[] {
  if (!Array.isArray(value)) return [];
  const items = (value as (Partial<Discomfort> | null)[]).flatMap((item) => (
    item && isId(item.id) && DISCOMFORT_KINDS.includes(item.kind as DiscomfortKind) && typeof item.day === "string" && isCalendarDay(item.day)
      ? [{ id: item.id, kind: item.kind as DiscomfortKind, day: item.day, note: cleanLine(item.note, MAX_DISCOMFORT_NOTE) }]
      : []
  ));
  // Oldest first; at the limit the oldest go.
  return byId(items).sort((first, second) => first.day.localeCompare(second.day)).slice(-MAX_DISCOMFORTS);
}

export function normalizeQuestions(value: unknown): DentistQuestion[] {
  if (!Array.isArray(value)) return [];
  const items = (value as (Partial<DentistQuestion> | null)[]).flatMap((item) => {
    const text = cleanLine(item?.text, MAX_QUESTION_LENGTH);
    return item && isId(item.id) && text ? [{ id: item.id, text, asked: item.asked === true }] : [];
  });
  return byId(items).slice(0, MAX_QUESTIONS);
}

export const openQuestions = (questions: readonly DentistQuestion[]) => questions.filter((question) => !question.asked);
