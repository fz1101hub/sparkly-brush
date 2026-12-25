import { useEffect } from "react";

import { useBrush } from "@/contexts/brush-context";
import { useBrushling } from "@/contexts/brushling-context";
import { useOptionalExtras } from "@/contexts/extras-context";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { useFamilyHistories } from "@/hooks/use-family-histories";
import { useRestoreActive } from "@/hooks/use-restore-active";
import { motivationUpdates, shareBossWins } from "@/lib/motivation";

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
  const today = useCurrentDayTimestamp();
  const restoring = useRestoreActive();
  const ready = Boolean(extrasContext?.ready) && historyReady && !demoMode && !restoring;
  const apply = extrasContext?.apply;
  const extras = extrasContext?.extras;

  useEffect(() => {
    if (!ready || !apply || !extras) return;
    const inputs = {
      history,
      familyHistories: children.map((child) => child.history),
      completedSessions: stats.completedSessions,
      now: today,
    };
    const updates = motivationUpdates(extras, inputs);
    if (!Object.keys(updates).length) return;
    void apply((previous) => ({ ...previous, ...motivationUpdates(previous, inputs) }));
    // The first of the list is the child on screen: the siblings' records have no provider open.
    if (updates.bossWins) void shareBossWins(children.slice(1).map((child) => child.profileId), updates.bossWins).catch(() => undefined);
  }, [apply, children, extras, history, ready, stats.completedSessions, today]);

  return null;
}
