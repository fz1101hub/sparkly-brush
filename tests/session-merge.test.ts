import { describe, expect, it } from "vitest";

import type { BrushSession } from "@/lib/brush-types";
import { sameHandleRecord, sameMoment, SavedBrushings } from "@/lib/session-merge";

const START = new Date(2026, 11, 20, 8).getTime();
const MINUTE = 60_000;
const session = (change: Partial<BrushSession> = {}): BrushSession => ({
  id: "mum-1", startedAt: START, timeConfidence: "exact", rewardPolicy: "completed-only",
  durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual", ...change,
});
const fromHandle = (deviceSessionId: number, change: Partial<BrushSession> = {}) => session({ id: `device-session-${deviceSessionId}-x`, source: "device", deviceSessionId, ...change });

describe("spazzolate di due telefoni", () => {
  it("lo stesso record del manico letto da mamma e papà è uno solo", () => {
    const mum = fromHandle(7);
    expect(sameHandleRecord(mum, fromHandle(7, { startedAt: START + 4 * MINUTE }))).toBe(true);
    // The counter starts again after a reset: same number, another day.
    expect(sameHandleRecord(mum, fromHandle(7, { startedAt: START + 26 * 60 * MINUTE }))).toBe(false);
    expect(sameHandleRecord(mum, fromHandle(7, { durationSeconds: 60 }))).toBe(false);
    expect(sameHandleRecord(mum, fromHandle(7, { startedAt: START + 5 * 60 * MINUTE, timeConfidence: "approximate" }))).toBe(true);
    expect(sameHandleRecord(session(), session())).toBe(false);
  });

  it("due record diversi del manico restano due, anche se vicini", () => {
    expect(sameMoment(fromHandle(7), fromHandle(8, { startedAt: START + MINUTE }))).toBe(false);
  });

  it("la spazzolata cronometrata da un telefono e registrata dal manico sull'altro è una sola", () => {
    expect(sameMoment(session(), fromHandle(7, { startedAt: START + 3 * MINUTE }))).toBe(true);
    expect(sameMoment(session(), session({ id: "dad-1", startedAt: START + 3 * MINUTE }))).toBe(false);
    expect(sameMoment(session(), session({ id: "dad-1", startedAt: START + MINUTE }))).toBe(true);
  });

  it("un tentativo lasciato a metà non copre una spazzolata completa", () => {
    const half = session({ id: "half", durationSeconds: 40, completed: false });
    expect(sameMoment(half, session({ id: "dad-1" }))).toBe(false);
    expect(sameMoment(session(), half)).toBe(true);
  });

  it("cerca anche a cavallo dell'ora", () => {
    const saved = new SavedBrushings([session({ startedAt: START - 30_000 })]);
    expect(saved.has(session({ id: "dad-1", startedAt: START + 30_000 }))).toBe(true);
    expect(saved.has(session({ id: "dad-2", startedAt: START + 12 * 60 * MINUTE }))).toBe(false);
    expect(saved.has(session({ startedAt: START + 90 * 86_400_000 }))).toBe(true);
  });
});
