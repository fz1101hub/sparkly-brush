import { parseLocalDateKey, localDateKey } from "@/lib/day-progress";
import type { DentistVisit } from "@/lib/dental-care";
import type { ClinicHeader } from "@/lib/reports";

/**
 * The dentist visit as an event of the phone's calendar, and as a file (.ics) for the other parent.
 * Only when and where: nothing about the child's teeth leaves the app with it.
 */
export type VisitEvent = { title: string; start: Date; end: Date; allDay: boolean; location: string; phone: string };

const HOUR = 3_600_000;

/** Without a time it takes the whole day: at noon, far from the days before and after. */
export function visitEvent(visit: DentistVisit, clinic: ClinicHeader, title: string): VisitEvent {
  const day = parseLocalDateKey(visit.day);
  const [hour, minute] = (visit.time ?? "12:00").split(":").map(Number);
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
  return {
    title,
    start,
    end: new Date(start.getTime() + HOUR),
    allDay: visit.time === undefined,
    location: [clinic.name, clinic.address].filter(Boolean).join(", "),
    phone: clinic.phone,
  };
}

/** Android counts a whole day in universal time: noon in New Zealand is still the day before there. */
export function wholeDayInUtc({ start }: VisitEvent): { start: Date; end: Date } {
  const noon = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate(), 12);
  return { start: new Date(noon), end: new Date(noon + HOUR) };
}

const escapeText = (text: string) => text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
const utc = (date: Date) => `${date.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;
const dateOnly = (date: Date) => localDateKey(date.getTime()).replace(/-/g, "");

const bytesOf = (char: string) => {
  const code = char.codePointAt(0)!;
  return code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
};
/** The format wants lines of at most 75 bytes; the rest goes on after a space. */
function fold(line: string): string {
  let bytes = 0;
  let folded = "";
  for (const char of line) {
    if (bytes + bytesOf(char) > 74) {
      folded += "\r\n ";
      bytes = 1;
    }
    folded += char;
    bytes += bytesOf(char);
  }
  return folded;
}

/** `now`: when it was made; a new file for the same day replaces the event, where the calendar can. */
export function visitIcs(event: VisitEvent, uid: string, now: number): string {
  const nextDay = new Date(event.start.getFullYear(), event.start.getMonth(), event.start.getDate() + 1, 12);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sparkly Brush//Visit//EN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${utc(new Date(now))}`,
    `SEQUENCE:${Math.floor(now / 1000) % 2_000_000_000}`,
    ...(event.allDay
      ? [`DTSTART;VALUE=DATE:${dateOnly(event.start)}`, `DTEND;VALUE=DATE:${dateOnly(nextDay)}`]
      : [`DTSTART:${utc(event.start)}`, `DTEND:${utc(event.end)}`]),
    `SUMMARY:${escapeText(event.title)}`,
    ...(event.location ? [`LOCATION:${escapeText(event.location)}`] : []),
    ...(event.phone ? [`DESCRIPTION:${escapeText(event.phone)}`] : []),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(event.title)}`,
    // The evening before a whole day, the same hour of the day before a visit with its time.
    `TRIGGER:${event.allDay ? "-PT6H" : "-P1D"}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}
