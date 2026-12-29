import { useEffect } from "react";

import { useBrush } from "@/contexts/brush-context";
import { useOptionalFamily } from "@/contexts/family-context-value";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { useFamilyRecord } from "@/hooks/use-family-record";
import { useRestoreActive } from "@/hooks/use-restore-active";
import { getBrushStorage } from "@/lib/brush-storage";
import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { familySeconds, moonTripRecord, withFamilySeconds } from "@/lib/moon-trip";

const DAY_MS = 86_400_000;

/**
 * Puts the family's new minutes on the rocket as the brushings arrive: those of every child, read
 * from each one's whole history, because a trip can last longer than the recent one.
 */
export function MoonTracker() {
  const { realHistory, historyReady } = useBrush();
  const family = useOptionalFamily();
  const trip = useFamilyRecord(moonTripRecord)?.trip;
  const restoring = useRestoreActive();
  const today = localDateKey(useCurrentDayTimestamp());
  const activeId = family?.active.id ?? "primary";
  const children = (family?.profiles.map((profile) => profile.id) ?? [activeId]).join(" ");
  const id = trip && !trip.landedOn ? trip.id : null;
  const since = trip?.joinedOn;
  useEffect(() => {
    if (!id || !since || !historyReady || restoring) return;
    let active = true;
    // A session is placed in the day of where it was done: a day earlier, not to miss any.
    const from = parseLocalDateKey(since).getTime() - DAY_MS;
    void Promise.all(children.split(" ").map(async (child) => {
      const saved = await getBrushStorage(child).loadSessionsSince(from);
      // The one just finished may still be on its way to the archive.
      return child === activeId ? [...new Map([...saved, ...realHistory].map((session) => [session.id, session])).values()] : saved;
    })).then(async (histories) => {
      const seconds = familySeconds(histories, since);
      const data = await moonTripRecord.load();
      if (active && withFamilySeconds(data, id, seconds, today) !== data) await moonTripRecord.change((previous) => withFamilySeconds(previous, id, seconds, today));
    }).catch(() => undefined);
    return () => {
      active = false;
    };
  }, [activeId, children, historyReady, id, realHistory, restoring, since, today]);
  return null;
}
