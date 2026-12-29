import React, { act } from "react";
import { createRoot } from "test-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const memory = vi.hoisted(() => new Map<string, string>());
const h = vi.hoisted(() => ({ appState: new Set<(s: string) => void>(), press: new Map<string, () => void>(), disabled: new Map<string, boolean>(), failFor: null as string | null }));
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => memory.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      if (h.failFor && key.includes(h.failFor)) throw new Error("disk full");
      memory.set(key, value);
    },
    removeItem: async (key: string) => { memory.delete(key); },
    multiRemove: async (keys: string[]) => { keys.forEach((key) => memory.delete(key)); },
    multiGet: async (keys: string[]) => keys.map((key) => [key, memory.get(key) ?? null]),
    getAllKeys: async () => [...memory.keys()],
  },
}));
vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
  AppState: { addEventListener: (_: string, cb: (s: string) => void) => { h.appState.add(cb); return { remove: () => h.appState.delete(cb) }; } },
  Pressable: "Pressable", View: "View", Text: "Text", StyleSheet: { create: (x: unknown) => x },
}));
vi.mock("expo-haptics", () => ({ ImpactFeedbackStyle: {}, NotificationFeedbackType: {}, impactAsync: async () => undefined, notificationAsync: async () => undefined }));
vi.mock("@/hooks/use-session-keep-awake", () => ({ useSessionKeepAwake: () => undefined }));
vi.mock("@/hooks/use-colors", () => ({ useColors: () => ({}) }));
vi.mock("@/components/design-text", () => ({ DesignText: "Text" }));
vi.mock("@/components/village-ui", () => ({
  VillageButton: (props: { testID: string; onPress: () => void; disabled?: boolean }) => { h.press.set(props.testID, props.onPress); h.disabled.set(props.testID, props.disabled === true); return null; },
}));

import { SiblingsTogether } from "@/components/siblings-together";
import { BrushProvider, useBrush } from "@/contexts/brush-context";
import { FamilyContext, type FamilyContextValue } from "@/contexts/family-context-value";
import { getBrushStorage } from "@/lib/brush-storage";
import type { BleClientEvents, SonicareClient } from "@/lib/brush-types";
import { setActiveProfileId } from "@/lib/profile-scope";
import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

class FakeClient implements SonicareClient {
  constructor(public events: BleClientEvents) {}
  initialize = async () => undefined;
  scanAndConnect = async () => undefined;
  disconnect = async () => undefined;
  syncStoredSessionsSince = vi.fn(async () => [] as never[]);
  destroy = () => undefined;
}
let client: FakeClient; let brush: ReturnType<typeof useBrush>;
function Probe() { brush = useBrush(); return null; }
const profiles = [{ id: "primary", name: "Anna", createdAt: 1 }, { id: "child-b", name: "Bruno", createdAt: 2 }];
const family = { active: profiles[0], profiles, registerGuard: () => () => undefined } as unknown as FamilyContextValue;
let start: () => void; let toggleB: () => void;

async function mount() {
  const root = createRoot();
  await act(async () => {
    root.render(<TestLocaleProvider><FamilyContext.Provider value={family}><BrushProvider clientFactory={(e) => (client = new FakeClient(e))} syncDelayMs={0}><Probe /><SiblingsTogether /></BrushProvider></FamilyContext.Provider></TestLocaleProvider>);
  });
  await act(async () => { await new Promise((r) => setTimeout(r, 5)); });
  const find = (id: string) => root.container.queryAll((n: { props: { testID?: string } }) => n.props.testID === id)[0];
  await act(async () => { find("siblings-child-b").props.onPress(); });
  return root;
}
let wall = 0;
beforeEach(() => { memory.clear(); h.press.clear(); h.appState.clear(); h.failFor = null; setActiveProfileId("primary"); wall = new Date(2026, 9, 6, 8).getTime(); vi.spyOn(Date, "now").mockImplementation(() => wall); });
afterEach(() => { vi.restoreAllMocks(); });
const wait = (ms = 300) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const live = (isBrushing: boolean, elapsedSeconds: number) => client.events.onLiveData({ handleState: isBrushing ? 2 : 1, isBrushing, elapsedSeconds, routineSeconds: 120, mode: "clean", intensity: "media" });
const totals = async (id: string) => { const b = await getBrushStorage(id).loadHistoryBundle(); return { completed: b.lifetimeProgress.completedSessions, xp: b.lifetimeProgress.xp, rows: b.recentHistory.map((s) => `${s.source}:${s.id.split("-")[0]}:${s.durationSeconds}`) }; };

describe("Fratelli insieme", () => {
  it("S1: Anna brushes with her connected handle while the shared timer runs", async () => {
    const root = await mount();
    await act(async () => { client.events.onDevice({ id: "h1", name: "S", model: "HX" }); });
    await act(async () => { h.press.get("siblings-start")!(); });
    await act(async () => { live(true, 1); });
    wall += 119_000; await act(async () => { live(true, 119); }); 
    wall += 1_000; await act(async () => { live(true, 120); live(false, 0); });
    await wait(600);
    expect((await totals("primary")).completed).toBe(1);
    await act(async () => root.unmount());
  });
  it("S2: the phone is put away for the whole two minutes", async () => {
    const root = await mount();
    await act(async () => { h.press.get("siblings-start")!(); });
    wall += 5_000; await wait();
    await act(async () => { h.appState.forEach((cb) => cb("background")); });
    wall += 3_600_000;
    await act(async () => { h.appState.forEach((cb) => cb("active")); });
    await wait(600);
    expect((await totals("primary")).completed).toBe(0);
    await act(async () => root.unmount());
  });
  it("S3: Anna's own timer started from Today while the shared one runs", async () => {
    const root = await mount();
    await act(async () => { h.press.get("siblings-start")!(); });
    wall += 2_000; await act(async () => { await brush.startManual(); });
    expect(brush.manualActive).toBe(false);
    wall += 121_000; await wait(1_400);
    expect((await totals("primary")).completed).toBe(1);
    await act(async () => root.unmount());
  });
  it("S4: one child's save fails, the family tries again", async () => {
    const root = await mount();
    await act(async () => { h.press.get("siblings-start")!(); });
    h.failFor = "child-b";
    wall += 121_000; await wait(600);
    h.failFor = null;
    await act(async () => { h.press.get("siblings-retry")!(); });
    await wait(300);
    expect((await totals("primary")).completed).toBe(1);
    expect((await totals("child-b")).completed).toBe((await totals("primary")).completed);
    await act(async () => root.unmount());
  });
  it("S5: a guest brushes alone and nothing about them is saved", async () => {
    const root = createRoot();
    await act(async () => {
      root.render(<TestLocaleProvider><FamilyContext.Provider value={family}><BrushProvider clientFactory={(e) => (client = new FakeClient(e))} syncDelayMs={0}><Probe /><SiblingsTogether guest /></BrushProvider></FamilyContext.Provider></TestLocaleProvider>);
    });
    await wait(5);
    const find = (id: string) => root.container.queryAll((n: { props: { testID?: string } }) => n.props.testID === id)[0];
    expect(find("siblings-guest").props.accessibilityState.checked).toBe(true);
    expect(h.disabled.get("siblings-start")).toBe(false);
    const before = new Map(memory);
    await act(async () => { h.press.get("siblings-start")!(); });
    wall += 121_000; await wait(600);
    expect(find("siblings-message")).toBeDefined();
    expect((await totals("primary")).completed).toBe(0);
    expect((await totals("child-b")).completed).toBe(0);
    expect([...memory].filter(([key, value]) => before.get(key) !== value && /guest|together/.test(`${key}${value}`))).toEqual([]);

    // With Anna: hers is saved, the guest's is not.
    await act(async () => { find("siblings-primary").props.onPress(); });
    await act(async () => { h.press.get("siblings-start")!(); });
    wall += 121_000; await wait(600);
    expect((await totals("primary")).completed).toBe(1);
    expect([...memory.keys()].some((key) => key.includes("guest"))).toBe(false);

    // The same screen opened later for the family: the guest is no longer chosen.
    await act(async () => {
      root.render(<TestLocaleProvider><FamilyContext.Provider value={family}><BrushProvider clientFactory={(e) => (client = new FakeClient(e))} syncDelayMs={0}><Probe /><SiblingsTogether /></BrushProvider></FamilyContext.Provider></TestLocaleProvider>);
    });
    expect(find("siblings-guest").props.accessibilityState.checked).toBe(false);
    expect(find("siblings-primary").props.accessibilityState.checked).toBe(true);
    expect(h.disabled.get("siblings-start")).toBe(true);
    await act(async () => root.unmount());
  });
});
