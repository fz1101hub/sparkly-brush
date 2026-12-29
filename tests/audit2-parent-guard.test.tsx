/** Audit del 25 dicembre 2026: le schermate restano montate sotto le schede, il blocco si ricontrolla. */
import React, { act, useEffect, type ReactNode } from "react";
import { createRoot } from "test-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const gate = vi.hoisted(() => ({ enabled: true, until: 0, solve: null as null | (() => void) }));
const app = vi.hoisted(() => ({ listeners: new Set<(state: string) => void>(), focus: new Set<() => void>() }));

vi.mock("react-native", () => ({
  View: ({ children }: { children?: ReactNode }) => React.createElement("View", null, children),
  StyleSheet: { create: (styles: unknown) => styles },
  AppState: {
    addEventListener: (_: string, listener: (state: string) => void) => {
      app.listeners.add(listener);
      return { remove: () => app.listeners.delete(listener) };
    },
  },
}));
vi.mock("expo-router", () => ({
  useRouter: () => ({ push: () => undefined }),
  useFocusEffect: (effect: () => void) => {
    useEffect(() => {
      app.focus.add(effect);
      effect();
      return () => { app.focus.delete(effect); };
    }, [effect]);
  },
}));
vi.mock("@/components/village-ui", () => ({ VillageButton: ({ label }: { label: string }) => React.createElement("Text", null, label) }));
vi.mock("@/hooks/use-back", () => ({ useBack: () => () => undefined }));
vi.mock("@/contexts/locale-context", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@/components/parent-challenge-card", () => ({
  ParentChallengeCard: ({ onSolved }: { onSolved: () => void }) => {
    gate.solve = onSolved;
    return React.createElement("Text", null, "sfida");
  },
}));
const isUnlocked = () => Date.now() < gate.until;
const unlock = () => { gate.until = Date.now() + 5 * 60_000; };
vi.mock("@/contexts/parent-gate-context", () => ({
  useParentGate: () => ({ enabled: gate.enabled, isUnlocked, unlock, lock: null }),
}));

import { ParentGuard } from "@/components/parent-guard";

async function open() {
  const renderer = createRoot({ textComponentTypes: ["Text"] });
  await act(async () => renderer.render(<ParentGuard>{React.createElement("Text", null, "area genitori")}</ParentGuard>));
  return () => JSON.stringify(renderer.container.toJSON());
}
const focusAgain = () => act(async () => app.focus.forEach((effect) => effect()));
const appState = (state: string) => act(async () => app.listeners.forEach((listener) => listener(state)));

describe("ParentGuard", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 25, 18) });
    Object.assign(gate, { enabled: true, until: 0, solve: null });
  });
  afterEach(() => vi.useRealTimers());

  it("alla visita successiva, scaduti i cinque minuti, chiede di nuovo", async () => {
    const shown = await open();
    expect(shown()).toContain("sfida");
    await act(async () => gate.solve?.());
    expect(shown()).toContain("area genitori");
    vi.setSystemTime(Date.now() + 2 * 60_000);
    await focusAgain();
    expect(shown()).toContain("area genitori");
    vi.setSystemTime(Date.now() + 10 * 60_000);
    // Whoever is still on the screen is not interrupted.
    expect(shown()).toContain("area genitori");
    await focusAgain();
    expect(shown()).toContain("sfida");
  });

  it("si richiude se il telefono è rimasto da parte, non per una condivisione", async () => {
    const shown = await open();
    await act(async () => gate.solve?.());
    vi.setSystemTime(Date.now() + 20 * 60_000);
    await appState("background");
    vi.setSystemTime(Date.now() + 60_000);
    await appState("active");
    expect(shown()).toContain("area genitori");
    await appState("background");
    vi.setSystemTime(Date.now() + 6 * 60_000);
    await appState("active");
    expect(shown()).toContain("sfida");
  });

  it("senza blocco non chiede nulla", async () => {
    gate.enabled = false;
    expect((await open())()).toContain("area genitori");
  });
});
