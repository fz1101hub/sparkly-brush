import { cleanLine } from "@/lib/dental-notes";

/**
 * «Scheda salute»: what a dentist or a doctor must know at once. Written by the parent, never
 * interpreted by the app; it goes in the report and, if the parent wants, in the first-aid page.
 */
export const HEALTH_FIELDS = ["allergies", "medicines", "conditions", "tell"] as const;
export type HealthField = (typeof HEALTH_FIELDS)[number];
export type HealthCard = Record<HealthField, string> & { inFirstAid: boolean };
export const EMPTY_HEALTH_CARD: HealthCard = { allergies: "", medicines: "", conditions: "", tell: "", inFirstAid: true };
export const MAX_HEALTH_TEXT = 300;

export function normalizeHealthCard(value: unknown): HealthCard {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<HealthCard>;
  return {
    ...(Object.fromEntries(HEALTH_FIELDS.map((field) => [field, cleanLine(raw[field], MAX_HEALTH_TEXT)])) as Record<HealthField, string>),
    inFirstAid: raw.inFirstAid !== false,
  };
}

export const healthRows = (card: HealthCard) => HEALTH_FIELDS.filter((field) => card[field]).map((field) => ({ field, text: card[field] }));

/** An allergy written on one phone only must never disappear: two different texts are both kept. */
export function mergeHealthCards(mine: HealthCard, theirs: HealthCard): HealthCard {
  const both = (first: string, second: string) => {
    if (!first || second.toLocaleLowerCase().includes(first.toLocaleLowerCase())) return second;
    return !second || first.toLocaleLowerCase().includes(second.toLocaleLowerCase()) ? first : `${first}; ${second}`;
  };
  return {
    ...(Object.fromEntries(HEALTH_FIELDS.map((field) => [field, both(mine[field], theirs[field])])) as Record<HealthField, string>),
    inFirstAid: mine.inFirstAid,
  };
}
