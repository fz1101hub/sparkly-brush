import { useOptionalExtras } from "@/contexts/extras-context";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey } from "@/lib/day-progress";

/** Whether today the zones are brushed from the last to the first (the child said yes). */
export function useBackwards(): boolean {
  const extras = useOptionalExtras()?.extras;
  const today = localDateKey(useCurrentDayTimestamp());
  return extras !== undefined && !extras.backwardsOff && !extras.calmMode && extras.backwardsDays.includes(today);
}
