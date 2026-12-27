import React, { act, useEffect, type ReactNode } from "react";
import { createRoot, type Root } from "test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mocks = vi.hoisted(() => ({
  store: new Map<string, string>(),
  params: {} as { story?: string; at?: string },
  exportFile: vi.fn(),
}));
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: { getItem: async (key: string) => mocks.store.get(key) ?? null, setItem: async (key: string, value: string) => void mocks.store.set(key, value) },
}));
vi.mock("react-native", async () => {
  const ReactModule = await import("react");
  const host = (type: string) => ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) => ReactModule.createElement(type, props, children);
  return {
    AppState: { addEventListener: () => ({ remove: () => undefined }) }, Platform: { OS: "ios" }, Pressable: host("Pressable"), Switch: host("Switch"), Text: host("Text"), View: host("View"),
    StyleSheet: { create: (styles: unknown) => styles },
  };
});
vi.mock("expo-router", () => ({ useLocalSearchParams: () => mocks.params, useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) }));
vi.mock("@/hooks/use-colors", () => ({ useColors: () => ({}) }));
vi.mock("@/components/design-text", async () => ({ DesignText: (await import("react-native")).Text }));
vi.mock("@/components/app-text-input", async () => ({ TextInput: (await import("react-native")).View }));
vi.mock("@/components/voice-recorder", () => ({ VoiceRecorder: () => null }));
vi.mock("@/components/family-file-unlock", () => ({ FamilyFileUnlock: () => null }));
vi.mock("@/components/family-file-preview", () => ({ FamilyFilePreview: () => null }));
vi.mock("@/components/village-ui", async () => {
  const { Pressable, Text, View } = await import("react-native");
  return {
    ChoiceChips: ({ testIDPrefix, value, onChange, options }: { testIDPrefix: string; value: string; onChange: (value: string) => void; options: { value: string }[] }) => (
      <View testID={testIDPrefix} accessibilityValue={{ text: value }}>{options.map((item) => <Pressable key={item.value} testID={`${testIDPrefix}-${item.value}`} onPress={() => onChange(item.value)} />)}</View>
    ),
    VillageButton: ({ label, ...props }: { label: string }) => <Pressable {...props}><Text>{label}</Text></Pressable>,
    VillageCard: ({ children }: { children: ReactNode }) => <View>{children}</View>,
    villageStyles: {},
  };
});
vi.mock("@/hooks/use-async-action", () => ({ useAsyncAction: () => (work: Promise<unknown>) => void work }));
vi.mock("@/lib/voice-playback", () => ({ playVoiceFile: async () => undefined, stopVoiceMessage: () => undefined }));
vi.mock("@/lib/home-voice-files", () => ({ homeVoicesAvailable: true, homeVoiceUri: () => "", removeHomeReading: async () => undefined, saveHomeVoicePage: async () => undefined }));
vi.mock("@/contexts/app-restart", () => ({ useAppRestart: () => () => undefined }));
vi.mock("@/contexts/brush-context", () => ({ useBrush: () => ({ isActive: false, demoMode: false, history: [] }) }));
vi.mock("@/contexts/family-context", () => ({ useFamily: () => ({ profiles: [{ id: "primary", name: "Emma", createdAt: 1 }] }) }));
vi.mock("@/lib/reminder-platform", () => ({ reminderAdapter: {} }));
vi.mock("@/lib/reminders", () => ({ getReminderService: () => ({}), reminderText: () => ({}) }));
vi.mock("@/lib/backup-lock", () => ({ keepBackupLock: async () => undefined, loadBackupLock: async () => ({ current: null }) }));
vi.mock("@/lib/family-backup", () => ({
  familyBackupAvailable: true, exportFamilyBackup: mocks.exportFile, loadAutoBackup: async () => ({ enabled: false, lastAt: null, directoryUri: null, copyFailed: false }),
  listAutoBackups: async () => [], FamilyRestoreInterrupted: class extends Error {},
}));

import { FamilyBackupCard } from "@/components/family-backup-card";
import { HomeVoicesEditor } from "@/components/home-voices-editor";
import { backupHealthRecord } from "@/lib/backup-health";
import { familyStoriesRecord } from "@/lib/family-stories";
import { homeVoicesRecord } from "@/lib/home-voices";
import { STORIES } from "@/lib/learning/stories";

type Node = { props: Record<string, unknown>; children: (Node | string)[] };
let root: Root;
const all = (node: Node | string): Node[] => (typeof node === "string" ? [] : [node, ...node.children.flatMap(all)]);
const find = (testID: string) => all(root.container as unknown as Node).find((node) => node.props.testID === testID);
const chosen = () => (find("home-voices-story")?.props.accessibilityValue as { text: string } | undefined)?.text;
const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 10)); });
const press = async (testID: string) => {
  await act(async () => { (find(testID)!.props.onPress as () => void)(); });
  await settle();
};
const show = async (element: ReactNode) => {
  await act(async () => root.render(<TestLocaleProvider locale="it">{element}</TestLocaleProvider>));
  await settle();
};

beforeEach(async () => {
  mocks.params = {};
  mocks.exportFile.mockReset();
  root = createRoot();
  await familyStoriesRecord.change((previous) => ({ ...previous, stories: ["a", "b"].map((id) => ({ id, title: `Storia ${id}`, hero: "bloopi" as const, locale: "it" as const, pages: [`Testo ${id}`] })) }));
  await homeVoicesRecord.change((previous) => ({ ...previous, readings: [{ id: "nonna", story: "casa-a", reader: "Nonna", createdAt: 1, pages: [{ file: "x.m4a", seconds: 3 }, null, null, null] }] }));
  await backupHealthRecord.change(() => ({ version: 1, sharedAt: null, checkedAt: null, snoozedAt: null }));
});

describe("«Registra una voce» da una storia di casa", () => {
  const openReading = async () => {
    const button = all(root.container as unknown as Node).find((node) => node.props.icon === "mic" && node.props.accessibilityLabel);
    await act(async () => { (button!.props.onPress as () => void)(); });
    await settle();
  };

  it("chiude la registrazione di un'altra storia rimasta aperta", async () => {
    await show(<HomeVoicesEditor />);
    await openReading();
    expect(find("home-voices-page")).toBeDefined();
    mocks.params = { story: "casa-b", at: "1" };
    await show(<HomeVoicesEditor />);
    expect(find("home-voices-page")).toBeUndefined();
    expect(chosen()).toBe("casa-b");
  });

  it("ogni tocco conta, anche sullo stesso pulsante di prima", async () => {
    mocks.params = { story: "casa-b", at: "1" };
    await show(<HomeVoicesEditor />);
    await press(`home-voices-story-${STORIES[1].id}`);
    expect(chosen()).toBe(STORIES[1].id);
    await show(<HomeVoicesEditor />);
    expect(chosen()).toBe(STORIES[1].id);
    mocks.params = { story: "casa-b", at: "2" };
    await show(<HomeVoicesEditor />);
    expect(chosen()).toBe("casa-b");
  });
});

describe("il file di famiglia è al sicuro?", () => {
  it("dopo la condivisione lo chiede, e conta solo il sì", async () => {
    mocks.exportFile.mockResolvedValue({ children: 1, sessions: 3, createdAt: 1_700_000_000_000 });
    await show(<FamilyBackupCard />);
    expect(find("family-backup-ask")).toBeUndefined();
    await press("family-backup-export");
    expect(find("family-backup-ask")).toBeDefined();
    await press("family-backup-ask-no");
    expect(find("family-backup-ask")).toBeUndefined();
    expect((await backupHealthRecord.load()).sharedAt).toBeNull();
    await press("family-backup-export");
    await press("family-backup-ask-yes");
    expect(find("family-backup-ask")).toBeUndefined();
    expect((await backupHealthRecord.load()).sharedAt).toBe(1_700_000_000_000);
  });

  it("se il file non è uscito non chiede niente", async () => {
    mocks.exportFile.mockRejectedValue(new Error("niente condivisione"));
    await show(<FamilyBackupCard />);
    await press("family-backup-export");
    expect(find("family-backup-ask")).toBeUndefined();
    expect(find("family-backup-message")).toBeDefined();
  });
});
