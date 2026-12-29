import { createEventInCalendarAsync } from "expo-calendar/legacy";
import { Platform } from "react-native";

import { wholeDayInUtc, type VisitEvent } from "@/lib/visit-event";

/**
 * The calendar's own form, already filled in: the parent saves it there. The app asks no permission
 * and never reads the calendar. false: the form did not open (iOS 16, or no calendar on the phone).
 */
export const canOpenCalendar = true;

export async function openInCalendar(event: VisitEvent): Promise<boolean> {
  const { start, end } = event.allDay && Platform.OS === "android" ? wholeDayInUtc(event) : event;
  try {
    await createEventInCalendarAsync({
      title: event.title,
      startDate: start,
      endDate: end,
      allDay: event.allDay,
      location: event.location || undefined,
      notes: event.phone || undefined,
      // Minutes from the start; Android lets the parent choose in the form.
      alarms: [{ relativeOffset: event.allDay ? -360 : -1440 }],
    });
    return true;
  } catch {
    return false;
  }
}
