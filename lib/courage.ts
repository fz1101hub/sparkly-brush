import type { DentalRecord } from "@/lib/reports";

/**
 * The courage medals: one for each day at the dentist's written in the booklet, whatever was done
 * there. The child earns it by going, not by how it went.
 */
export function courageMedals(records: readonly DentalRecord[], today: string): string[] {
  return [...new Set(records.map((record) => record.day))].filter((day) => day <= today).sort();
}

export const newMedals = (medals: readonly string[], seen: readonly string[]): string[] => medals.filter((day) => !seen.includes(day));
