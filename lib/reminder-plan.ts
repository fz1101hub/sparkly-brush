import type { BrushSession } from "@/lib/brush-types";
import { isEvening, isMorning, localDateKey, sameLocalDay } from "@/lib/day-progress";

/**
 * The reminders of the next days as single dated notifications instead of a daily repetition,
 * so that a reminder whose brushing is already done today can be left out (voce 59) and the
 * optional «ultimo richiamo gentile» (voce 60) can follow the evening one. The plan is renewed
 * every time the app starts or a session is saved; two weeks without opening the app and the
 * reminders end by themselves.
 */
export const PLANNED_DAYS = 14;

/**
 * iOS keeps 64 pending notifications for the whole app and silently drops the others
 * (`pendingLimit`): with many children fewer days are planned for each. Twenty places stay free for
 * the visits, the weekly summaries and the cures.
 */
const KEPT_FREE = 20;
/** The next times of the family's cures: some days, renewed every time the app opens. */
export const plannedDoses = (pendingLimit: number | null) => (pendingLimit === null ? 60 : 14);

export function plannedDays(children: number, pendingLimit: number | null): number {
  if (pendingLimit === null) return PLANNED_DAYS;
  return Math.max(1, Math.min(PLANNED_DAYS, Math.floor((pendingLimit - KEPT_FREE) / (Math.max(1, children) * 3))));
}

export type ReminderSlot = "morning" | "evening" | "lastCall";
export type PlannedReminder = { id: string; slot: ReminderSlot; at: number };

export type PlanSettings = {
  enabled: boolean;
  morning: string;
  evening: string;
  lastCall: boolean;
  lastCallTime: string;
  /** Other times on Saturday and Sunday; null: the same all week. */
  weekend?: { morning: string; evening: string } | null;
};

/** Which of today's routine brushings are already done. */
export type DoneToday = { morning: boolean; evening: boolean };

/** The two moments a reminder asks for; the «ultimo richiamo» belongs to the evening. */
export type RoutineMoment = "morning" | "evening";
export function momentOf(slot: ReminderSlot): RoutineMoment {
  return slot === "morning" ? "morning" : "evening";
}

/** «Tra 10 minuti» on a reminder: one more notification, for that brushing of that day only. */
export const SNOOZE_MINUTES = 10;
export type Snooze = { moment: RoutineMoment; day: string; at: number };

/** Adds the brushings of today the parent recorded without the phone («Già fatto»). */
export function withOffline(
  done: DoneToday,
  offline: { day: string; morning: boolean; evening: boolean } | null,
  now: number,
): DoneToday {
  if (!offline || offline.day !== localDateKey(now)) return done;
  return { morning: done.morning || offline.morning, evening: done.evening || offline.evening };
}

/** Today's completed brushings in the morning and evening windows of the daily missions. */
export function doneTodayFrom(history: readonly BrushSession[], now: number): DoneToday {
  const today = history.filter((session) => (
    // A time the handle could not tell must not silence tonight's reminder.
    session.completed && session.timeConfidence !== "approximate" && sameLocalDay(session.startedAt, now)
  ));
  return {
    morning: today.some((session) => isMorning(session.startedAt)),
    evening: today.some((session) => isEvening(session.startedAt)),
  };
}

export function reminderIdPrefix(profileId: string): string {
  return `brushlings-${profileId}-`;
}

function at(day: Date, time: string): number {
  const [hour, minute] = time.split(":").map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute).getTime();
}

export function planReminders(
  profileId: string,
  settings: PlanSettings,
  now: number,
  doneToday: DoneToday = { morning: false, evening: false },
  days = PLANNED_DAYS,
  snooze: Snooze | null = null,
): PlannedReminder[] {
  if (!settings.enabled) return [];
  const today = new Date(now);
  const plan: PlannedReminder[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12);
    const key = localDateKey(day.getTime());
    const isToday = offset === 0;
    const weekend = day.getDay() === 0 || day.getDay() === 6 ? settings.weekend : null;
    const slots: [ReminderSlot, string, boolean][] = [
      ["morning", weekend?.morning ?? settings.morning, isToday && doneToday.morning],
      ["evening", weekend?.evening ?? settings.evening, isToday && doneToday.evening],
      ["lastCall", settings.lastCallTime, !settings.lastCall || (isToday && doneToday.evening)],
    ];
    for (const [slot, time, skip] of slots) {
      const when = at(day, time);
      if (!skip && when > now) plan.push({ id: `${reminderIdPrefix(profileId)}${slot}-${key}`, slot, at: when });
    }
  }
  if (snooze && snooze.at > now && !(snooze.day === localDateKey(now) && doneToday[snooze.moment])) {
    plan.push({ id: `${reminderIdPrefix(profileId)}snooze`, slot: snooze.moment, at: snooze.at });
  }
  return plan;
}
