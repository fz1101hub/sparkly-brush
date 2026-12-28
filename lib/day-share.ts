import type { BrushSession } from "@/lib/brush-types";
import { dayDifference, isCalendarDay, isUtcOffsetMinutes, localDateKey } from "@/lib/day-progress";
import { cleanLine } from "@/lib/dental-notes";
import { sanitizeDeviceSessionId } from "@/lib/device-identity";
import { decodeCode, encodeCode } from "@/lib/share-code";

/**
 * «La giornata all'altro genitore»: today's brushings of one child inside a message. The other
 * parent pastes the message in the app and what is missing there is added; nothing goes through a
 * server. What arrives was typed or changed by anyone: everything is checked again.
 */
const PREFIX = "SBG1-";
const CODE = /SBG1-[A-Za-z0-9_-]+\.[0-9a-z]{4}/;
const MAX_NAME = 40;
const MAX_SESSIONS = 12;
/** The shortest length asked for; the E2E build brushes for five seconds. */
const MIN_TARGET_SECONDS = process.env.EXPO_PUBLIC_E2E === "1" ? 5 : 30;
/** An older message was forgotten in the chat: it would only surprise. */
export const SHARE_DAYS = 7;
const ID = /^[\w:.-]{1,80}$/;

export type SharedDay = { name: string; day: string; sessions: BrushSession[]; offline: { morning: boolean; evening: boolean } };

const CONFIDENCE = { e: "exact", r: "reconstructed", a: "approximate" } as const;

/** Today's real brushings, the oldest first. */
export function sessionsOfDay(history: readonly BrushSession[], day: string): BrushSession[] {
  return history
    .filter((session) => session.source !== "demo" && localDateKey(session.startedAt) === day)
    .sort((first, second) => first.startedAt - second.startedAt)
    .slice(-MAX_SESSIONS);
}

export function dayCode({ name, day, sessions, offline }: SharedDay): string {
  const rows = sessions.map((session) => [
    sanitizeDeviceSessionId(session.id),
    session.startedAt,
    Math.round(session.durationSeconds),
    session.targetSeconds,
    session.completed ? 1 : 0,
    session.source === "device" ? "d" : "m",
    (session.timeConfidence ?? "").slice(0, 1),
    session.deviceSessionId ?? "",
    session.utcOffsetMinutes ?? "",
  ].join(","));
  const without = `${offline.morning ? "m" : ""}${offline.evening ? "e" : ""}`;
  return encodeCode(PREFIX, [encodeURIComponent(cleanLine(name, MAX_NAME)), day, without, ...rows].join("|"));
}

function readSession(row: string, now: number): BrushSession | null {
  const [id, start, duration, target, completed, source, confidence, record, offset, ...more] = row.split(",");
  const startedAt = Number(start);
  const durationSeconds = Number(duration);
  const targetSeconds = Number(target);
  if (more.length || !ID.test(id) || !["d", "m"].includes(source)) return null;
  // One hour of difference between two clocks is fine; tomorrow is not.
  if (!Number.isInteger(startedAt) || startedAt > now + 3_600_000 || startedAt < now - (SHARE_DAYS + 1) * 86_400_000) return null;
  if (!Number.isInteger(durationSeconds) || durationSeconds < 1 || durationSeconds > 3_600) return null;
  if (!Number.isInteger(targetSeconds) || targetSeconds < MIN_TARGET_SECONDS || targetSeconds > 600) return null;
  const sure = CONFIDENCE[confidence as keyof typeof CONFIDENCE];
  const deviceSessionId = record ? Number(record) : undefined;
  if (deviceSessionId !== undefined && (!Number.isInteger(deviceSessionId) || deviceSessionId < 0 || deviceSessionId > 65_535)) return null;
  const utcOffsetMinutes = offset ? Number(offset) : undefined;
  return {
    id,
    startedAt,
    rewardPolicy: "completed-only",
    durationSeconds,
    targetSeconds,
    completed: completed === "1" && durationSeconds >= Math.min(targetSeconds, 120) * 0.9,
    source: source === "d" ? "device" : "manual",
    ...(sure ? { timeConfidence: sure } : {}),
    ...(deviceSessionId === undefined ? {} : { deviceSessionId }),
    ...(isUtcOffsetMinutes(utcOffsetMinutes) ? { utcOffsetMinutes } : {}),
  };
}

export type ReadDay = { shared: SharedDay } | { problem: "missing" | "broken" | "old" };

/** `message`: all the text of the message, with the code somewhere inside. */
export function readDayMessage(message: string, now: number): ReadDay {
  // Some chats slip invisible characters in long words.
  const clean = message.replace(/[\u200b-\u200f\u2060\ufeff]/g, "");
  const found = clean.match(CODE)?.[0];
  if (!found) return { problem: clean.includes(PREFIX) ? "broken" : "missing" };
  const text = decodeCode(PREFIX, found);
  if (text === null) return { problem: "broken" };
  const [name, day, without, ...rows] = text.split("|");
  if (!isCalendarDay(day ?? "") || rows.length > MAX_SESSIONS) return { problem: "broken" };
  const age = dayDifference(day, localDateKey(now));
  if (age > SHARE_DAYS) return { problem: "old" };
  const sessions = rows.map((row) => readSession(row, now));
  if (age < -1 || sessions.includes(null)) return { problem: "broken" };
  try {
    return {
      shared: {
        name: cleanLine(decodeURIComponent(name), MAX_NAME),
        day,
        sessions: sessions as BrushSession[],
        offline: { morning: without.includes("m"), evening: without.includes("e") },
      },
    };
  } catch {
    return { problem: "broken" };
  }
}
