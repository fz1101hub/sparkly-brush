import React, { act, type ReactNode } from "react";
import { createRoot, type Root } from "test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mocks = vi.hoisted(() => {
  const store = new Map<string, string>();
  return {
    store,
    history: [] as unknown[],
    restart: vi.fn(),
    share: vi.fn(async () => ({ action: "sharedAction" })),
    print: vi.fn(async (_html: string) => undefined),
    message: vi.fn(),
    pick: vi.fn(),
    unlock: vi.fn(),
    merge: vi.fn(),
    restore: vi.fn(async () => ["primary"]),
  };
});

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: { getItem: async (key: string) => mocks.store.get(key) ?? null, setItem: async (key: string, value: string) => void mocks.store.set(key, value) },
}));
vi.mock("react-native", async () => {
  const ReactModule = await import("react");
  const host = (type: string) => ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) => ReactModule.createElement(type, props, children);
  return {
    Platform: { OS: "ios" }, Pressable: host("Pressable"), Share: { share: mocks.share }, StyleSheet: { create: (styles: unknown) => styles },
    Switch: host("Switch"), Text: host("Text"), TextInput: host("TextInput"), View: host("View"),
  };
});
vi.mock("@/hooks/use-colors", () => ({ useColors: () => ({}) }));
vi.mock("@/components/design-text", async () => ({ DesignText: (await import("react-native")).Text }));
vi.mock("@/components/village-ui", async () => {
  const { Pressable, Text, View } = await import("react-native");
  return {
    VillageButton: ({ label, ...props }: { label: string }) => <Pressable {...props}><Text>{label}</Text></Pressable>,
    VillageCard: ({ children }: { children: ReactNode }) => <View>{children}</View>,
    ChoiceChips: ({ options, testIDPrefix, value, onChange }: { options: { value: string; label: string }[]; testIDPrefix: string; value: string; onChange: (value: string) => void }) =>
      options.map((option) => <Pressable key={option.value} testID={`${testIDPrefix}-${option.value}`} aria-checked={option.value === value} onPress={() => onChange(option.value)}><Text>{option.label}</Text></Pressable>),
    villageStyles: {},
  };
});
vi.mock("@/contexts/app-restart", () => ({ useAppRestart: () => mocks.restart }));
vi.mock("@/contexts/brush-context", () => ({ useBrush: () => ({ isActive: false, demoMode: false, history: mocks.history }) }));
vi.mock("@/contexts/parent-gate-context", () => ({ useParentGate: () => ({ requireParent: (action: () => void) => action() }) }));
const family = { profiles: [{ id: "primary", name: "Emma", createdAt: 1 }], active: { id: "primary", name: "Emma", createdAt: 1 } };
vi.mock("@/contexts/family-context", () => ({ useFamily: () => family }));
vi.mock("@/lib/dialogs", () => ({
  confirmAction: ({ onConfirm }: { onConfirm: () => void }) => onConfirm(),
  confirmDestructive: ({ onConfirm }: { onConfirm: () => void }) => onConfirm(),
  showMessage: mocks.message,
}));
vi.mock("@/lib/print", () => ({ printHtml: mocks.print }));
vi.mock("@/lib/reminder-platform", () => ({ reminderAdapter: { available: false } }));
vi.mock("@/lib/family-backup", () => ({
  familyBackupAvailable: true,
  FamilyRestoreInterrupted: class extends Error {},
  loadAutoBackup: async () => ({ enabled: false, lastAt: null, directoryUri: null, copyFailed: false }),
  listAutoBackups: async () => [],
  pickFamilyBackup: mocks.pick,
  unlockFamilyFile: mocks.unlock,
  mergeFamilyBackup: mocks.merge,
  restoreFamilyBackup: mocks.restore,
}));

import { BackupLockCard } from "@/components/backup-lock-card";
import { FamilyBackupCard } from "@/components/family-backup-card";
import { BACKUP_LOCK_KEY, createBackupLock, isPasswordOf, keepBackupLock, loadBackupLock, PASSWORD_CHECK_EVERY_MS, showCode, type BackupLock } from "@/lib/backup-lock";

const backup = {
  format: "brushlings-family" as const, version: 1 as const, createdAt: new Date(2026, 11, 20).getTime(),
  profiles: [{ id: "primary", name: "Emma", createdAt: 1 }, { id: "child-zoe", name: "Zoe", createdAt: 2 }],
  children: [{ profileId: "primary", name: "Emma", sessionCount: 4, database: "AAAA" }, { profileId: "child-zoe", name: "Zoe", sessionCount: 2, database: "AAAA" }],
};

type Node = { props: Record<string, unknown>; children: (Node | string)[] };
let root: Root;
const all = (node: Node | string): Node[] => (typeof node === "string" ? [] : [node, ...node.children.flatMap(all)]);
const find = (testID: string) => all(root.container as unknown as Node).find((node) => node.props.testID === testID);
const get = (testID: string) => find(testID) ?? expect.fail(`manca ${testID}`);
const words = (node: Node | string): string => (typeof node === "string" ? node : node.children.map(words).join(" "));
const press = (testID: string) => act(async () => {
  const node = get(testID);
  if (node.props.disabled) expect.fail(`${testID} è spento`);
  await (node.props.onPress as () => void)();
});
const type = (testID: string, text: string) => act(async () => (get(testID).props.onChangeText as (value: string) => void)(text));
const turn = (testID: string, on: boolean) => act(async () => (get(testID).props.onValueChange as (value: boolean) => void)(on));
const until = (testID: string) => vi.waitFor(async () => {
  await act(async () => new Promise((done) => setTimeout(done, 5)));
  get(testID);
}, { timeout: 8_000 });

async function mount(element: ReactNode) {
  root = createRoot();
  await act(async () => root.render(<TestLocaleProvider locale="it">{element}</TestLocaleProvider>));
}

describe("password del file di famiglia, sullo schermo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.store.clear();
    mocks.history = [];
  });

  it("la password parte solo quando il codice di recupero è al sicuro", async () => {
    await mount(<BackupLockCard />);
    await press("lock-set");
    await type("lock-password", "tre gatti rossi");
    await type("lock-repeat", "tre gatti");
    await press("lock-continue");
    expect(words(get("lock-problem"))).toContain("non sono uguali");
    await type("lock-repeat", "tre gatti rossi");
    await type("lock-hint", "gli animali di zia");
    await press("lock-continue");
    await until("lock-code");
    expect(get("lock-activate").props.disabled).toBe(true);
    expect((await loadBackupLock()).current).toBeNull();
    await press("lock-print");
    const shown = words(get("lock-code"));
    expect(mocks.print.mock.calls[0][0]).toContain(shown);
    await turn("lock-code-saved", true);
    await press("lock-activate");
    const { current } = await loadBackupLock();
    expect(showCode(current!.code!)).toBe(shown);
    expect(await isPasswordOf(current!, "tre gatti rossi")).toBe(true);
    expect(find("lock-check")).toBeUndefined();
  }, 20_000);

  it("se la password salvata non si legge più lo dice e ne fa mettere una nuova", async () => {
    mocks.store.set(BACKUP_LOCK_KEY, "{");
    await mount(<BackupLockCard />);
    expect(words(get("backup-lock"))).toContain("non si legge più");
    expect(find("lock-remove")).toBeDefined();
    await press("lock-set");
    await type("lock-password", "tre gatti rossi");
    await type("lock-repeat", "tre gatti rossi");
    await press("lock-continue");
    await until("lock-code");
    await turn("lock-code-saved", true);
    await press("lock-activate");
    expect(await isPasswordOf((await loadBackupLock()).current!, "tre gatti rossi")).toBe(true);
    expect(words(get("backup-lock"))).not.toContain("non si legge più");
  }, 20_000);

  it("chi non la ricorda la cambia da qui, e il codice stampato resta buono", async () => {
    const lock = await createBackupLock("tre gatti rossi", "", Date.now() - PASSWORD_CHECK_EVERY_MS, null);
    await keepBackupLock(lock);
    await mount(<BackupLockCard />);
    await type("lock-check-password", "quattro cani");
    await press("lock-check-try");
    await until("lock-check-wrong");
    await press("lock-change");
    await type("lock-password", "quattro cani blu");
    await type("lock-repeat", "quattro cani blu");
    await press("lock-continue");
    await until("lock-code");
    expect(words(get("lock-code"))).toBe(showCode(lock.code!));
    await turn("lock-code-saved", true);
    await press("lock-activate");
    const { current } = await loadBackupLock();
    expect(await isPasswordOf(current!, "quattro cani blu")).toBe(true);
    expect(find("lock-check")).toBeUndefined();
  }, 20_000);
});

describe("aprire un file di famiglia", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.store.clear();
    mocks.history = [{}];
    mocks.merge.mockResolvedValue([{ name: "Emma", added: 2 }, { name: "Zoe", added: null }]);
  });

  it("su un telefono già usato propone di unire e poi dice che cosa è arrivato", async () => {
    mocks.pick.mockResolvedValue({ kind: "open", backup });
    await mount(<FamilyBackupCard />);
    await press("family-backup-pick");
    expect(get("family-way-join").props["aria-checked"]).toBe(true);
    await press("merge-child-zoe-skip");
    await press("merge-primary-skip");
    expect(get("family-backup-merge").props.disabled).toBe(true);
    await press("merge-primary-into:primary");
    await press("merge-child-zoe-add");
    await press("family-backup-merge");
    expect(mocks.merge.mock.calls[0][1]).toEqual({ primary: { kind: "merge", into: "primary" }, "child-zoe": { kind: "add" } });
    expect(mocks.message.mock.calls[0][1]).toContain("Emma: 2 spazzolate aggiunte.");
    expect(mocks.restart).toHaveBeenCalledTimes(1);
    expect(mocks.restore).not.toHaveBeenCalled();
  });

  it("su un telefono nuovo propone di mettere tutto al suo posto", async () => {
    mocks.history = [];
    mocks.pick.mockResolvedValue({ kind: "open", backup });
    await mount(<FamilyBackupCard />);
    await press("family-backup-pick");
    expect(find("family-backup-merge")).toBeUndefined();
    await press("family-backup-restore");
    expect(mocks.restore).toHaveBeenCalledTimes(1);
  });

  it("password sbagliata, codice scritto male, poi il codice giusto; la password resta anche qui", async () => {
    const lock: BackupLock = await createBackupLock("tre gatti rossi", "gli animali", Date.now(), null);
    mocks.pick.mockResolvedValue({ kind: "locked", file: { createdAt: 1, lock: lock.envelope } });
    mocks.unlock.mockResolvedValue(null);
    await mount(<FamilyBackupCard />);
    await press("family-backup-pick");
    expect(words(get("family-unlock-hint"))).toContain("gli animali");
    await type("family-unlock-password", "un cane blu");
    await press("family-unlock-open");
    expect(words(get("family-unlock-problem"))).toContain("Controlla le maiuscole");
    await press("family-unlock-forgot");
    await type("family-unlock-code", "ABCD");
    await press("family-unlock-open-code");
    expect(words(get("family-unlock-problem"))).toContain("24 lettere");
    expect(mocks.unlock).toHaveBeenCalledTimes(1);
    mocks.unlock.mockResolvedValue({ backup, lock });
    await type("family-unlock-code", showCode(lock.code!).toLowerCase());
    await press("family-unlock-open-code");
    expect(mocks.unlock.mock.calls[1][1]).toEqual({ code: lock.code });
    await until("family-backup-merge");
    await press("family-backup-merge");
    expect((await loadBackupLock()).current?.envelope.keyId).toBe(lock.envelope.keyId);
  }, 20_000);
});
