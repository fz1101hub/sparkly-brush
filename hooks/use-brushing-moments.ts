import { useMemo } from "react";

import { useBrush } from "@/contexts/brush-context";
import { useExtras } from "@/contexts/extras-context";
import { brushingMoments } from "@/lib/brushing-moments";

/** The brushings done from that day on (`since` as yyyy-mm-dd), never those of the demo. */
export function useBrushingMoments(since: string): Set<string> {
  const { realHistory } = useBrush();
  const { offlineToday, protectedDays } = useExtras().extras;
  return useMemo(() => brushingMoments(realHistory, { offlineToday, protectedDays }, since), [realHistory, offlineToday, protectedDays, since]);
}
