import React, { act, useEffect, type ReactNode } from "react";
import { createRoot, type Root } from "test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mocks = vi.hoisted(() => ({
  store: new Map<string, string>(),
  sessions: 20,
  auto: { enabled: false, lastAt: null as number | null, directoryUri: null as string | null, copyFailed: false },
  pick: vi.fn(),
  check: vi.fn(async () => ({ children: 2, sessions: 31 })),
  push: vi.fn(),
}));
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: { getItem: async (key: string) => mocks.store.get(key) ?? null, setItem: async (key: string, value: string) => void mocks.store.set(key, value) },
}));
vi.mock("react-native", async () => {
  const ReactModule = await import("react");
  const host = (type: string) => ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) => ReactModule.createElement(type, props, children);
  return { AppState: { addEventListener: () => ({ remove: () => undefined }) }, Pressable: host("Pressable"), Text: host("Text"), View: host("View"), StyleSheet: { create: (styles: unknown) => styles } };
});
vi.mock("expo-router", () => ({ useRouter: () => ({ push: mocks.push }), useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) }));
vi.mock("@/hooks/use-colors", () => ({ useColors: () => ({}) }));
vi.mock("@/components/design-text", async () => ({ DesignText: (await import("react-native")).Text }));
vi.mock("@/components/family-file-unlock", async () => {
  const { Pressable } = await import("react-native");
  return { FamilyFileUnlock: ({ onOpen }: { onOpen: (backup: unknown) => void }) => <Pressable testID="unlock" onPress={() => onOpen({ createdAt: Date.now(), children: [] })} /> };
});
vi.mock("@/components/village-ui", async () => {
  const { Pressable, Text, View } = await import("react-native");
  return {
    VillageButton: ({ label, ...props }: { label: string }) => <Pressable {...props}><Text>{label}</Text></Pressable>,
    VillageCard: ({ children }: { children: ReactNode }) => <View>{children}</View>,
    villageStyles: {},
  };
});
vi.mock("@/contexts/brush-context", () => ({ useBrush: () => ({ isActive: false, demoMode: false }) }));
vi.mock("@/contexts/brushling-context", () => ({ useBrushling: () => ({ stats: { completedSessions: mocks.sessions } }) }));
vi.mock("@/hooks/use-async-action", () => ({ useAsyncAction: () => (work: Promise<unknown>) => void work }));
vi.mock("@/lib/family-backup", () => ({ familyBackupAvailable: true, loadAutoBackup: async () => mocks.auto, pickFamilyBackup: mocks.pick, checkFamilyBackup: mocks.check }));

import { BackupHealthCard, BackupReminder } from "@/components/backup-health";
import { BACKUP_OLD_AFTER_MS, backupHealthRecord, backupIsOld, lastOutside, noteShared } from "@/lib/backup-health";

const DAY = 86_400_000;
type Node = { props: Record<string, unknown>; children: (Node | string)[] };
let root: Root;
const all = (node: Node | string): Node[] => (typeof node === "string" ? [] : [node, ...node.children.flatMap(all)]);
const find = (testID: string) => all(root.container as unknown as Node).find((node) => node.props.testID === testID);
const words = (testID: string) => {
  const read = (node: Node | string): string => (typeof node === "string" ? node : node.children.map(read).join(""));
  return read(find(testID) ?? expect.fail(`manca ${testID}`));
};
const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 10)); });
const press = async (testID: string) => {
  await act(async () => { (find(testID)!.props.onPress as () => void)(); });
  await settle();
};
async function mount(element: ReactNode) {
  root = createRoot();
  await act(async () => root.render(<TestLocaleProvider locale="it">{element}</TestLocaleProvider>));
  await settle();
}

beforeEach(async () => {
  vi.clearAllMocks();
  mocks.store.clear();
  mocks.sessions = 20;
  mocks.auto = { enabled: false, lastAt: null, directoryUri: null, copyFailed: false };
  await backupHealthRecord.change(() => ({ version: 1, sharedAt: null, checkedAt: null, snoozedAt: null }));
});

describe("il backup è al sicuro?", () => {
  it("conta il file più recente fuori dal telefono", async () => {
    const now = Date.now();
    expect(lastOutside({ version: 1, sharedAt: 5, checkedAt: 99, snoozedAt: null }, 7)).toBe(7);
    expect(lastOutside({ version: 1, sharedAt: null, checkedAt: 99, snoozedAt: null }, null)).toBeNull();
    expect(backupIsOld(null, now)).toBe(true);
    expect(backupIsOld(now - BACKUP_OLD_AFTER_MS + 1, now)).toBe(false);
    expect(backupIsOld(now - BACKUP_OLD_AFTER_MS, now)).toBe(true);
    expect(backupIsOld(now + 10 * DAY, now)).toBe(true);
    await noteShared(now);
    await noteShared(now - 5 * DAY);
    expect((await backupHealthRecord.load()).sharedAt).toBe(now);
  });

  it("avvisa solo se c'è qualcosa da perdere e nessun file recente", async () => {
    await mount(<BackupReminder />);
    expect(find("backup-reminder")).toBeDefined();
    await press("backup-reminder-open");
    expect(mocks.push).toHaveBeenCalledWith("/(tabs)/backup");

    mocks.sessions = 3;
    await mount(<BackupReminder />);
    expect(find("backup-reminder")).toBeUndefined();

    mocks.sessions = 20;
    await noteShared(Date.now() - 2 * DAY);
    await mount(<BackupReminder />);
    expect(find("backup-reminder")).toBeUndefined();
  });

  it("la copia automatica in una cartella conta, quella non riuscita no", async () => {
    mocks.auto = { enabled: true, lastAt: Date.now() - DAY, directoryUri: "content://drive", copyFailed: false };
    await mount(<BackupReminder />);
    expect(find("backup-reminder")).toBeUndefined();
    mocks.auto = { ...mocks.auto, copyFailed: true };
    await mount(<BackupReminder />);
    expect(find("backup-reminder")).toBeDefined();
  });

  it("«ricordamelo fra un mese» lo toglie per un mese", async () => {
    await mount(<BackupReminder />);
    await press("backup-reminder-later");
    expect(find("backup-reminder")).toBeUndefined();
    await backupHealthRecord.change((previous) => ({ ...previous, snoozedAt: Date.now() - 31 * DAY }));
    await settle();
    expect(find("backup-reminder")).toBeDefined();
  });

  it("la prova dice quanto c'è nel file, e se non si apre lo dice", async () => {
    await mount(<BackupHealthCard />);
    expect(words("backup-health-last")).toMatch(/Nessun file/);
    mocks.pick.mockResolvedValueOnce({ kind: "open", backup: { createdAt: Date.now(), children: [] } });
    await press("backup-health-try");
    expect(words("backup-health-result")).toMatch(/2 bambini e 31 spazzolate/);
    expect((await backupHealthRecord.load()).checkedAt).toBeGreaterThan(0);

    mocks.pick.mockRejectedValueOnce(new Error("rotto"));
    await press("backup-health-try");
    expect(words("backup-health-result")).toMatch(/non si apre/);

    // The parent closed the file picker: nothing is said.
    mocks.pick.mockResolvedValueOnce(null);
    await press("backup-health-try");
    expect(find("backup-health-result")).toBeUndefined();
  });

  it("un file con password si apre prima, un file vecchio si dice", async () => {
    await mount(<BackupHealthCard />);
    mocks.pick.mockResolvedValueOnce({ kind: "locked", file: { createdAt: 1, lock: { keyId: "k" } } });
    await press("backup-health-try");
    expect(mocks.check).not.toHaveBeenCalled();
    await press("unlock");
    expect(words("backup-health-result")).toMatch(/funziona/);
    mocks.pick.mockResolvedValueOnce({ kind: "open", backup: { createdAt: Date.now() - 40 * DAY, children: [] } });
    await press("backup-health-try");
    expect(words("backup-health-result")).toMatch(/funziona.*più di un mese/);
  });
});
