import type { BrushSession } from "@/lib/brush-types";
import { sanitizeDeviceSessionId } from "@/lib/device-identity";
import { MANUAL_OVERLAP_TOLERANCE_MS, sessionsOverlap } from "@/lib/session-overlap";

/**
 * Two phones of the same family (mum's and dad's) hold different brushings of the same child, and
 * some of the same ones: a record both read from the handle, a session timed by one and recorded
 * by the handle on the other. These rules say when a brushing of the other phone is already here.
 */
const DURATION_TOLERANCE_SECONDS = 2;
/** Each phone rebuilds the handle's clock in its own way. */
const SAME_RECORD_MS = 10 * 60_000;
/** Without a reliable clock only the handle's own counter tells the records apart. */
const SAME_UNDATED_RECORD_MS = 86_400_000;

type HandleRecord = Pick<BrushSession, "startedAt" | "durationSeconds" | "deviceSessionId" | "timeConfidence">;

/** The same record of the same handle, read by two phones that give it different ids. */
export function sameHandleRecord(first: HandleRecord, second: HandleRecord): boolean {
  if (first.deviceSessionId === undefined || first.deviceSessionId !== second.deviceSessionId) return false;
  if (Math.abs(first.durationSeconds - second.durationSeconds) > DURATION_TOLERANCE_SECONDS) return false;
  const undated = first.timeConfidence === "approximate" || second.timeConfidence === "approximate";
  return Math.abs(first.startedAt - second.startedAt) <= (undated ? SAME_UNDATED_RECORD_MS : SAME_RECORD_MS);
}

/** A child brushes once at a time: two dated brushings that overlap are one, seen twice. */
export function sameMoment(saved: BrushSession, incoming: BrushSession): boolean {
  if (saved.timeConfidence === "approximate" || incoming.timeConfidence === "approximate") return false;
  // Two records of the handle with different numbers are two brushings, however close.
  if (saved.deviceSessionId !== undefined && incoming.deviceSessionId !== undefined && saved.deviceSessionId !== incoming.deviceSessionId) return false;
  // An attempt left half-way never stands in for a complete brushing.
  if (incoming.completed && !saved.completed) return false;
  const tolerance = saved.source === "device" || incoming.source === "device" ? MANUAL_OVERLAP_TOLERANCE_MS : 0;
  return sessionsOverlap(saved, incoming, tolerance);
}

/** What this phone already has, asked once for each brushing of the other phone. */
export class SavedBrushings {
  private readonly ids: Set<string>;
  private readonly byRecord = new Map<number, BrushSession[]>();
  private readonly byHour = new Map<number, BrushSession[]>();

  constructor(sessions: readonly BrushSession[]) {
    // Handle sessions leave the phone under an alias: compared as they are in the file.
    this.ids = new Set(sessions.map((session) => sanitizeDeviceSessionId(session.id)));
    for (const session of sessions) {
      if (session.deviceSessionId !== undefined) this.push(this.byRecord, session.deviceSessionId, session);
      this.push(this.byHour, Math.floor(session.startedAt / 3_600_000), session);
    }
  }

  private push(map: Map<number, BrushSession[]>, key: number, session: BrushSession): void {
    const list = map.get(key);
    if (list) list.push(session);
    else map.set(key, [session]);
  }

  has(session: BrushSession): boolean {
    if (this.ids.has(sanitizeDeviceSessionId(session.id))) return true;
    if (session.deviceSessionId !== undefined && this.byRecord.get(session.deviceSessionId)?.some((saved) => sameHandleRecord(saved, session))) return true;
    const hour = Math.floor(session.startedAt / 3_600_000);
    // No brushing lasts more than an hour, so the neighbouring hours are enough.
    return [hour - 1, hour, hour + 1].some((key) => this.byHour.get(key)?.some((saved) => sameMoment(saved, session)));
  }
}
