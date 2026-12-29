import type { TranslationKey, TranslationParams } from "@/lib/i18n";
import { LocalizedError } from "@/lib/localized-error";
import { createProfileStorage, createProfileStore } from "@/lib/profile-scope";
import { localDateKey } from "@/lib/day-progress";
import {
  plannedDays,
  planReminders,
  SNOOZE_MINUTES,
  type DoneToday,
  type PlannedReminder,
  type RoutineMoment,
  type Snooze,
} from "@/lib/reminder-plan";

/** Two daily local notifications per child (from PR #10); nothing leaves the phone. */
export type ReminderSettings = {
  enabled: boolean;
  morning: string;
  evening: string;
  quiet: boolean;
  /** «Ultimo richiamo gentile» (voce 60): a second evening reminder, only if the parent wants it. */
  lastCall?: boolean;
  lastCallTime?: string;
  /** Other times on Saturday and Sunday. */
  weekend?: boolean;
  weekendMorning?: string;
  weekendEvening?: string;
};
export const DEFAULT_REMINDERS: ReminderSettings = {
  enabled: false,
  morning: "08:00",
  evening: "20:00",
  quiet: false,
  lastCall: false,
  lastCallTime: "21:00",
  weekend: false,
  weekendMorning: "09:00",
  weekendEvening: "20:30",
};
export const REMINDERS_KEY = "sparkly-brush.reminders.v1";
/** «Tra 10 minuti»: lasts ten minutes, so it stays on this phone and out of the backups. */
const SNOOZE_KEY = "sparkly-brush.reminder-snooze.v1";

/** Notification copy in the family language, prepared by the caller. */
export type ReminderText = {
  title: string;
  body: string;
  lastCallBody: string;
  channel: string;
  quietChannel: string;
  /** Buttons under the notification. */
  snoozeButton: string;
  doneButton: string;
};

export function reminderText(
  t: (key: TranslationKey, params?: TranslationParams) => string,
  name: string,
): ReminderText {
  return {
    title: t("reminders.notification.title", { name }),
    body: t("reminders.notification.body"),
    lastCallBody: t("reminders.notification.lastCallBody"),
    channel: t("reminders.channel.normal"),
    quietChannel: t("reminders.channel.quiet"),
    snoozeButton: t("reminders.action.snooze", { minutes: SNOOZE_MINUTES }),
    doneButton: t("reminders.action.done"),
  };
}

/** A tap on a reminder or on one of its buttons. */
export type ReminderTap = {
  profileId: string;
  action: "open" | "snooze" | "done";
  /** The brushing and the local day the reminder was for; null for the other notifications. */
  moment: RoutineMoment | null;
  day: string | null;
};

export type ReminderAdapter = {
  available: boolean;
  permissionGranted?: () => Promise<boolean>;
  /** How many scheduled notifications the system keeps for the whole app; null: no such limit. */
  pendingLimit: number | null;
  /** Replaces this child's scheduled reminders with the planned ones (none when disabled). */
  replace: (
    profileId: string,
    settings: ReminderSettings,
    requestPermission: boolean,
    text: ReminderText,
    plan: PlannedReminder[],
  ) => Promise<void>;
};

const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function validateReminders(value: ReminderSettings): ReminderSettings {
  if (
    typeof value?.enabled !== "boolean" ||
    typeof value.quiet !== "boolean" ||
    typeof value.morning !== "string" ||
    typeof value.evening !== "string" ||
    !TIME.test(value.morning) ||
    !TIME.test(value.evening)
  ) {
    throw new LocalizedError("reminders.error.invalidTime");
  }
  if (value.morning === value.evening) throw new LocalizedError("reminders.error.sameTime");
  const lastCall = value.lastCall === true;
  const lastCallTime = typeof value.lastCallTime === "string" ? value.lastCallTime : "21:00";
  if (!TIME.test(lastCallTime)) throw new LocalizedError("reminders.error.invalidTime");
  const weekend = value.weekend === true;
  const weekendMorning = typeof value.weekendMorning === "string" ? value.weekendMorning : "09:00";
  const weekendEvening = typeof value.weekendEvening === "string" ? value.weekendEvening : "20:30";
  if (!TIME.test(weekendMorning) || !TIME.test(weekendEvening)) throw new LocalizedError("reminders.error.invalidTime");
  if (weekend && weekendMorning === weekendEvening) throw new LocalizedError("reminders.error.sameTime");
  if (lastCall && (lastCallTime <= value.evening || (weekend && lastCallTime <= weekendEvening))) {
    throw new LocalizedError("reminders.error.lastCallBeforeEvening");
  }
  return {
    enabled: value.enabled,
    morning: value.morning,
    evening: value.evening,
    quiet: value.quiet,
    lastCall,
    lastCallTime,
    weekend,
    weekendMorning,
    weekendEvening,
  };
}

/** The dated reminders of the next days, leaving out today's brushings already done (voce 59). */
export function reminderPlan(profileId: string, settings: ReminderSettings, now: number, doneToday?: DoneToday, days?: number, snooze?: Snooze | null): PlannedReminder[] {
  return planReminders(
    profileId,
    {
      enabled: settings.enabled,
      morning: settings.morning,
      evening: settings.evening,
      lastCall: settings.lastCall === true,
      lastCallTime: settings.lastCallTime ?? "21:00",
      weekend: settings.weekend === true
        ? { morning: settings.weekendMorning ?? "09:00", evening: settings.weekendEvening ?? "20:30" }
        : null,
    },
    now,
    doneToday,
    days,
    snooze,
  );
}

export function reminderIdentifiers(profileId: string): [string, string] {
  return [`brushlings-${profileId}-morning`, `brushlings-${profileId}-evening`];
}

export const getReminderService = createProfileStore((profileId: string) => {
  const storage = createProfileStorage(profileId);
  let queue: Promise<unknown> = Promise.resolve();
  const load = async (): Promise<ReminderSettings> => {
    const raw = await storage.getItem(REMINDERS_KEY);
    if (!raw) return { ...DEFAULT_REMINDERS };
    let parsed: ReminderSettings;
    try {
      parsed = JSON.parse(raw) as ReminderSettings;
    } catch {
      throw new LocalizedError("reminders.error.unreadable");
    }
    return validateReminders(parsed);
  };
  const serialize = <T,>(operation: () => Promise<T>) => {
    const next = queue.then(operation, operation);
    queue = next.catch(() => {});
    return next;
  };
  const loadSnooze = async (): Promise<Snooze | null> => {
    try {
      const value = JSON.parse((await storage.getItem(SNOOZE_KEY)) ?? "null") as Snooze | null;
      return value && (value.moment === "morning" || value.moment === "evening")
        && typeof value.day === "string" && Number.isFinite(value.at)
        ? value
        : null;
    } catch {
      return null;
    }
  };
  const replace = async (
    settings: ReminderSettings, requestPermission: boolean, text: ReminderText, adapter: ReminderAdapter,
    doneToday: DoneToday | undefined, children: number,
  ) => adapter.replace(
    profileId, settings, requestPermission, text,
    reminderPlan(profileId, settings, Date.now(), doneToday, plannedDays(children, adapter.pendingLimit), await loadSnooze()),
  );
  const listeners = new Set<(settings: ReminderSettings) => void>();
  return {
    load,
    /** Told when a backup restore replaces the settings, so an open settings screen reloads. */
    subscribe: (listener: (settings: ReminderSettings) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /**
     * Re-schedules what is saved, e.g. after a reinstall, a language change or a restore (which
     * may ask for the notification permission on a new phone). `children`: how many share the
     * phone's limit of pending notifications.
     */
    reconcile: (text: ReminderText, adapter: ReminderAdapter, requestPermission = false, doneToday?: DoneToday, children = 1) =>
      serialize(async () => {
        if (!adapter.available) return;
        await replace(await load(), requestPermission, text, adapter, doneToday, children);
      }),
    /** «Tra 10 minuti» on a reminder: that brushing is asked for once more, unless it is done first. */
    snooze: (moment: RoutineMoment, text: ReminderText, adapter: ReminderAdapter, doneToday?: DoneToday, children = 1) =>
      serialize(async () => {
        if (!adapter.available) return;
        const now = Date.now();
        const snooze: Snooze = { moment, day: localDateKey(now), at: now + SNOOZE_MINUTES * 60_000 };
        await storage.setItem(SNOOZE_KEY, JSON.stringify(snooze));
        await replace(await load(), false, text, adapter, doneToday, children);
      }),
    /** Stores a backup's settings without scheduling: `reconcile` schedules them afterwards. */
    restoreSettings: (settings: ReminderSettings) =>
      serialize(async () => {
        const next = validateReminders(settings);
        await storage.setItem(REMINDERS_KEY, JSON.stringify(next));
        listeners.forEach((listener) => listener(next));
      }),
    save: (settings: ReminderSettings, text: ReminderText, adapter: ReminderAdapter, doneToday?: DoneToday, children = 1) =>
      serialize(async () => {
        const next = validateReminders(settings);
        if (next.enabled && !adapter.available) throw new LocalizedError("reminders.error.unavailable");
        const previous = await load().catch(() => ({ ...DEFAULT_REMINDERS }));
        try {
          await replace(next, true, text, adapter, doneToday, children);
          await storage.setItem(REMINDERS_KEY, JSON.stringify(next));
        } catch (error) {
          try {
            await replace(previous, false, text, adapter, doneToday, children);
          } catch {
            throw new LocalizedError("reminders.error.rollbackFailed");
          }
          throw error;
        }
        return next;
      }),
  };
});
