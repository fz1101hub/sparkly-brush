import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { LocalizedError } from "@/lib/localized-error";
import { localDateKey } from "@/lib/day-progress";
import { momentOf, reminderIdPrefix } from "@/lib/reminder-plan";
import { reminderIdentifiers, type ReminderAdapter, type ReminderTap } from "@/lib/reminders";

const NORMAL_CHANNEL = "brushlings-routine";
const QUIET_CHANNEL = "brushlings-routine-quiet";
/** The buttons under a reminder (no "-" or ":" in a category name). */
const ROUTINE_CATEGORY = "brushlingsRoutine";
const SNOOZE_ACTION = "snooze";
const DONE_ACTION = "done";

Notifications.setNotificationHandler({
  handleNotification: async (notification) => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: notification.request.content.data?.quiet !== true,
    shouldSetBadge: false,
  }),
});

const isAllowed = (permission: Notifications.NotificationPermissionsStatus) =>
  permission.granted
  || permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;

async function allowed(ask: boolean): Promise<boolean> {
  let permission = await Notifications.getPermissionsAsync();
  if (!isAllowed(permission) && ask && permission.canAskAgain) {
    permission = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
  }
  return isAllowed(permission);
}

/** Android drops a notification whose channel does not exist, and asks permission only once there is one. */
async function createChannel(name: string): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(NORMAL_CHANNEL, {
    name,
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: "default",
  });
}

/** For the options outside the daily reminders (dentist visit, weekly summary), when they are turned on. */
export async function requestNotifications(channel: string): Promise<boolean> {
  try {
    await createChannel(channel);
    return await allowed(true);
  } catch {
    return false;
  }
}

/**
 * This child's reminders: the daily ones of earlier versions and the dated ones planned since
 * 27 October 2026 (voce 59), all named after the profile.
 */
async function cancelAll(profileId: string): Promise<void> {
  const prefix = reminderIdPrefix(profileId);
  const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  const ids = new Set([
    ...reminderIdentifiers(profileId),
    ...scheduled.map((item) => item.identifier).filter((id) => id.startsWith(prefix)),
  ]);
  await Promise.all([...ids].map((id) => Notifications.cancelScheduledNotificationAsync(id)));
}

export const reminderAdapter: ReminderAdapter = {
  available: true,
  pendingLimit: Platform.OS === "ios" ? 64 : null,
  permissionGranted: async () => isAllowed(await Notifications.getPermissionsAsync()),
  replace: async (profileId, settings, requestPermission, text, plan) => {
    if (!settings.enabled) {
      await cancelAll(profileId);
      return;
    }
    await createChannel(text.channel);
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(QUIET_CHANNEL, {
        name: text.quietChannel,
        importance: Notifications.AndroidImportance.LOW,
        sound: null,
        enableVibrate: false,
      });
    }
    if (!(await allowed(requestPermission))) {
      await cancelAll(profileId);
      throw new LocalizedError("reminders.error.permissionDenied");
    }
    // Both open the app: on Android a button that does not is lost when the app was closed.
    await Notifications.setNotificationCategoryAsync(ROUTINE_CATEGORY, [
      { identifier: SNOOZE_ACTION, buttonTitle: text.snoozeButton, options: { opensAppToForeground: true } },
      { identifier: DONE_ACTION, buttonTitle: text.doneButton, options: { opensAppToForeground: true } },
    ]).catch(() => undefined);
    await cancelAll(profileId);
    for (const reminder of plan) {
      await Notifications.scheduleNotificationAsync({
        identifier: reminder.id,
        content: {
          title: text.title,
          body: reminder.slot === "lastCall" ? text.lastCallBody : text.body,
          sound: settings.quiet ? false : "default",
          categoryIdentifier: ROUTINE_CATEGORY,
          data: {
            brushlingsProfile: profileId,
            quiet: settings.quiet,
            moment: momentOf(reminder.slot),
            day: localDateKey(reminder.at),
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(reminder.at),
          channelId: settings.quiet ? QUIET_CHANNEL : NORMAL_CHANNEL,
        },
      });
    }
  },
};

const handledResponses = new Set<string>();

/** Opening a reminder switches to the child it was scheduled for; its buttons say what to do. */
export function subscribeReminderTap(
  listener: (tap: ReminderTap) => void,
): () => void {
  let active = true;
  const receive = (response: Notifications.NotificationResponse | null) => {
    const data = response?.notification.request.content.data;
    const id = data?.brushlingsProfile;
    if (!active || !response || typeof id !== "string") return;
    const key = `${response.notification.request.identifier}:${response.notification.date}`;
    if (handledResponses.has(key)) return;
    handledResponses.add(key);
    if (handledResponses.size > 32) {
      const oldest = handledResponses.values().next().value;
      if (oldest !== undefined) handledResponses.delete(oldest);
    }
    const action = response.actionIdentifier === SNOOZE_ACTION || response.actionIdentifier === DONE_ACTION
      ? response.actionIdentifier
      : "open";
    const moment = data?.moment === "morning" || data?.moment === "evening" ? data.moment : null;
    listener({ profileId: id, action: moment ? action : "open", moment, day: typeof data?.day === "string" ? data.day : null });
    // A button does not take the notification away by itself on Android.
    if (action !== "open") void Notifications.dismissNotificationAsync(response.notification.request.identifier).catch(() => {});
    void Notifications.clearLastNotificationResponseAsync().catch(() => {});
  };
  const subscription = Notifications.addNotificationResponseReceivedListener(receive);
  void Notifications.getLastNotificationResponseAsync().then(receive).catch(() => {});
  return () => {
    active = false;
    subscription.remove();
  };
}

/** One notification per child a few days before the dentist visit (voce 32); null removes it. */
export async function scheduleDentistReminder(
  profileId: string,
  at: number | null,
  text: { title: string; body: string; channel: string },
): Promise<void> {
  const identifier = `brushlings-dentist-${profileId}`;
  await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => undefined);
  if (at === null || at <= Date.now()) return;
  if (!(await allowed(false))) return;
  await createChannel(text.channel);
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: { title: text.title, body: text.body, data: { brushlingsProfile: profileId, quiet: false } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: NORMAL_CHANNEL },
  });
}

let cureWork: Promise<void> = Promise.resolve();

/** The next times of the child's cures, in place of those planned before; none removes them all. */
export function scheduleCureReminders(
  profileId: string,
  doses: readonly { at: number; what: string }[],
  text: { title: string; channel: string },
): Promise<void> {
  // One at a time: a slower earlier plan must not come back after the newer one.
  cureWork = cureWork.catch(() => undefined).then(async () => {
    const prefix = `brushlings-cure-${profileId}-`;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
    await Promise.all(scheduled
      .filter((item) => item.identifier.startsWith(prefix))
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)));
    if (!doses.length || !(await allowed(false))) return;
    await createChannel(text.channel);
    for (const [index, dose] of doses.entries()) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${prefix}${index}`,
        content: { title: text.title, body: dose.what, data: { brushlingsProfile: profileId, quiet: false } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(dose.at), channelId: NORMAL_CHANNEL },
      });
    }
  });
  return cureWork;
}

/** Sunday-evening notification with the weekly summary (voce 31); null cancels it. */
export async function scheduleWeeklySummary(
  profileId: string,
  at: number | null,
  text: { title: string; body: string; channel: string },
): Promise<void> {
  const identifier = `brushlings-weekly-${profileId}`;
  await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => undefined);
  if (at === null || at <= Date.now()) return;
  if (!(await allowed(false))) return;
  await createChannel(text.channel);
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: { title: text.title, body: text.body, data: { brushlingsProfile: profileId, quiet: false } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: NORMAL_CHANNEL },
  });
}

/** Every scheduled reminder of every child (voce 70, delete all family data). */
export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
