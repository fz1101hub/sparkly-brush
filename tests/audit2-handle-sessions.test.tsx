import React, { act } from "react";
import { createRoot } from "test-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const memory = vi.hoisted(() => new Map<string, string>());

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (key: string) => memory.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: async (key: string) => {
      memory.delete(key);
    },
    multiRemove: async (keys: string[]) => {
      keys.forEach((key) => memory.delete(key));
    },
    multiGet: async (keys: string[]) =>
      keys.map((key) => [key, memory.get(key) ?? null]),
    getAllKeys: async () => [...memory.keys()],
  },
}));
vi.mock("react-native", () => ({
  Platform: { OS: "web", Version: "18" },
  PermissionsAndroid: {
    PERMISSIONS: {},
    RESULTS: { GRANTED: "granted" },
    request: vi.fn(),
    requestMultiple: vi.fn(),
  },
}));
vi.mock("react-native-ble-plx", () => ({ BleManager: class {} }));
vi.mock("expo-haptics", () => ({
  ImpactFeedbackStyle: { Light: "light" },
  NotificationFeedbackType: { Success: "success" },
  impactAsync: vi.fn(async () => undefined),
  notificationAsync: vi.fn(async () => undefined),
}));

import { BrushProvider, useBrush } from "@/contexts/brush-context";
import type { BleClientEvents } from "@/lib/brush-types";
import { NativeSonicareClient } from "@/lib/sonicare-client.native";
import { SONICARE } from "@/lib/sonicare-uuids";
import {
  AuditHx6340KidsDevice,
  AuditKidsManager,
} from "@/tests/helpers/audit-kids-hx6340";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

type BrushValue = ReturnType<typeof useBrush>;
const probe: { value: BrushValue | null } = { value: null };

function Probe() {
  probe.value = useBrush();
  return null;
}

function current(): BrushValue {
  if (!probe.value) throw new Error("BrushProvider probe was not rendered");
  return probe.value;
}

async function settle(milliseconds = 25): Promise<void> {
  await act(async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
  });
}

async function mountWithCapturedKidsGatt(
  device: AuditHx6340KidsDevice,
  syncDelayMs = 0,
): Promise<() => Promise<void>> {
  probe.value = null;
  const root = createRoot();
  const factory = (events: BleClientEvents) =>
    new NativeSonicareClient(events, new AuditKidsManager(device) as never);
  await act(async () => {
    root.render(
      <BrushProvider clientFactory={factory} syncDelayMs={syncDelayMs}>
        <Probe />
      </BrushProvider>,
    );
  });
  await settle();
  return async () => {
    await act(async () => root.unmount());
    probe.value = null;
  };
}

async function connect(): Promise<void> {
  await act(async () => {
    await current().connect();
  });
  expect(current().status).toBe("connected");
}

/** Native record reads include the client’s documented 180 ms select-to-read delay. */
async function waitForStopSync(): Promise<void> {
  await settle(230);
}

function capturedRecord(stamp: number, duration = 120) {
  return { stamp, duration, target: 120 };
}

beforeEach(() => {
  memory.clear();
  probe.value = null;
});

afterEach(() => {
  vi.restoreAllMocks();
  probe.value = null;
});
const u16 = (v: number) => [v & 0xff, (v >> 8) & 0xff];
const summary = () => ({
  attempted: current().lifetimeProgress.attemptedSessions,
  completed: current().lifetimeProgress.completedSessions,
  xp: current().lifetimeProgress.xp,
  rows: current().realHistory.map((s) => `${s.id.slice(0, 14)} ${s.durationSeconds}s ${s.completed}`),
});

describe("sessioni del manico, audit del 25 dicembre", () => {
  it("A: link lost at 110 s, handle finishes the 120 s, family reconnects", async () => {
    let wall = new Date(2026, 9, 6, 8).getTime();
    vi.spyOn(Date, "now").mockImplementation(() => wall);
    const device = new AuditHx6340KidsDevice();
    device.file(288, { stamp: device.handleClock - 40_000 });
    const unmount = await mountWithCapturedKidsGatt(device);
    await connect();
    const before = summary();
    const stamp = device.handleClock;
    await act(async () => {
      device.handleState = 2;
      device.notify(SONICARE.characteristics.handleState, [2]);
      for (let s = 1; s <= 110; s += 1) { wall += 1000; device.handleClock += 1; device.notify(SONICARE.characteristics.brushingTime, u16(s)); }
      device.emitDisconnect(new Error("out of range"));
    });
    await settle();
    wall += 60_000; device.handleClock += 60; device.handleState = 1;
    device.file(289, { stamp, duration: 120 });
    await connect();
    expect(summary().completed - before.completed).toBe(1);
    await unmount();
  });

  it("B: second child brushes 10 s; the handle's timer value of the previous brushing was never wiped by a notification", async () => {
    const device = new AuditHx6340KidsDevice();
    device.file(288, { stamp: device.handleClock - 40_000 });
    const unmount = await mountWithCapturedKidsGatt(device);
    await connect();
    await act(async () => {
      device.notify(SONICARE.characteristics.handleState, [2]);
      for (let s = 1; s <= 120; s += 1) device.notify(SONICARE.characteristics.brushingTime, u16(s));
      device.notify(SONICARE.characteristics.handleState, [1]);
    });
    await waitForStopSync();
    const before = summary();
    await act(async () => {
      device.notify(SONICARE.characteristics.handleState, [2]);
      for (let s = 1; s <= 10; s += 1) device.notify(SONICARE.characteristics.brushingTime, u16(s));
      device.notify(SONICARE.characteristics.handleState, [1]);
    });
    await waitForStopSync();
    expect(summary().completed - before.completed).toBe(0);
    await unmount();
  });

  it("C: link lost during the first GATT reads", async () => {
    const device = new AuditHx6340KidsDevice();
    const original = device.readCharacteristicForService.getMockImplementation()!;
    let linked = true;
    device.readCharacteristicForService.mockImplementation(async (service: string, characteristic: string) => {
      if (characteristic === SONICARE.characteristics.batteryLevel) {
        linked = false;
        device.emitDisconnect(new Error("link lost")); // DisconnectionEvent, sent once by the native module
      }
      if (!linked) throw Object.assign(new Error("Device ? is not connected"), { errorCode: 205 });
      return original(service, characteristic);
    });
    const unmount = await mountWithCapturedKidsGatt(device);
    await act(async () => { await current().connect(); });
    await settle();
    expect(current().status).not.toBe("connected");
    await unmount();
  });

  it("D: factory reset on a handle without 40d2, then Dimentica manico", async () => {
    const device = new AuditHx6340KidsDevice();
    device.file(288, { stamp: device.handleClock - 40_000 });
    const unmount = await mountWithCapturedKidsGatt(device);
    await connect();
    // factory reset + two brushings
    device.records.clear(); device.handleClock = 1_000;
    device.file(1, { stamp: 200 }); device.file(2, { stamp: 600 });
    await act(async () => current().syncLatest());
    await act(async () => current().forgetToothbrush());
    await connect();
    await act(async () => current().resyncSkippingGap());
    device.file(3, { stamp: 900 });
    await act(async () => current().syncLatest());
    expect(current().realHistory.length).toBeGreaterThan(1);
    await unmount();
  });
});
describe("passaggio del manico, audit del 25 dicembre", () => {
  it("T: handle given to Bruno right after Anna's brushing, the handle files the record at the next connection", async () => {
    const { setActiveProfileId } = await import("@/lib/profile-scope");
    setActiveProfileId("primary");
    const device = new AuditHx6340KidsDevice();
    device.file(288, { stamp: device.handleClock - 40_000 });
    let unmount = await mountWithCapturedKidsGatt(device);
    await connect();
    const stamp = device.handleClock;
    await act(async () => { device.brushLive(120, { wipeTimerBeforeStop: true }); });
    await waitForStopSync();
    const anna1 = summary().completed;
    // Anna's record is still inside the handle: the transfer waits for it.
    await act(async () => {
      await expect(current().transferToothbrushTo("child-b")).rejects.toMatchObject({ key: "device.transfer.error.lastSessionPending" });
    });
    await act(async () => current().disconnect());
    device.file(289, { stamp: stamp - 120 });
    await connect();
    await waitForStopSync();
    expect(summary().completed).toBe(anna1);
    await act(async () => { await current().transferToothbrushTo("child-b"); });
    await unmount();
    setActiveProfileId("child-b");
    unmount = await mountWithCapturedKidsGatt(device);
    await connect();
    expect(summary().completed).toBe(0);
    await unmount();
    setActiveProfileId("primary");
  });
});
describe("telefono bloccato, audit del 25 dicembre", () => {
  it("U: iPhone locked at 30 s of the morning brushing, opened again at 20:00", async () => {
    let wall = new Date(2026, 9, 6, 7, 30).getTime();
    vi.spyOn(Date, "now").mockImplementation(() => wall);
    const device = new AuditHx6340KidsDevice();
    device.file(288, { stamp: device.handleClock - 40_000 });
    const unmount = await mountWithCapturedKidsGatt(device);
    await connect();
    const before = summary();
    const stamp = device.handleClock; const morning = wall;
    await act(async () => {
      device.notify(SONICARE.characteristics.handleState, [2]);
      for (let s = 1; s <= 30; s += 1) { wall += 1000; device.notify(SONICARE.characteristics.brushingTime, u16(s)); }
    });
    // suspended: the system queues the notifications and delivers them when the app is opened again
    wall = new Date(2026, 9, 6, 20, 0).getTime();
    device.handleClock = stamp + Math.round((wall - morning) / 1000);
    device.file(289, { stamp });
    await act(async () => {
      for (let s = 31; s <= 120; s += 1) device.notify(SONICARE.characteristics.brushingTime, u16(s));
      device.notify(SONICARE.characteristics.handleState, [1]);
    });
    await waitForStopSync();
    expect(summary().completed - before.completed).toBe(1);
    await unmount();
  });
});
