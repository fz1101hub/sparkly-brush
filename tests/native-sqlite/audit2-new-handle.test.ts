/** Audit di tutti i rami (rilievo M2 di claude/repository-audit-pdq4ds): manico nuovo, prime sincronizzazioni fallite. */
import { describe, expect, it } from "vitest";

import type { BrushSession } from "@/lib/brush-types";

import { loadStorage } from "./harness";

const START = new Date(2026, 10, 10, 8).getTime();
const HOUR = 3_600_000;
const DEVICE = "24:E5:AA:00:00:09";
const live = (id: string, startedAt: number): BrushSession => ({
  id, startedAt, timeConfidence: "exact", rewardPolicy: "completed-only", durationSeconds: 120, targetSeconds: 120, completed: true, source: "device",
});
const record = (sessionId: number, startedAt: number, timeConfidence: "exact" | "reconstructed" | "approximate") => ({
  sessionId, startedAt, timeConfidence, durationSeconds: 120, targetSeconds: 120, mode: "clean" as const, intensity: "media" as const,
});

describe("manico mai sincronizzato", () => {
  for (const confidence of ["exact", "reconstructed", "approximate"] as const) {
    it(`due spazzolate dal vivo e poi i loro record contano due volte in tutto (${confidence})`, async () => {
      const { storage } = await loadStorage();
      await storage.saveDeviceFallbackWithLifetime(DEVICE, live("live-1", START));
      await storage.saveDeviceFallbackWithLifetime(DEVICE, live("live-2", START + 12 * HOUR));
      const drift = confidence === "approximate" ? HOUR : 10_000;
      const { lifetimeProgress } = await storage.saveDeviceSessionsWithLifetime(DEVICE, [
        record(1, START + drift, confidence),
        record(2, START + 12 * HOUR + drift, confidence),
      ]);
      expect(lifetimeProgress.completedSessions).toBe(2);
      expect(lifetimeProgress.xp).toBe(120);
    });
  }

  it("una sessione manuale in mezzo non impedisce di riconoscere quella dal vivo", async () => {
    const { storage } = await loadStorage();
    await storage.saveDeviceFallbackWithLifetime(DEVICE, live("live-1", START));
    await storage.saveSessionWithLifetime({ ...live("manual-1", START + 6 * HOUR), source: "manual" });
    const { lifetimeProgress } = await storage.saveDeviceSessionsWithLifetime(DEVICE, [record(1, START + 2_000, "exact")]);
    expect(lifetimeProgress.completedSessions).toBe(2);
  });

  it("un record diverso, a distanza, resta una spazzolata in più", async () => {
    const { storage } = await loadStorage();
    await storage.saveDeviceFallbackWithLifetime(DEVICE, live("live-1", START));
    const { lifetimeProgress } = await storage.saveDeviceSessionsWithLifetime(DEVICE, [record(1, START - 12 * HOUR, "exact"), record(2, START + 1_000, "exact")]);
    expect(lifetimeProgress.completedSessions).toBe(2);
  });
});
