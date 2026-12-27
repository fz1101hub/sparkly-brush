import type { BrushSession } from "@/lib/brush-types";
import { isEvening, isMorning, localDateKey, sameLocalDay } from "@/lib/day-progress";
import { daysToVisit, HEAD_NOTICE_DAYS, headDaysLeft, type DentistVisit } from "@/lib/dental-care";
import { checkupSoon, nextCheckup, visitToConfirm } from "@/lib/dental-plan";
import type { Extras } from "@/lib/extras";
import { inWeek, weekStart } from "@/lib/weekly";

/** What a parent wants to know at a glance about each child: today, the week, the visit, the brush. */
export type ChildOverview = {
  morning: boolean;
  evening: boolean;
  /** Complete brushings since Monday; two a day are fourteen. */
  week: number;
  /** null: no visit to come. */
  visit: (DentistVisit & { inDays: number }) | null;
  /** The day of a planned visit that is over and nobody confirmed. */
  confirmVisit: string | null;
  /** The months the dentist said are over, and no visit is written. */
  bookVisit: boolean;
  /** Days before the brush head or the manual toothbrush must change; null: never written. */
  brushDaysLeft: number | null;
};

export const WEEK_BRUSHINGS = 14;

/** `sessions`: at least those of the week. A brushing told by hand («Già fatto») counts for today. */
export function childOverview(sessions: readonly BrushSession[], extras: Extras, now: number): ChildOverview {
  const completed = sessions.filter((session) => session.completed && session.timeConfidence !== "approximate");
  const todays = completed.filter((session) => sameLocalDay(session.startedAt, now));
  const today = localDateKey(now);
  const offline = extras.offlineToday?.day === today ? extras.offlineToday : null;
  const inDays = extras.dentistVisit ? daysToVisit(extras.dentistVisit.day, now) : null;
  const brushes = [extras.headChangedOn, extras.manualBrushOn].flatMap((day) => (day ? [headDaysLeft(day, now)] : []));
  return {
    morning: offline?.morning === true || todays.some((session) => isMorning(session.startedAt)),
    evening: offline?.evening === true || todays.some((session) => isEvening(session.startedAt)),
    week: Math.min(WEEK_BRUSHINGS, completed.filter((session) => inWeek(session, weekStart(now))).length),
    visit: extras.dentistVisit && inDays !== null ? { ...extras.dentistVisit, inDays } : null,
    confirmVisit: visitToConfirm(extras.dentistVisit, today) ? extras.dentistVisit!.day : null,
    bookVisit: checkupSoon(nextCheckup(extras, today), today),
    brushDaysLeft: brushes.length ? Math.min(...brushes) : null,
  };
}

/** The brush asks for attention: two weeks before the change, as on the handle's screen. */
export const brushSoon = ({ brushDaysLeft }: ChildOverview): boolean => brushDaysLeft !== null && brushDaysLeft <= HEAD_NOTICE_DAYS;
