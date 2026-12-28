import { useEffect, useEffectEvent, useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { useBrush } from "@/contexts/brush-context";
import { useFamily } from "@/contexts/family-context";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { getBrushStorage } from "@/lib/brush-storage";
import { errorText } from "@/lib/localized-error";
import { useParentGate } from "@/contexts/parent-gate-context";
import { usePreferences } from "@/contexts/preferences-context";
import { localDateKey } from "@/lib/day-progress";
import { getExtrasStorage } from "@/lib/extras";
import { offlineBrushing } from "@/lib/offline-brushing";
import { familyCureReminders } from "@/lib/cure";
import { doneTodayFrom, plannedDoses, SNOOZE_MINUTES, withOffline, type DoneToday } from "@/lib/reminder-plan";
import { getReminderService, reminderText, type ReminderTap } from "@/lib/reminders";
import { reminderAdapter, scheduleCureReminders, scheduleDentistReminder, scheduleWeeklySummary, subscribeReminderTap } from "@/lib/reminder-platform";
import { nextSummaryAt } from "@/lib/weekly";
import { useExtras } from "@/contexts/extras-context";
import { dentistReminderAt } from "@/lib/dental-care";

/** What a child who is not on screen already brushed today, from their own records. */
async function siblingDone(profileId: string): Promise<DoneToday> {
  const sessions = await getBrushStorage(profileId).loadHistoryBundle().then((bundle) => bundle.recentHistory, () => []);
  const offline = await getExtrasStorage(profileId).load().then((record) => record.offlineToday, () => null);
  return withOffline(doneTodayFrom(sessions, Date.now()), offline, Date.now());
}

/** Keeps every child's scheduled reminders in step and opens the child a reminder was for. */
export function ReminderLifecycle() {
  const family = useFamily();
  const colors = useColors();
  const router = useRouter();
  const { locale, t } = useI18n();
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { requireParent } = useParentGate();
  const { ready: preferencesReady } = usePreferences();
  const { extras, apply, ready: extrasReady } = useExtras();
  const { profiles, switchProfile } = family;
  const activeId = family.active.id;
  const activeName = family.active.name;
  const { history, demoMode } = useBrush();
  // Real sessions only: a demo session must not silence tonight's reminder.
  const today = useCurrentDayTimestamp();
  const done = withOffline(doneTodayFrom(demoMode ? [] : history, today), extras.offlineToday, today);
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
        await getReminderService(profile.id).reconcile(
          reminderText(t, profile.name), reminderAdapter, false, await siblingDone(profile.id), children,
        );
      })().catch(() => {});
    }
  }, [activeId, children, locale, profiles, t, today]);

  // The dentist visit of the active child (voce 32): set in the family area or restored.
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

  // The times of the dentist's cures still to give, for a few days ahead: every child's, or those of
  // a child whose profile nobody opens would stop in the middle of the cure.
  const { cures } = extras;
  useEffect(() => {
    if (!extrasReady) return;
    let current = true;
    void Promise.all(profiles.map(async ({ id }) => ({
      id,
      cures: id === activeId ? cures : await getExtrasStorage(id).load().then((record) => record.cures, () => null),
    }))).then(async (children) => {
      if (!current) return;
      // A child who cannot be read now keeps the notifications already planned.
      const readable = children.flatMap(({ id, cures: own }) => (own ? [{ id, cures: own }] : []));
      await Promise.all(familyCureReminders(readable, Date.now(), plannedDoses(reminderAdapter.pendingLimit)).map(({ id, doses }) => scheduleCureReminders(id, doses, {
        title: t("cure.notification", { name: profiles.find((profile) => profile.id === id)!.name }),
        channel: t("reminders.channel.normal"),
      })));
    }).catch(() => {});
    return () => {
      current = false;
    };
  }, [activeId, cures, extrasReady, locale, profiles, t, today]);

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

  // The buttons under a reminder act on the child it was for, without switching the profile.
  const act = useEffectEvent((tap: ReminderTap, name: string) => {
    const { profileId: id, moment, day } = tap;
    if (!moment || !day) return;
    const service = getReminderService(id);
    const text = reminderText(t, name);
    if (tap.action === "snooze") {
      // Yesterday's reminder still in the list: its brushing cannot be asked for any more.
      if (day !== localDateKey(Date.now())) return;
      void (async () => {
        await service.snooze(moment, text, reminderAdapter, id === activeId ? done : await siblingDone(id), children);
        setNotice(t("reminders.snoozed", { name, minutes: SNOOZE_MINUTES }));
      })().catch(setError);
      return;
    }
    requireParent(() => {
      void (async () => {
        if (id === activeId) await apply((previous) => offlineBrushing(previous, day, moment));
        else {
          const storage = getExtrasStorage(id);
          await storage.save(offlineBrushing(await storage.load(), day, moment));
          await service.reconcile(text, reminderAdapter, false, await siblingDone(id), children);
        }
        setNotice(t(moment === "morning" ? "reminders.doneMorning" : "reminders.doneEvening", { name }));
      })().catch(setError);
    });
  });

  // A button can open a closed app: until the settings are read the parent lock still looks off.
  // The tap is not lost, the subscription asks for the last one.
  useEffect(
    () =>
      !preferencesReady ? undefined : subscribeReminderTap((tap) => {
        const profile = profiles.find((p) => p.id === tap.profileId);
        if (!profile) return;
        if (tap.action !== "open") {
          act(tap, profile.name);
          return;
        }
        void (async () => {
          try {
            if (profile.id !== activeId) await switchProfile(profile.id);
            else router.replace("/(tabs)");
          } catch (caught) {
            setError(caught);
          }
        })();
      }),
    [activeId, preferencesReady, profiles, router, switchProfile],
  );

  return error || notice ? (
    <View
      testID="reminder-notice"
      accessibilityLiveRegion="polite"
      style={{
        padding: 16,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Text style={{ color: colors.foreground, fontSize: 16 }}>
        {error ? errorText(error, t, "family.switch.error.sessionActive") : notice}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setError(null);
          setNotice(null);
        }}
        style={{ minHeight: 48, justifyContent: "center" }}
      >
        <Text style={{ color: colors.primary, fontSize: 16 }}>{t("reminders.tap.dismiss")}</Text>
      </Pressable>
    </View>
  ) : null;
}
