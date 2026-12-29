import { awardStickers } from "@/lib/album";
import { bandAfter } from "@/lib/brush-band";
import type { BrushSession } from "@/lib/brush-types";
import { localDateKey, sessionDateKey } from "@/lib/day-progress";
import { getExtrasStorage, MAX_BRUSHED_DAYS, type Extras } from "@/lib/extras";
import { isPerfectMonth, previousMonthKey } from "@/lib/milestones";
import { mergeMonthStats } from "@/lib/reports";
import { challengeOfWeek, challengeProgress, CHALLENGE_TARGETS, familyBossWeeks, previousWeekStart, weekStart } from "@/lib/weekly";
import { tourAfter } from "@/lib/world-tour";

const MAX_KEYS = 104;
const add = (list: readonly string[], key: string) => (list.includes(key) ? [...list] : [...list, key].sort().slice(-MAX_KEYS));

export type MotivationInputs = {
  history: readonly BrushSession[];
  familyHistories: readonly (readonly BrushSession[])[];
  completedSessions: number;
  now: number;
};

/**
 * The child's long-term records (lotto 4) to update for the sessions seen so far: Sunday and
 * seasonal stickers, won weekly challenges (this week and last), beaten family bosses, the
 * perfect month just ended, the start of the guided first week, the journey around the world and
 * the brushings with the band. Empty when nothing changes.
 */
export function motivationUpdates(extras: Extras, inputs: MotivationInputs): Partial<Extras> {
  const { history, familyHistories, completedSessions, now } = inputs;
  const updates: Partial<Extras> = {};
  const album = awardStickers(extras.album, history, extras.birthday);
  if (album) updates.album = album;
  const start = weekStart(now);
  for (const week of [previousWeekStart(start), start]) {
    const id = challengeOfWeek(week);
    const key = localDateKey(week);
    if (!extras.challengeWins.includes(key) && challengeProgress(id, history, extras.extraStepDays, week) >= CHALLENGE_TARGETS[id]) {
      updates.challengeWins = add(updates.challengeWins ?? extras.challengeWins, key);
    }
  }
  for (const week of familyBossWeeks(familyHistories, now).slice(-2)) {
    if (week.defeated && !extras.bossWins.includes(week.weekKey)) {
      updates.bossWins = add(updates.bossWins ?? extras.bossWins, week.weekKey);
    }
  }
  const month = previousMonthKey(now);
  if (!extras.perfectMonths.includes(month) && isPerfectMonth(history, month)) {
    updates.perfectMonths = add(extras.perfectMonths, month);
  }
  if (extras.discoveryStart === null && !extras.discoverySkipped) {
    // Only a child starting now gets the guided week; the others already know the app.
    if (completedSessions === 0) updates.discoveryStart = localDateKey(now);
    else updates.discoverySkipped = true;
  }
  const tour = tourAfter(extras.tour, history, extras);
  if (tour) updates.tour = tour;
  const band = bandAfter(extras.band, history);
  if (band) updates.band = band;
  Object.assign(updates, archiveUpdates(extras, history, now));
  return updates;
}

/** How far back the archive is read: as long as the kept months (three years). */
export const ARCHIVE_DAYS = 1_100;

/** The kept months and brushed days, with what these sessions add; empty when nothing changes. */
export function archiveUpdates(extras: Extras, sessions: readonly BrushSession[], now: number): Partial<Extras> {
  const updates: Partial<Extras> = {};
  const known = new Set(extras.brushedDays);
  const days = sessions
    .filter((session) => session.completed && session.timeConfidence !== "approximate")
    .map(sessionDateKey)
    .filter((day) => !known.has(day));
  if (days.length) updates.brushedDays = [...new Set([...extras.brushedDays, ...days])].sort().slice(-MAX_BRUSHED_DAYS);
  const monthStats = mergeMonthStats(extras.monthStats, sessions, now);
  if (JSON.stringify(monthStats) !== JSON.stringify(extras.monthStats)) updates.monthStats = monthStats;
  return updates;
}

/**
 * The family beats the boss together: the win goes in every child's album, also of the ones whose
 * profile nobody opens that week.
 */
export async function shareBossWins(profileIds: readonly string[], wins: readonly string[]): Promise<void> {
  for (const id of profileIds) {
    const storage = getExtrasStorage(id);
    const extras = await storage.load();
    const bossWins = [...new Set([...extras.bossWins, ...wins])].sort().slice(-MAX_KEYS);
    if (bossWins.length !== extras.bossWins.length) await storage.save({ ...extras, bossWins });
  }
}
