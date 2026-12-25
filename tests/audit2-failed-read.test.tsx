/** Una lettura non riuscita all'avvio non deve diventare un record vuoto scritto sopra quello vero. */
import React, { act } from "react";
import { createRoot } from "test-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const disk = vi.hoisted(() => ({ memory: new Map<string, string>(), failing: false, reads: 0 }));
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => {
      disk.reads += 1;
      if (disk.failing) throw new Error("database is locked");
      return disk.memory.get(key) ?? null;
    },
    setItem: async (key: string, value: string) => void disk.memory.set(key, value),
    removeItem: async (key: string) => void disk.memory.delete(key),
  },
}));
vi.mock("react-native", () => ({ AppState: { addEventListener: () => ({ remove: () => undefined }) }, Platform: { OS: "android" } }));
vi.mock("@/hooks/use-current-day", () => ({ useCurrentDayTimestamp: () => 1_798_000_000_000 }));
vi.mock("@/contexts/brush-context", async () => {
  const { createEmptyLifetimeProgress } = await import("@/lib/lifetime-progress");
  const value = { history: [], lifetimeProgress: createEmptyLifetimeProgress(), demoMode: false };
  return { useBrush: () => value };
});

import { BracesProvider, useBraces } from "@/contexts/braces-context";
import { ExtrasProvider, useExtras } from "@/contexts/extras-context";
import { ParentRewardsProvider, useParentRewards } from "@/contexts/parent-rewards-context";
import { PreferencesProvider, usePreferences } from "@/contexts/preferences-context";
import { useVillage, VillageProvider } from "@/contexts/village-context";
import { DEFAULT_BRACES, getBracesStorage } from "@/lib/braces";
import { DEFAULT_EXTRAS, getExtrasStorage } from "@/lib/extras";
import { getParentRewardsStorage } from "@/lib/parent-rewards";
import { DEFAULT_APP_PREFERENCES, getPreferencesStorage } from "@/lib/preferences";
import { DEFAULT_VILLAGE, getVillageStorage } from "@/lib/village";
import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";

async function mount<T>(Provider: React.ComponentType<React.PropsWithChildren>, use: () => T) {
  const probe = { current: undefined as T };
  function Probe() {
    probe.current = use();
    return null;
  }
  const renderer = createRoot();
  await act(async () => {
    renderer.render(<TestLocaleProvider><Provider><Probe /></Provider></TestLocaleProvider>);
  });
  // A second step: the effects that read run when the first one ends.
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5_000);
  });
  return probe;
}

describe("lettura non riuscita all'avvio", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    disk.memory.clear();
    disk.failing = false;
  });
  afterEach(() => vi.useRealTimers());

  it("un intoppo di un istante non si vede: la lettura si ripete", async () => {
    await getExtrasStorage().save({ ...DEFAULT_EXTRAS, vacationUntil: "2027-01-06" });
    disk.failing = true;
    const loading = getExtrasStorage().load();
    await vi.advanceTimersByTimeAsync(200);
    disk.failing = false;
    await vi.advanceTimersByTimeAsync(1_000);
    expect((await loading).vacationUntil).toBe("2027-01-06");
  });

  it("extra: la modifica dopo una lettura fallita si aggiunge a quello che c'era", async () => {
    await getExtrasStorage().save({ ...DEFAULT_EXTRAS, creatureNames: { bloopi: "Pippo" } });
    disk.failing = true;
    const extras = await mount(ExtrasProvider, useExtras);
    expect(extras.current.ready).toBe(true);
    disk.failing = false;
    await act(async () => extras.current.apply((previous) => ({ ...previous, serialStory: true })));
    expect(await getExtrasStorage().load()).toMatchObject({ creatureNames: { bloopi: "Pippo" }, serialStory: true });
  });

  it("extra: se la lettura continua a fallire la modifica è rifiutata e il file resta com'era", async () => {
    await getExtrasStorage().save({ ...DEFAULT_EXTRAS, creatureNames: { bloopi: "Pippo" } });
    disk.failing = true;
    const extras = await mount(ExtrasProvider, useExtras);
    await act(async () => {
      const refused = expect(extras.current.apply((previous) => ({ ...previous, serialStory: true }))).rejects.toThrow();
      await vi.advanceTimersByTimeAsync(5_000);
      await refused;
    });
    disk.failing = false;
    expect((await getExtrasStorage().load()).creatureNames).toEqual({ bloopi: "Pippo" });
  });

  it("villaggio, apparecchio, premi e preferenze restano quelli salvati", async () => {
    await getVillageStorage().save({ ...DEFAULT_VILLAGE, visits: 7 });
    await getBracesStorage().save({ ...DEFAULT_BRACES, enabled: true, careSeconds: 60 });
    await getParentRewardsStorage().saveParentRewards([{ id: "parent-1", title: "Cinema", requirement: "completed-sessions", target: 5, createdAt: 1, deliveredAt: null }]);
    await getPreferencesStorage().saveAppPreferences({ ...DEFAULT_APP_PREFERENCES, onboardingCompleted: true });
    const before = { braces: await getBracesStorage().load(), preferences: await getPreferencesStorage().loadAppPreferences() };
    disk.failing = true;
    const village = await mount(VillageProvider, useVillage);
    const braces = await mount(BracesProvider, useBraces);
    const rewards = await mount(ParentRewardsProvider, useParentRewards);
    const preferences = await mount(PreferencesProvider, usePreferences);
    disk.failing = false;
    await act(async () => {
      await village.current.collectCard("carta-1");
      await braces.current.recordCare();
      await rewards.current.addReward("Gelato", "completed-sessions", 3);
      await preferences.current.setPreference("hapticsEnabled", !before.preferences.hapticsEnabled);
    });
    expect((await getVillageStorage().load()).visits).toBe(7);
    expect(await getBracesStorage().load()).toMatchObject({ enabled: true, careSeconds: before.braces.careSeconds });
    expect((await getParentRewardsStorage().loadParentRewards()).map((reward) => reward.title)).toEqual(["Cinema", "Gelato"]);
    expect(await getPreferencesStorage().loadAppPreferences()).toEqual({ ...before.preferences, hapticsEnabled: !before.preferences.hapticsEnabled });
  });
});
