import type { VisitEvent } from "@/lib/visit-event";

/** A browser cannot open the phone's calendar: it downloads the file of the event. */
export const canOpenCalendar = false;

export async function openInCalendar(_event: VisitEvent): Promise<boolean> {
  return false;
}
