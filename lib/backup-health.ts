import { createFamilyRecord } from "@/lib/family-record";

/**
 * Is there a recent family file outside this phone? The app cannot see where a shared file ends
 * up, so it remembers when one was handed over and when one was tried and opened.
 */
export const BACKUP_OLD_AFTER_MS = 30 * 86_400_000;
/** Before this many brushings there is little to lose, and nothing is said. */
export const BACKUP_WORTH_SESSIONS = 14;

/** `snoozedAt`: when the parent asked to be reminded a month later. */
export type BackupHealth = { version: 1; sharedAt: number | null; checkedAt: number | null; snoozedAt: number | null };
const time = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null);

export const backupHealthRecord = createFamilyRecord<BackupHealth>("brushlings.backup-health.v1", (raw) => {
  const value = raw as Partial<BackupHealth> | null;
  return { version: 1, sharedAt: time(value?.sharedAt), checkedAt: time(value?.checkedAt), snoozedAt: time(value?.snoozedAt) };
});

/** A file made at `madeAt` was handed to another app; an older one does not count more. */
export const noteShared = (madeAt: number) => backupHealthRecord.change((previous) => ({ ...previous, sharedAt: Math.max(previous.sharedAt ?? 0, madeAt) }));

/** `copiedAt`: the automatic copy in a folder of the parent's, when it works. */
export function lastOutside(health: BackupHealth, copiedAt: number | null): number | null {
  const times = [health.sharedAt, copiedAt].filter((value): value is number => value !== null);
  return times.length ? Math.max(...times) : null;
}

/** A date in the future means the clock was wrong then: nothing certain, so it is old. */
export function backupIsOld(outside: number | null, now: number): boolean {
  return outside === null || outside > now + 86_400_000 || now - outside >= BACKUP_OLD_AFTER_MS;
}
