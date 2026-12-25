import { describe, expect, it } from "vitest";
import type { StoredDeviceSession } from "@/lib/brush-types";
import { loadStorage } from "./harness";

const DEVICE = "24:E5:AA:00:00:03";
const rec = (sessionId: number, startedAt: number, durationSeconds = 120): StoredDeviceSession => ({
  sessionId, startedAt, timeConfidence: "reconstructed", durationSeconds, targetSeconds: 120, mode: "clean", intensity: "media",
});

describe("link lost while brushing, real SQLite", () => {
  for (const seen of [60, 110]) {
    it(`one brushing of 120 s, link lost at ${seen}s`, async () => {
      const app = await loadStorage();
      await app.storage.initializeHistoryStorage();
      const t0 = new Date(2026, 9, 6, 8).getTime();
      // yesterday's session so there is a cursor
      await app.storage.saveDeviceSessionsWithLifetime(DEVICE, [rec(41, t0 - 86_400_000)]);
      const start = await app.storage.loadHistoryBundle();
      // what saveLiveFallback() writes when onDevice(null) arrives while brushing
      await app.storage.saveDeviceFallbackWithLifetime(DEVICE, {
        id: `ble-live:${DEVICE}:${t0}`, startedAt: t0, rewardPolicy: "completed-only",
        durationSeconds: seen, targetSeconds: 120, completed: seen >= 108, source: "device",
      });
      // reconnect: the handle hands over the record of that same brushing
      await app.storage.saveDeviceSessionsWithLifetime(DEVICE, [rec(42, t0 + 1_000)]);
      const end = await app.storage.loadHistoryBundle();
      const d = (k: "attemptedSessions" | "completedSessions" | "xp" | "totalBrushingSeconds" | "dailyBonusCoins") => end.lifetimeProgress[k] - start.lifetimeProgress[k];
      const delta = { attempted: d("attemptedSessions"), completed: d("completedSessions"), xp: d("xp"), seconds: d("totalBrushingSeconds") };
      expect(delta).toEqual({ attempted: 1, completed: 1, xp: 60, seconds: 120 });
    });
  }
});
it("two links in one brushing: 40 s seen, then 120 s seen, one record", async () => {
  const app = await loadStorage();
  await app.storage.initializeHistoryStorage();
  const t0 = new Date(2026, 9, 6, 8).getTime();
  await app.storage.saveDeviceSessionsWithLifetime(DEVICE, [rec(41, t0 - 86_400_000)]);
  for (const [seen, at] of [[40, t0], [120, t0 + 700]]) await app.storage.saveDeviceFallbackWithLifetime(DEVICE, { id: `ble-live:${DEVICE}:${at}`, startedAt: at, rewardPolicy: "completed-only", durationSeconds: seen, targetSeconds: 120, completed: seen >= 108, source: "device" });
  await app.storage.saveDeviceSessionsWithLifetime(DEVICE, [rec(42, t0)]);
  const { lifetimeProgress: p, recentHistory } = await app.storage.loadHistoryBundle();
  expect([p.attemptedSessions, p.completedSessions, p.xp, p.totalBrushingSeconds, Object.keys(p.pendingDeviceFallbacks).length]).toEqual([2, 2, 120, 240, 0]);
});
it("a 20 s guided attempt must not swallow the handle's complete 120 s brushing", async () => {
  const app = await loadStorage();
  await app.storage.initializeHistoryStorage();
  const t0 = new Date(2026, 9, 6, 8).getTime();
  await app.storage.saveSessionWithLifetime({ id: `manual-${t0}`, startedAt: t0, rewardPolicy: "completed-only", durationSeconds: 20, targetSeconds: 120, completed: false, source: "manual" });
  const result = await app.storage.saveDeviceSessionsWithLifetime(DEVICE, [{ sessionId: 42, startedAt: t0 + 60_000, timeConfidence: "reconstructed", durationSeconds: 120, targetSeconds: 120, mode: "clean", intensity: "media" }]);
  expect(result.lifetimeProgress.completedSessions).toBe(1);
});
it("a paused guided session resumed after the handle's record of the same brushing was imported", async () => {
  const app = await loadStorage();
  await app.storage.initializeHistoryStorage();
  const t0 = new Date(2026, 9, 7, 8).getTime();
  const before = (await app.storage.loadHistoryBundle()).lifetimeProgress.completedSessions;
  await app.storage.saveDeviceSessionsWithLifetime(DEVICE, [{ sessionId: 43, startedAt: t0 + 3_000, timeConfidence: "reconstructed", durationSeconds: 120, targetSeconds: 120, mode: "clean", intensity: "media" }]);
  const r = await app.storage.saveSessionWithLifetime({ id: `manual-${t0}`, startedAt: t0, rewardPolicy: "completed-only", durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual" });
  expect(r.lifetimeProgress.completedSessions - before).toBe(1);
});
