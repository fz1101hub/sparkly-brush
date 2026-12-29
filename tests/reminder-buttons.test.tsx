import React, { act, type ReactNode } from "react";
import { createRoot } from "test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { localDateKey } from "@/lib/day-progress";
import { DEFAULT_EXTRAS, type Extras } from "@/lib/extras";
import type { ReminderTap } from "@/lib/reminders";
import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mocks = vi.hoisted(() => ({
  ready: true,
  gate: vi.fn(),
  apply: vi.fn(),
  listeners: new Set<(tap: unknown) => void>(),
  service: { reconcile: vi.fn(async () => undefined), snooze: vi.fn(async () => undefined), subscribe: () => () => undefined },
  sibling: { load: vi.fn(), save: vi.fn(async () => undefined) },
  switchProfile: vi.fn(async () => undefined),
  cures: vi.fn(async (_id: string, _doses: { what: string }[], _text: { title: string }) => undefined),
}));

vi.mock("expo-router", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("react-native", async () => {
  const ReactModule = await import("react");
  const host = (type: string) => ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) => ReactModule.createElement(type, props, children);
  return { AppState: { addEventListener: () => ({ remove: () => undefined }) }, Pressable: host("Pressable"), Text: host("Text"), View: host("View") };
});
vi.mock("@/hooks/use-colors", () => ({ useColors: () => ({}) }));
vi.mock("@/contexts/brush-context", () => ({ useBrush: () => ({ history: [], demoMode: false }) }));
vi.mock("@/contexts/preferences-context", () => ({ usePreferences: () => ({ ready: mocks.ready }) }));
vi.mock("@/contexts/parent-gate-context", () => ({ useParentGate: () => ({ requireParent: mocks.gate }) }));
vi.mock("@/contexts/extras-context", () => ({ useExtras: () => ({ extras: DEFAULT_EXTRAS, apply: mocks.apply, ready: true }) }));
const profiles = [{ id: "primary", name: "Emma", createdAt: 1 }, { id: "child-luca", name: "Luca", createdAt: 2 }];
const family = { profiles, active: profiles[0], switchProfile: mocks.switchProfile };
vi.mock("@/contexts/family-context", () => ({ useFamily: () => family }));
vi.mock("@/lib/brush-storage", () => ({ getBrushStorage: () => ({ loadHistoryBundle: async () => ({ recentHistory: [] }) }) }));
vi.mock("@/lib/extras", async (original) => ({ ...(await original<typeof import("@/lib/extras")>()), getExtrasStorage: () => mocks.sibling }));
vi.mock("@/lib/reminders", async (original) => ({ ...(await original<typeof import("@/lib/reminders")>()), getReminderService: () => mocks.service }));
vi.mock("@/lib/reminder-platform", () => ({
  reminderAdapter: { available: true, pendingLimit: 64 },
  scheduleDentistReminder: async () => undefined,
  scheduleCureReminders: mocks.cures,
  scheduleWeeklySummary: async () => undefined,
  subscribeReminderTap: (listener: (tap: unknown) => void) => {
    mocks.listeners.add(listener);
    return () => mocks.listeners.delete(listener);
  },
}));

import { ReminderLifecycle } from "@/components/reminder-lifecycle";

const today = localDateKey(Date.now());
const tap = (change: Partial<ReminderTap>): ReminderTap => ({ profileId: "primary", action: "done", moment: "evening", day: today, ...change });
const send = (value: ReminderTap) => act(async () => mocks.listeners.forEach((listener) => listener(value)));

async function mount() {
  const renderer = createRoot();
  const render = () => act(async () => renderer.render(<TestLocaleProvider locale="it"><ReminderLifecycle /></TestLocaleProvider>));
  await render();
  return { renderer, render };
}

describe("pulsanti sotto il promemoria", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listeners.clear();
    mocks.ready = true;
    mocks.apply.mockImplementation(async () => undefined);
    mocks.sibling.load.mockImplementation(async () => DEFAULT_EXTRAS);
  });

  it("aspetta le impostazioni: all'avvio il blocco genitori non si può saltare", async () => {
    mocks.ready = false;
    const { renderer, render } = await mount();
    expect(mocks.listeners.size).toBe(0);
    mocks.ready = true;
    await render();
    expect(mocks.listeners.size).toBe(1);
    await act(async () => renderer.unmount());
    expect(mocks.listeners.size).toBe(0);
  });

  it("«Già fatto» chiede l'adulto e segna il bambino del promemoria senza cambiare profilo", async () => {
    const { renderer } = await mount();
    await send(tap({}));
    expect(mocks.gate).toHaveBeenCalledTimes(1);
    expect(mocks.apply).not.toHaveBeenCalled();
    await act(async () => mocks.gate.mock.calls[0][0]());
    const change = mocks.apply.mock.calls[0][0] as (previous: Extras) => Extras;
    expect(change(DEFAULT_EXTRAS).offlineToday).toEqual({ day: today, morning: false, evening: true });

    await send(tap({ profileId: "child-luca", moment: "morning" }));
    await act(async () => mocks.gate.mock.calls[1][0]());
    expect(mocks.sibling.save).toHaveBeenCalledWith(expect.objectContaining({ offlineToday: { day: today, morning: true, evening: false } }));
    expect(mocks.switchProfile).not.toHaveBeenCalled();
    await act(async () => renderer.unmount());
  });

  it("«Tra 10 minuti» vale solo per il promemoria di oggi e non chiede l'adulto", async () => {
    const { renderer } = await mount();
    await send(tap({ action: "snooze", day: "2020-01-01" }));
    expect(mocks.service.snooze).not.toHaveBeenCalled();
    await send(tap({ action: "snooze" }));
    expect(mocks.service.snooze).toHaveBeenCalledTimes(1);
    expect(mocks.gate).not.toHaveBeenCalled();
    await act(async () => renderer.unmount());
  });
});

describe("orari della cura", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listeners.clear();
    mocks.ready = true;
  });

  it("si programmano anche per chi non è sullo schermo, con il suo nome", async () => {
    mocks.sibling.load.mockResolvedValue({ ...DEFAULT_EXTRAS, cures: [{ id: "a", what: "Gel", times: ["08:00", "20:30"], start: today, days: 30, done: [] }] });
    const { renderer } = await mount();
    const [emma, luca] = ["primary", "child-luca"].map((id) => mocks.cures.mock.calls.filter(([child]) => child === id).at(-1)!);
    expect(emma[1]).toEqual([]);
    expect(luca[1]).toHaveLength(14);
    expect(luca[2].title).toBe("Cura di Luca");
    await act(async () => renderer.unmount());
  });

  it("se i dati di un bambino non si leggono, i suoi avvisi restano quelli di prima", async () => {
    mocks.sibling.load.mockRejectedValue(new Error("occupato"));
    const { renderer } = await mount();
    expect(mocks.cures.mock.calls.map(([child]) => child)).not.toContain("child-luca");
    expect(mocks.cures.mock.calls.map(([child]) => child)).toContain("primary");
    await act(async () => renderer.unmount());
  });
});
