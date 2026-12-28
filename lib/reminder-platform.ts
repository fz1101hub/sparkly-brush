import { LocalizedError } from "@/lib/localized-error";
import type { ReminderAdapter, ReminderTap } from "@/lib/reminders";

// Web has no scheduled local notifications: reminders exist only in the installed app.
export const reminderAdapter: ReminderAdapter = {
  available: false,
  pendingLimit: null,
  replace: async (_id, settings) => {
    if (settings.enabled) throw new LocalizedError("reminders.error.unavailable");
  },
};

export function subscribeReminderTap(
  _listener: (tap: ReminderTap) => void,
): () => void {
  return () => {};
}

/** Web has no scheduled notifications: the dentist countdown stays on the Today screen. */
export async function scheduleDentistReminder(
  _profileId: string,
  _at: number | null,
  _text: { title: string; body: string; channel: string },
): Promise<void> {}

/** Web: the times of a cure stay on the Today screen. */
export async function scheduleCureReminders(
  _profileId: string,
  _doses: readonly { at: number; what: string }[],
  _text: { title: string; channel: string },
): Promise<void> {}

/** Web: the weekly summary stays in the parent area and on Today on Sunday evening. */
export async function scheduleWeeklySummary(
  _profileId: string,
  _at: number | null,
  _text: { title: string; body: string; channel: string },
): Promise<void> {}

/** Nothing to ask for: the reminders of the web version stay on the screen. */
export async function requestNotifications(_channel: string): Promise<boolean> {
  return true;
}

export async function cancelAllNotifications(): Promise<void> {}
