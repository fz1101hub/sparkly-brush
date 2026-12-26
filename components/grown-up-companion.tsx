import { useEffect, useRef } from "react";

import { useBrush } from "@/contexts/brush-context";
import { useOptionalExtras } from "@/contexts/extras-context";
import { useGrownUps } from "@/contexts/grown-ups-context";
import { companionOf, withBrushing } from "@/lib/grown-ups";

/**
 * «Spazzoliamo insieme»: when the child's session is completed with the option on, the grown-up
 * next to them gets the same brushing in their own history. Mounted at the root like the narrator:
 * the session screen closes with the session.
 */
export function GrownUpCompanion() {
  const { isActive, activeElapsed, activeTarget, demoMode } = useBrush();
  const together = useOptionalExtras()?.extras.brushTogether === true;
  const { data, apply } = useGrownUps();
  const person = companionOf(data)?.id ?? null;
  const last = useRef({ elapsed: 0, target: 120 });
  const current = useRef({ together, person, demoMode });

  useEffect(() => {
    current.current = { together, person, demoMode };
    if (isActive) last.current = { elapsed: activeElapsed, target: activeTarget };
  }, [activeElapsed, activeTarget, demoMode, isActive, person, together]);

  useEffect(() => {
    if (isActive) return;
    const { elapsed, target } = last.current;
    // Paused or stopped half-way: the session may go on, or it does not count.
    if (elapsed <= 0 || elapsed < target - 1) return;
    last.current = { elapsed: 0, target };
    const choice = current.current;
    if (!choice.together || !choice.person || choice.demoMode) return;
    const { person: id } = choice;
    const startedAt = Date.now() - elapsed * 1000;
    void apply((previous) => withBrushing(previous, id, startedAt, Math.max(1, elapsed))).catch(() => undefined);
  }, [apply, isActive]);

  return null;
}
