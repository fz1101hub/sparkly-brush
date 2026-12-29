import type { BrushSession } from "@/lib/brush-types";
import { sessionDateKey, sessionSlot } from "@/lib/day-progress";
import type { Extras } from "@/lib/extras";

type Recorded = Pick<Extras, "offlineToday" | "protectedDays">;

/**
 * The brushings done from that day on, once for each moment («2026-12-28 evening»): two in a row
 * are worth one. Those recorded without the app count too; of a past day only that there was one.
 */
export function brushingMoments(history: readonly BrushSession[], { offlineToday, protectedDays }: Recorded, since: string): Set<string> {
  const moments = new Set<string>();
  for (const session of history) {
    const day = sessionDateKey(session);
    if (session.completed && session.source !== "demo" && day >= since) moments.add(`${day} ${sessionSlot(session)}`);
  }
  for (const { day, reason } of protectedDays) {
    if (reason !== "offline" || day < since) continue;
    if (day !== offlineToday?.day) moments.add(`${day} offline`);
    else for (const moment of ["morning", "evening"] as const) if (offlineToday[moment]) moments.add(`${day} ${moment}`);
  }
  return moments;
}
