import React, { act } from "react";
import { createRoot } from "test-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const memory = vi.hoisted(() => new Map<string, string>());
const h = vi.hoisted(() => ({ appState: new Set<(s: string) => void>(), requests: 0, limit: 25, granted: false, extras: {} as Record<string, unknown> }));
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => { await new Promise((r) => setTimeout(r, 1)); return memory.get(key) ?? null; },
    setItem: async (key: string, value: string) => { memory.set(key, value); },
    removeItem: async (key: string) => { memory.delete(key); },
    multiRemove: async (keys: string[]) => { keys.forEach((key) => memory.delete(key)); },
    multiGet: async (keys: string[]) => keys.map((key) => [key, memory.get(key) ?? null]),
    getAllKeys: async () => [...memory.keys()],
  },
}));
vi.mock("react-native", () => {
  const P = { BLUETOOTH_SCAN: "scan", BLUETOOTH_CONNECT: "connect" };
  return {
    Platform: { OS: "android", Version: 34 },
    AppState: { addEventListener: (_: string, cb: (s: string) => void) => { h.appState.add(cb); return { remove: () => h.appState.delete(cb) }; } },
    PermissionsAndroid: {
      PERMISSIONS: P, RESULTS: { GRANTED: "granted" },
      // Order of ReactActivityDelegate.onResume: onHostResume (AppState "active") and only then mPermissionsCallback.
      check: async () => h.granted,
      requestMultiple: async () => {
        h.requests += 1;
        if (h.requests > h.limit) return new Promise(() => undefined);
        await new Promise((r) => setTimeout(r, 1));
        h.appState.forEach((cb) => cb("background"));
        await new Promise((r) => setTimeout(r, 1));
        h.appState.forEach((cb) => cb("active"));
        return { scan: "never_ask_again", connect: "never_ask_again" };
      },
    },
    View: "View", Text: "Text", Switch: "Switch", StyleSheet: { create: (x: unknown) => x },
  };
});
vi.mock("react-native-ble-plx", () => ({ BleManager: class {} }));
vi.mock("expo-haptics", () => ({ ImpactFeedbackStyle: {}, NotificationFeedbackType: {}, impactAsync: async () => undefined, notificationAsync: async () => undefined }));
vi.mock("@/hooks/use-colors", () => ({ useColors: () => ({}) }));
vi.mock("@/components/design-text", () => ({ DesignText: "Text" }));
vi.mock("@/contexts/extras-context", () => ({ useOptionalExtras: () => ({ extras: h.extras, apply: async () => undefined, ready: true }), useExtras: () => ({ extras: h.extras }), useSessionSeconds: () => 120 }));

import { AutoConnect } from "@/components/handle-experiments";
import { BrushProvider, useBrush } from "@/contexts/brush-context";
import { FamilyContext, type FamilyContextValue } from "@/contexts/family-context-value";
import { PermissionsAndroid } from "react-native";
import { getBrushStorage } from "@/lib/brush-storage";
import { setActiveProfileId } from "@/lib/profile-scope";
import { TOOTHBRUSH_OWNERS_KEY } from "@/lib/toothbrush-profile";
import { NativeSonicareClient } from "@/lib/sonicare-client.native";
import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let brush: ReturnType<typeof useBrush>;
function Probe() { brush = useBrush(); return null; }
let advertised: { id: string; name: string }[] = [];
const manager = () => ({
  onStateChange: (cb: (s: string) => void, emit?: boolean) => { if (emit) cb("PoweredOn"); return { remove: () => undefined }; },
  stopDeviceScan: () => undefined, destroy: () => undefined, cancelTransaction: async () => undefined,
  startDeviceScan: (_u: unknown, _o: unknown, cb: (e: null, d: unknown) => void) => { advertised.forEach((d) => cb(null, d)); },
});
let guard: (() => Promise<void>) | null = null;
const family = { registerGuard: (g: () => Promise<void>) => { guard = g; return () => undefined; } } as unknown as FamilyContextValue;
async function mount() {
  const root = createRoot();
  await act(async () => {
    root.render(<TestLocaleProvider><FamilyContext.Provider value={family}><BrushProvider clientFactory={(e) => new NativeSonicareClient(e, manager() as never)}><Probe /><AutoConnect /></BrushProvider></FamilyContext.Provider></TestLocaleProvider>);
  });
  return root;
}
const wait = async (ms: number) => { for (let i = 0; i < ms / 10; i += 1) await act(async () => { await new Promise((r) => setTimeout(r, 10)); }); };
beforeEach(async () => { memory.clear(); h.appState.clear(); h.requests = 0; h.granted = false; advertised = []; h.extras = { autoConnect: true }; setActiveProfileId("primary"); await getBrushStorage("primary").saveLastDevice({ id: "anna", name: "Sonicare4Kids", model: "HX" }); });
afterEach(() => vi.restoreAllMocks());

describe("AutoConnect", () => {
  it("P1: Bluetooth permission permanently denied on Android", async () => {
    const root = await mount();
    await wait(600);
    expect(h.requests).toBe(0);
    expect(brush.status).toBe("error");
    await act(async () => root.unmount());
  });
  it("P2: another child wants the phone while the automatic scan runs", async () => {
    h.granted = true;
    const root = await mount();
    await wait(60);
    expect(brush.status).toBe("scanning");
    const outcome = await guard!().then(() => "switched", (e: { key?: string }) => `refused: ${e.key}`);
    expect(outcome).toBe("switched");
    await act(async () => root.unmount());
  });
  it("P3: the card «this is Bruno's handle: open his profile» during the scan that found it", async () => {
    h.extras = {};
    memory.set(TOOTHBRUSH_OWNERS_KEY, JSON.stringify({ "device:bruno": "child-b" }));
    advertised = [{ id: "bruno", name: "Sonicare4Kids" }];
    vi.spyOn(PermissionsAndroid, "requestMultiple").mockResolvedValue({ scan: "granted", connect: "granted" } as never);
    const root = await mount();
    await wait(30);
    act(() => { void brush.connect(); });
    await wait(60);
    const outcome = await guard!().then(() => "switched", (e: { key?: string }) => `refused: ${e.key}`);
    expect(outcome).toBe("switched");
    await act(async () => root.unmount());
  });
});
