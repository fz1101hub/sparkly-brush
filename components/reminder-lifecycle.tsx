import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useBrush } from "@/contexts/brush-context";
import { useFamily } from "@/contexts/family-context";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { getBrushStorage } from "@/lib/brush-storage";
import { errorText } from "@/lib/localized-error";
import { doneTodayFrom } from "@/lib/reminder-plan";
import { getReminderService, reminderText } from "@/lib/reminders";
import { reminderAdapter, scheduleDentistReminder, scheduleWeeklySummary, subscribeReminderTap } from "@/lib/reminder-platform";
import { nextSummaryAt } from "@/lib/weekly";
import { useExtras } from "@/contexts/extras-context";
import { dentistReminderAt } from "@/lib/dental-care";

/** Keeps every child's scheduled reminders in step and opens the child a reminder was for. */
export function ReminderLifecycle() {
  const family = useFamily();
  const colors = useColors();
  const router = useRouter();
  const { locale, t } = useI18n();
  const [error, setError] = useState<unknown>(null);
  const { profiles, switchProfile } = family;
  const activeId = family.active.id;
  const activeName = family.active.name;
  const { history, demoMode } = useBrush();
  // Real sessions only: a demo session must not silence tonight's reminder.
  const today = useCurrentDayTimestamp();
  const done = doneTodayFrom(demoMode ? [] : history, today);
  const doneMorning = done.morning;
  const doneEvening = done.evening;

  const children = profiles.length;
  // Every effect below also runs on a new day or in a new time zone (`today`): only a few days are
  // planned at a time, and an app left open for a week would otherwise fall silent.

  // Also after a language change: the scheduled copy is written in the family language.
  useEffect(() => {
    for (const profile of profiles) {
      if (profile.id === activeId) continue;
      void (async () => {
        // A sibling who already brushed is not reminded, whoever is using the phone now.
        const sessions = await getBrushStorage(profile.id).loadHistoryBundle().then((bundle) => bundle.recentHistory, () => []);
        await getReminderService(profile.id).reconcile(
          reminderText(t, profile.name), reminderAdapter, false, doneTodayFrom(sessions, Date.now()), children,
        );
      })().catch(() => {});
    }
  }, [activeId, children, locale, profiles, t, today]);

  // The dentist visit of the active child (voce 32): set in the family area or restored.
  const { extras } = useExtras();
  const visit = extras.dentistVisit;
  const visitDay = visit?.day ?? null;
  const visitNotice = visit?.noticeDays ?? null;
  useEffect(() => {
    const at = visitDay && visitNotice ? dentistReminderAt(visitDay, visitNotice) : null;
    void scheduleDentistReminder(activeId, at, {
      title: t("dentist.notification.title", { name: activeName }),
      body: t("dentist.notification.body", { count: visitNotice ?? 0 }),
      channel: t("reminders.channel.normal"),
    }).catch(() => {});
  }, [activeId, activeName, locale, t, today, visitDay, visitNotice]);

  // Weekly summary on Sunday evening (voce 31), only when the parent turned it on.
  const weeklySummary = extras.weeklySummary;
  useEffect(() => {
    void scheduleWeeklySummary(activeId, weeklySummary ? nextSummaryAt(Date.now()) : null, {
      title: t("summary.notification.title", { name: activeName }),
      body: t("summary.notification.body"),
      channel: t("reminders.channel.normal"),
    }).catch(() => {});
  }, [activeId, activeName, locale, t, today, weeklySummary]);

  // The active child's reminders skip what is already brushed today (voce 59).
  useEffect(() => {
    void getReminderService(activeId)
      .reconcile(reminderText(t, activeName), reminderAdapter, false, { morning: doneMorning, evening: doneEvening }, children)
      .catch(() => {});
  }, [activeId, activeName, children, doneEvening, doneMorning, locale, t, today]);

  useEffect(
    () =>
      subscribeReminderTap((id) => {
        if (!profiles.some((p) => p.id === id)) return;
        void (async () => {
          try {
            if (id !== activeId) await switchProfile(id);
            else router.replace("/(tabs)");
          } catch (caught) {
            setError(caught);
          }
        })();
      }),
    [activeId, profiles, router, switchProfile],
  );

  return error ? (
    <View
      accessibilityLiveRegion="polite"
      style={{
        padding: 16,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Text style={{ color: colors.foreground, fontSize: 16 }}>
        {errorText(error, t, "family.switch.error.sessionActive")}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => setError(null)}
        style={{ minHeight: 48, justifyContent: "center" }}
      >
        <Text style={{ color: colors.primary, fontSize: 16 }}>{t("reminders.tap.dismiss")}</Text>
      </Pressable>
    </View>
  ) : null;
}
