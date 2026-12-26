import { localDateKey } from "@/lib/day-progress";
import type { Extras } from "@/lib/extras";
import type { RoutineMoment } from "@/lib/reminder-plan";

/**
 * «Già fatto» on a reminder: the brushing was done without the phone (voce 62). The day keeps the
 * «serie del sorriso» alive and, when it is today, the reminders still to come for that brushing
 * are left out. It gives no coins and stays out of the history, which has only timed sessions.
 */
export function offlineBrushing(extras: Extras, day: string, moment: RoutineMoment, now = Date.now()): Extras {
  const today = localDateKey(now);
  const known = extras.offlineToday?.day === today ? extras.offlineToday : { day: today, morning: false, evening: false };
  return {
    ...extras,
    protectedDays: [...extras.protectedDays.filter((item) => item.day !== day), { day, reason: "offline" }],
    offlineToday: day === today ? { ...known, [moment]: true } : extras.offlineToday,
  };
}
