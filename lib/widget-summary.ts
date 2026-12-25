import { dayDifference, localDateKey } from "@/lib/day-progress";

/**
 * What the app saves for the Android widget (voce 42). The widget is redrawn by the system for
 * days without the app being opened, so it gets the facts of the last day known and every sentence
 * in the family's language, and chooses at that moment.
 */
export type WidgetSummary = {
  name: string;
  title: string;
  tap: string;
  /** Local day the facts below belong to. */
  day: string;
  morning: boolean;
  evening: boolean;
  streak: number;
  streakLabel: string;
  texts: { allDone: string; nextMorning: string; nextEvening: string };
};

export const EMPTY_WIDGET: WidgetSummary = {
  name: "", title: "Sparkly Brush", tap: "", day: "", morning: false, evening: false, streak: 0, streakLabel: "",
  texts: { allDone: "", nextMorning: "", nextEvening: "" },
};

export type WidgetView = { title: string; streak: string; next: string; tap: string };

export function widgetView(summary: WidgetSummary, now: number): WidgetView {
  const today = localDateKey(now);
  const current = summary.day === today;
  const morning = current && summary.morning;
  const evening = current && summary.evening;
  const { allDone, nextMorning, nextEvening } = summary.texts;
  const beforeNoon = new Date(now).getHours() < 12;
  const next = morning && evening ? allDone : evening || (!morning && beforeNoon) ? nextMorning : nextEvening;
  // After a day without news the streak may be over: better none than a wrong one.
  const known = summary.day !== "" && dayDifference(summary.day, today) <= 1;
  return {
    title: summary.name ? `${summary.title} · ${summary.name}` : summary.title,
    streak: known ? `🔥 ${summary.streak} ${summary.streakLabel}` : "😁",
    next,
    tap: summary.tap,
  };
}
