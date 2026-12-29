import { useEffect, useRef } from "react";

import { useBrush } from "@/contexts/brush-context";
import { useBrushling } from "@/contexts/brushling-context";
import { useOptionalExtras } from "@/contexts/extras-context";
import { useGrownUps } from "@/contexts/grown-ups-context";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { useFamilyHistories } from "@/hooks/use-family-histories";
import { useRestoreActive } from "@/hooks/use-restore-active";
import { getBrushStorage } from "@/lib/brush-storage";
import { bossHistories } from "@/lib/grown-ups";
import { ARCHIVE_DAYS, archiveUpdates, motivationUpdates, shareBossWins } from "@/lib/motivation";

/**
 * Keeps the child's long-term records (lotto 4) up to date as the sessions arrive. They live with
 * the child's extras, so they outlast the 120-session window of the recent history and travel in
 * the backup. Demo sessions never count.
 */
export function MotivationTracker() {
  const extrasContext = useOptionalExtras();
  const { history, demoMode, historyReady } = useBrush();
  const { stats } = useBrushling();
  const children = useFamilyHistories();
  const { data: grownUps } = useGrownUps();
  const today = useCurrentDayTimestamp();
  const restoring = useRestoreActive();
  const ready = Boolean(extrasContext?.ready) && historyReady && !demoMode && !restoring;
  const apply = extrasContext?.apply;
  const extras = extrasContext?.extras;

  useEffect(() => {
    if (!ready || !apply || !extras) return;
    const inputs = {
      history,
      familyHistories: [...children.map((child) => child.history), ...bossHistories(grownUps, today).map((person) => person.history)],
      completedSessions: stats.completedSessions,
      now: today,
    };
    const updates = motivationUpdates(extras, inputs);
    if (!Object.keys(updates).length) return;
    void apply((previous) => ({ ...previous, ...motivationUpdates(previous, inputs) }));
    // The first of the list is the child on screen: the siblings' records have no provider open.
    if (updates.bossWins) void shareBossWins(children.slice(1).map((child) => child.profileId), updates.bossWins).catch(() => undefined);
  }, [apply, children, extras, grownUps, history, ready, stats.completedSessions, today]);

  // The recent history covers about two months. Once per start the archive fills in the months and
  // the days of the streak from before these records existed.
  const profileId = children[0]?.profileId ?? "primary";
  const filled = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || !apply || filled.current === profileId) return;
    filled.current = profileId;
    void getBrushStorage(profileId).loadSessionsSince(Date.now() - ARCHIVE_DAYS * 86_400_000).then((sessions) => (
      apply((previous) => ({ ...previous, ...archiveUpdates(previous, sessions, Date.now()) }))
    )).catch(() => undefined);
  }, [apply, profileId, ready]);

  return null;
}
