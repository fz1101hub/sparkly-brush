import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";
import { requestWidgetUpdate } from "react-native-android-widget";

import { useBrush } from "@/contexts/brush-context";
import { useOptionalFamily } from "@/contexts/family-context-value";
import { useI18n } from "@/contexts/locale-context";
import { useSmileStreak } from "@/hooks/use-smile-streak";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey } from "@/lib/day-progress";
import { doneTodayFrom } from "@/lib/reminder-plan";
import { widgetView, type WidgetSummary } from "@/lib/widget-summary";
import { StreakWidget } from "@/widgets/streak-widget";
import { WIDGET_SUMMARY_KEY } from "@/widgets/widget-task-handler";

/**
 * Keeps the Android home-screen widget (voce 42) in step with the active child: the streak and
 * the next brushing, saved for the widget's headless task and redrawn after every session.
 */
export function WidgetSync() {
  const { t } = useI18n();
  const family = useOptionalFamily();
  const { history, demoMode } = useBrush();
  const streak = useSmileStreak();
  const today = useCurrentDayTimestamp();
  const name = family?.active.name ?? "";

  useEffect(() => {
    if (demoMode) return;
    const summary: WidgetSummary = {
      name,
      streak: streak.days,
      streakLabel: t("widget.streak", { count: streak.days }),
      day: localDateKey(today),
      ...doneTodayFrom(history, today),
      texts: { allDone: t("widget.allDone"), nextMorning: t("widget.nextMorning"), nextEvening: t("widget.nextEvening") },
      title: "Sparkly Brush",
      tap: t("widget.tap"),
    };
    void AsyncStorage.setItem(WIDGET_SUMMARY_KEY, JSON.stringify(summary))
      .then(() => requestWidgetUpdate({ widgetName: "Streak", renderWidget: () => <StreakWidget view={widgetView(summary, Date.now())} /> }))
      .catch(() => undefined);
  }, [demoMode, history, name, streak.days, t, today]);

  return null;
}
