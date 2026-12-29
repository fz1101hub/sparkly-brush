import { useMemo } from "react";

import { useBrush } from "@/contexts/brush-context";
import { useExtras } from "@/contexts/extras-context";
import { useGrownUps } from "@/contexts/grown-ups-context";
import { useVillage } from "@/contexts/village-context";
import { useBrushingMoments } from "@/hooks/use-brushing-moments";
import { useFamilyHistories } from "@/hooks/use-family-histories";
import { parseLocalDateKey } from "@/lib/day-progress";
import { bossHistories } from "@/lib/grown-ups";
import type { PaperFacts } from "@/lib/village-paper";
import { bossDefeatDay } from "@/lib/weekly";

/** What the village paper can tell of the weeks from that day on; nothing from the demo. */
export function usePaperFacts(since: string): PaperFacts {
  const { extras } = useExtras();
  const teeth = useVillage().state;
  const moments = useBrushingMoments(since);
  const children = useFamilyHistories();
  const { demoMode } = useBrush();
  const { data: grownUps } = useGrownUps();
  return useMemo(() => ({
    extras,
    teeth,
    moments,
    bossDay: (week) => {
      if (demoMode) return null;
      const start = parseLocalDateKey(week).getTime();
      return bossDefeatDay([...children.map((child) => child.history), ...bossHistories(grownUps, start).map((person) => person.history)], start);
    },
  }), [children, demoMode, extras, grownUps, moments, teeth]);
}
