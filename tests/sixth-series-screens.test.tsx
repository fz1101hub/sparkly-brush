import React, { act, useEffect, type ReactNode } from "react";
import { createRoot, type Root } from "test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mocks = vi.hoisted(() => ({
  extras: {} as Record<string, unknown>,
  brush: {} as Record<string, unknown>,
  profile: { id: "primary", name: "Emma" },
  lostTeeth: [] as { id: string; day: string }[],
  push: vi.fn(), navigate: vi.fn(), speak: vi.fn(), stopSpeaking: vi.fn(), vibrate: vi.fn(), playVoice: vi.fn(async () => undefined),
  confirm: vi.fn(), gate: vi.fn((action: () => void) => action()), notifications: vi.fn(async () => true),
  share: vi.fn(async (_content: { message: string }) => ({})), html: [] as string[],
  onDown: null as null | (() => void), stopSensor: vi.fn(),
  record: null as null | ((recorded: Record<string, unknown>) => void), takePicture: null as null | ((image: string) => void),
}));
vi.mock("react-native", async () => {
  const ReactModule = await import("react");
  const host = (type: string) => ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) => ReactModule.createElement(type, props, children);
  return {
    AppState: { addEventListener: () => ({ remove: () => undefined }) }, Platform: { OS: "ios" }, Pressable: host("Pressable"), Text: host("Text"), View: host("View"),
    Image: host("Image"), Switch: host("Switch"), Share: { share: mocks.share }, Vibration: { vibrate: mocks.vibrate },
    StyleSheet: { create: (styles: unknown) => styles },
  };
});
vi.mock("expo-router", () => ({ useRouter: () => ({ push: mocks.push, navigate: mocks.navigate }), useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) }));
vi.mock("@/hooks/use-colors", () => ({ useColors: () => ({}) }));
vi.mock("@/hooks/use-async-action", () => ({ useAsyncAction: () => (work: Promise<unknown>) => void work.catch(() => undefined) }));
vi.mock("@/hooks/use-current-day", () => ({ useCurrentDayTimestamp: () => new Date("2026-12-28T10:00:00").getTime() }));
vi.mock("@/hooks/use-minute-clock", () => ({ useMinuteClock: () => new Date("2026-12-28T21:00:00").getTime() }));
vi.mock("@/components/app-icon", () => ({ default: () => null }));
vi.mock("@/components/brushling-avatar", () => ({ BrushlingAvatar: () => null }));
vi.mock("@/components/design-text", async () => ({ DesignText: (await import("react-native")).Text }));
vi.mock("@/components/app-text-input", async () => ({ TextInput: (await import("react-native")).View }));
vi.mock("@/components/date-time-field", async () => {
  const { View } = await import("react-native");
  return { DateField: View, TimeField: View };
});
vi.mock("@/components/tooth-map", async () => {
  const { Pressable, View } = await import("react-native");
  const { teethFor } = await import("@/lib/learning/tooth-names");
  return {
    ToothMap: ({ dentition, marks, onPress }: { dentition: "primary" | "permanent"; marks: Record<string, string>; onPress: (tooth: unknown) => void }) => (
      <View testID="map" accessibilityHint={Object.values(marks).join()}>{teethFor(dentition).map((tooth) => <Pressable key={tooth.id} testID={`map-${tooth.id}`} onPress={() => onPress(tooth)} />)}</View>
    ),
  };
});
vi.mock("@/components/voice-recorder", () => ({ VoiceRecorder: ({ onRecorded }: { onRecorded: (recorded: Record<string, unknown>) => void }) => { mocks.record = onRecorded; return null; } }));
vi.mock("@/components/monster-camera", () => ({ MonsterCamera: ({ onTaken }: { onTaken: (image: string) => void }) => { mocks.takePicture = onTaken; return null; } }));
vi.mock("@/components/village-ui", async () => {
  const { Pressable, Text, View } = await import("react-native");
  return {
    ChoiceChips: ({ testIDPrefix, value, onChange, options }: { testIDPrefix: string; value: string; onChange: (value: string) => void; options: { value: string }[] }) => (
      <View testID={testIDPrefix} accessibilityValue={{ text: String(value) }}>{options.map((item) => <Pressable key={item.value} testID={`${testIDPrefix}-${item.value}`} onPress={() => onChange(item.value)} />)}</View>
    ),
    VillageButton: ({ label, ...props }: { label: string }) => <Pressable {...props}><Text>{label}</Text></Pressable>,
    VillageCard: ({ children }: { children: ReactNode }) => <View>{children}</View>,
    villageStyles: {},
  };
});
vi.mock("@/contexts/extras-context", async () => {
  const { useSyncExternalStore } = await import("react");
  // One record for the whole page, as in the app.
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => { listeners.add(listener); return () => void listeners.delete(listener); };
  const apply = async (change: (previous: unknown) => Record<string, unknown>) => { mocks.extras = change(mocks.extras); listeners.forEach((listener) => listener()); };
  const useExtras = () => ({ ready: true, extras: useSyncExternalStore(subscribe, () => mocks.extras), apply });
  return { useExtras, useOptionalExtras: useExtras, useOptionalCreatureName: () => null };
});
vi.mock("@/contexts/family-context", () => ({ useFamily: () => ({ active: mocks.profile, profiles: [mocks.profile] }) }));
vi.mock("@/contexts/family-context-value", () => ({ useOptionalFamily: () => ({ active: mocks.profile, profiles: [mocks.profile] }) }));
vi.mock("@/contexts/audio-feedback-context", () => ({ useAudioFeedback: () => ({ playBand: () => undefined, bandPlaying: false }) }));
vi.mock("@/contexts/brush-context", () => ({ useBrush: () => mocks.brush }));
vi.mock("@/contexts/brushling-context", () => ({ useBrushling: () => ({ selectedId: "bloopi", selected: { id: "bloopi", name: "Bloopi" }, stats: { completedSessions: 10 } }) }));
vi.mock("@/contexts/village-context", () => ({ useVillage: () => ({ ready: true, state: { dentition: "primary", lostTeeth: mocks.lostTeeth, grownTeeth: [] } }) }));
vi.mock("@/contexts/parent-gate-context", () => ({ useParentGate: () => ({ requireParent: mocks.gate }) }));
vi.mock("@/lib/speech", () => ({ speak: mocks.speak, stopSpeaking: mocks.stopSpeaking }));
vi.mock("@/lib/voice-playback", () => ({ playVoiceMessage: mocks.playVoice, stopVoiceMessage: () => undefined }));
vi.mock("@/lib/dialogs", () => ({ showMessage: vi.fn(), confirmDestructive: mocks.confirm }));
vi.mock("@/lib/reminder-platform", () => ({ requestNotifications: mocks.notifications }));
vi.mock("@/lib/face-down-sensor", () => ({ faceDownAvailable: true, watchFaceDown: (onDown: () => void) => { mocks.onDown = onDown; return mocks.stopSensor; } }));
vi.mock("@/lib/print", () => {
  const keep = async (html: string) => void mocks.html.push(html);
  return { canSharePdf: false, printHtml: keep, sharePdf: keep, printSheet: keep, shareSheet: keep };
});

import { BrushModes } from "@/components/brush-modes";
import { CureEditor, CureToday } from "@/components/cures";
import { DayShare } from "@/components/day-share";
import { HealthCardEditor, HealthCardNote } from "@/components/health-card";
import { ToothbrushLicence } from "@/components/licence";
import { MousePost } from "@/components/mouse-post";
import { MyMonster } from "@/components/my-monster";
import { PlaqueTests } from "@/components/plaque-tests";
import { PlushDentist } from "@/components/plush-dentist";
import { SessionCompanion, SessionNarrator } from "@/components/session-companion";
import { SnackDiaryCard } from "@/components/snack-diary";
import { Tantrum } from "@/components/tantrum";
import { TimeCapsules } from "@/components/time-capsule";
import { dayCode } from "@/lib/day-share";
import { DEFAULT_EXTRAS, normalizeExtras, type Extras } from "@/lib/extras";
import { markFaceDown, takeFaceDown } from "@/lib/face-down";

type Node = { props: Record<string, unknown>; children: (Node | string)[] };
let root: Root;
const all = (node: Node | string): Node[] => (typeof node === "string" ? [] : [node, ...node.children.flatMap(all)]);
const words = (node: Node | string): string => (typeof node === "string" ? node : node.children.map(words).join(" "));
const nodes = (testID: string) => all(root.container as unknown as Node).filter((node) => node.props.testID === testID);
const find = (testID: string) => nodes(testID)[0] as Node | undefined;
const read = (testID: string) => words(find(testID)!);
const page = () => words(root.container as unknown as Node);
const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 5)); });
const press = async (testID: string) => {
  await act(async () => { (find(testID)!.props.onPress as () => void)(); });
  await settle();
};
const type = async (testID: string, value: string) => {
  await act(async () => { (find(testID)!.props.onChangeText as (text: string) => void)(value); });
};
const change = async (testID: string, value: unknown, prop = "onChange") => {
  await act(async () => { (find(testID)!.props[prop] as (next: unknown) => void)(value); });
  await settle();
};
const show = async (element: ReactNode) => {
  await act(async () => root.render(<TestLocaleProvider locale="it">{element}</TestLocaleProvider>));
  await settle();
};
const saved = () => mocks.extras as unknown as Extras;
const now = new Date("2026-12-28T21:00:00").getTime();
const morning = { id: "m", startedAt: new Date("2026-12-28T07:30:00").getTime(), durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual" as const, timeConfidence: "exact" as const };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.gate.mockImplementation((action) => action());
  mocks.notifications.mockResolvedValue(true);
  mocks.extras = { ...DEFAULT_EXTRAS };
  mocks.brush = { realHistory: [], demoMode: false, isActive: false, activeElapsed: 0, activeTarget: 120, activeZone: 0, startManual: vi.fn(async () => undefined), addFromOtherPhone: vi.fn(async (sessions: unknown[]) => sessions.length) };
  mocks.profile.name = "Emma";
  mocks.lostTeeth = [];
  mocks.html.length = 0;
  mocks.onDown = null;
  takeFaceDown();
  root = createRoot();
});

describe("la cura del dentista", () => {
  it("si scrive, chiede le notifiche e compare in Oggi con le sue dosi", async () => {
    await show(<CureEditor />);
    expect(find("cure-add")!.props.disabled).toBe(true);
    await type("cure-what", " Collutorio \n");
    await press("cure-times-3");
    await press("cure-days-5");
    await press("cure-add");
    expect(saved().cures).toEqual([expect.objectContaining({ what: "Collutorio", times: ["08:00", "14:00", "20:30"], start: "2026-12-28", days: 5, done: [] })]);
    expect(normalizeExtras(saved()).cures).toEqual(saved().cures);
    expect(mocks.notifications).toHaveBeenCalledTimes(1);
    expect(find("cure-no-notifications")).toBeUndefined();
    await show(<CureToday key="home" ink="#000" />);
    await press("cure-dose-14:00");
    expect(saved().cures[0].done).toEqual(["2026-12-28 14:00"]);
    expect(find("cure-dose-14:00")!.props["aria-checked"]).toBe(true);
  });

  it("due orari uguali non passano, e senza notifiche lo dice", async () => {
    mocks.notifications.mockResolvedValue(false);
    await show(<CureEditor />);
    await type("cure-what", "Gel");
    await change("cure-time-1", "08:00");
    expect(page()).toContain("Due orari sono uguali");
    expect(find("cure-add")!.props.disabled).toBe(true);
    await change("cure-time-1", "07:00");
    await press("cure-add");
    expect(saved().cures[0].times).toEqual(["07:00", "08:00"]);
    expect(find("cure-no-notifications")).toBeDefined();
  });

  it("finita dice che è finita e si elimina con una conferma; in Oggi non c'è più", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, cures: [{ id: "a", what: "Gel", times: ["20:30"], start: "2026-12-20", days: 3, done: [] }] };
    await show(<><CureEditor /><CureToday ink="#000" /></>);
    expect(find("cure-over")).toBeDefined();
    expect(find("home-cure")).toBeUndefined();
    await press("cure-remove");
    expect(saved().cures).toHaveLength(1);
    await act(async () => { (mocks.confirm.mock.calls[0][0] as { onConfirm: () => void }).onConfirm(); });
    expect(saved().cures).toEqual([]);
  });
});

describe("la scheda salute", () => {
  it("si salva insieme e si vede nel pronto soccorso solo se il genitore vuole", async () => {
    await show(<><HealthCardEditor /><HealthCardNote /></>);
    expect(find("first-aid-health")).toBeUndefined();
    await type("health-allergies", "lattice");
    await type("health-tell", "paura degli aghi");
    expect(saved().healthCard.allergies).toBe("");
    await press("health-save");
    expect(saved().healthCard).toMatchObject({ allergies: "lattice", tell: "paura degli aghi", medicines: "" });
    expect(find("health-saved")).toBeDefined();
    await show(<HealthCardNote key="note" />);
    expect(read("first-aid-health")).toMatch(/Allergie *: +lattice/);
    expect(read("first-aid-health")).not.toContain("Medicine");
    await show(<><HealthCardEditor key="two" /><HealthCardNote key="note2" /></>);
    await change("health-first-aid", false, "onValueChange");
    await show(<HealthCardNote key="note3" />);
    expect(find("first-aid-health")).toBeUndefined();
  });
});

describe("la giornata all'altro genitore", () => {
  it("manda le spazzolate di oggi in un messaggio che l'altro telefono legge", async () => {
    mocks.brush.realHistory = [morning, { ...morning, id: "old", startedAt: morning.startedAt - 86_400_000 }];
    mocks.extras = { ...DEFAULT_EXTRAS, offlineToday: { day: "2026-12-28", morning: false, evening: true } };
    await show(<DayShare />);
    expect(nodes("day-share-line").map(words)).toEqual(["07:30: completa, 120 secondi", "Sera: denti lavati senza app"]);
    await press("day-share-send");
    const { message } = mocks.share.mock.calls[0][0];
    expect(message).toContain("La giornata di Emma, 28 dicembre");

    // The other phone: nothing yet, same child.
    mocks.brush.realHistory = [];
    mocks.extras = { ...DEFAULT_EXTRAS };
    await show(<DayShare key="other" />);
    expect(find("day-share-empty")).toBeDefined();
    expect(find("day-share-send")!.props.disabled).toBe(true);
    await type("day-share-input", message);
    expect(read("day-share-preview")).toContain("07:30: completa, 120 secondi");
    expect(find("day-share-other-child")).toBeUndefined();
    await press("day-share-add");
    expect(mocks.brush.addFromOtherPhone).toHaveBeenCalledWith([expect.objectContaining({ startedAt: morning.startedAt, source: "manual" })]);
    expect(saved().protectedDays).toEqual([{ day: "2026-12-28", reason: "offline" }]);
    expect(read("day-share-added")).toBe("2 spazzolate aggiunte.");
    expect(find("day-share-preview")).toBeUndefined();
  });

  it("incollata due volte non si conta due volte", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, protectedDays: [{ day: "2026-12-27", reason: "offline" }] };
    (mocks.brush.addFromOtherPhone as ReturnType<typeof vi.fn>).mockResolvedValue(0);
    await show(<DayShare />);
    await type("day-share-input", dayCode({ name: "Emma", day: "2026-12-27", sessions: [], offline: { morning: false, evening: true } }));
    await press("day-share-add");
    expect(read("day-share-added")).toBe("C’era già tutto: niente da aggiungere.");
  });

  it("avvisa se parla di un altro bambino, se è rovinato, e senza finestra mostra il testo", async () => {
    mocks.brush.realHistory = [morning];
    mocks.share.mockRejectedValueOnce(new Error("unsupported"));
    await show(<DayShare />);
    await press("day-share-send");
    expect(read("day-share-message")).toContain("SBG1-");
    await type("day-share-input", dayCode({ name: "Leo", day: "2026-12-28", sessions: [], offline: { morning: true, evening: false } }));
    expect(read("day-share-other-child")).toContain("Leo");
    await type("day-share-input", "ciao");
    expect(read("day-share-problem")).toContain("manca il codice");
    mocks.brush = { ...mocks.brush, demoMode: true };
    await show(<DayShare key="demo" />);
    expect(find("day-share-send")!.props.disabled).toBe(true);
  });
});

describe("patente, pastiglie, merende", () => {
  it("un grande conferma ogni cosa e con l'ultima la patente si stampa", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, licence: { paste: "2026-12-01", surfaces: "2026-12-01", back: "2026-12-01", time: "2026-12-01" } };
    await show(<ToothbrushLicence />);
    expect(read("licence-count")).toBe("Imparate: 4 su 5");
    expect(find("licence-ready")).toBeUndefined();
    mocks.gate.mockImplementationOnce(() => undefined);
    await press("licence-spit");
    expect(find("licence-ready")).toBeUndefined();
    await press("licence-spit");
    expect(read("licence-ready")).toContain("Emma");
    await press("licence-print");
    expect(mocks.html[0]).toContain("Emma");
    expect(mocks.html[0]).toContain("28 dicembre 2026");
    await press("licence-spit");
    expect(find("licence-ready")).toBeUndefined();
  });

  it("segna i denti colorati sulle due mappe e confronta le prove", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, plaqueTests: [{ id: "old", day: "2026-11-20", teeth: [55, 54, 16] }] };
    await show(<PlaqueTests />);
    const babyMolar = all(find("map")!).find((node) => String(node.props.testID).startsWith("map-") && node.props.testID !== "map")!.props.testID as string;
    await press(babyMolar);
    expect(read("plaque-count")).toBe("1 dente colorato");
    expect(find("map")!.props.accessibilityHint).toBe("stained");
    await press("plaque-map-permanent");
    expect(find("map")!.props.accessibilityHint).toBe("");
    await press(babyMolar);
    expect(read("plaque-count")).toBe("2 denti colorati");
    await press("plaque-save");
    expect(saved().plaqueTests).toHaveLength(2);
    expect(read("plaque-compare")).toBe("Denti colorati: prima 3, adesso 2.");
    expect(read("plaque-next")).toContain("27 gennaio 2027");
    expect(read("plaque-count")).toBe("0 denti colorati");
    await press("plaque-remove-old");
    expect(find("plaque-compare")).toBeUndefined();
  });

  it("il diario si apre oggi, si riempie, si corregge e ricomincia solo con una conferma", async () => {
    await show(<SnackDiaryCard />);
    await press("snacks-start");
    expect(read("snacks-progress")).toBe("Giorno 1 di 4");
    expect(all(find("snacks-day")!).filter((node) => node.props.testID !== "snacks-day")).toHaveLength(1);
    // Nine in the evening: that moment is already chosen.
    expect(find("snacks-moment")!.props.accessibilityValue).toEqual({ text: "evening" });
    await press("snacks-moment-afternoon");
    await press("snacks-add-juice");
    await press("snacks-add-juice");
    expect(saved().snackDiary!.snacks).toHaveLength(2);
    expect(saved().snackDiary!.snacks[0]).toMatchObject({ day: "2026-12-28", moment: "afternoon", kind: "juice" });
    await press("snack");
    expect(saved().snackDiary!.snacks).toHaveLength(1);
    await press("snacks-again");
    expect(saved().snackDiary!.snacks).toHaveLength(1);
    mocks.extras = { ...DEFAULT_EXTRAS, snackDiary: { start: "2026-12-20", snacks: [] } };
    await show(<SnackDiaryCard key="over" />);
    expect(read("snacks-progress")).toContain("rapporto");
  });
});

describe("le spazzolate speciali", () => {
  it("fa sentire la voce scelta con il nome del bambino", async () => {
    await show(<BrushModes />);
    await press("commentator-pirate");
    expect(saved().commentator).toBe("pirate");
    expect(mocks.speak).toHaveBeenCalledWith(expect.stringMatching(/Arrr.*Emma/), "it", expect.objectContaining({ pitch: 0.7 }));
    await press("commentator-none");
    expect(saved().commentator).toBeNull();
    expect(mocks.stopSpeaking).toHaveBeenCalled();
    await change("sky-switch", true, "onValueChange");
    expect(saved().nightSky).toBe(true);
    // Today is not the backwards day.
    expect(find("modes-backwards")).toBeUndefined();
  });

  it("a faccia in giù parte una volta sola e torna a Oggi", async () => {
    await show(<BrushModes />);
    await press("face-down-ready");
    expect(mocks.speak).toHaveBeenCalledWith("Adesso posa il telefono a faccia in giù.", "it");
    expect(find("face-down-waiting")).toBeDefined();
    await act(async () => { mocks.onDown!(); });
    expect(mocks.brush.startManual).toHaveBeenCalledTimes(1);
    expect(mocks.navigate).toHaveBeenCalledWith("/(tabs)");
    expect(mocks.stopSensor).toHaveBeenCalled();
    expect(find("face-down-waiting")).toBeUndefined();
  });

  it("annullata, spegne il sensore e non parte", async () => {
    await show(<BrushModes />);
    await press("face-down-ready");
    await press("face-down-ready");
    expect(mocks.stopSensor).toHaveBeenCalledTimes(1);
    expect(mocks.brush.startManual).not.toHaveBeenCalled();
  });
});

describe("la voce durante la spazzolata", () => {
  const play = async (seconds: number[]) => {
    for (const activeElapsed of seconds) {
      mocks.brush = { ...mocks.brush, isActive: true, activeElapsed };
      await show(<SessionNarrator />);
    }
    mocks.brush = { ...mocks.brush, isActive: false, activeElapsed: 0 };
    await show(<SessionNarrator />);
  };
  const said = () => mocks.speak.mock.calls.map(([line]) => line as string);

  it("la telecronaca annuncia le zone e la vittoria", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, commentator: "sport" };
    // Between the last two moments there is a remark too.
    await play([1, 30, 60, 90, 119.5]);
    expect(said()[0]).toContain("Emma entra in campo");
    expect(said()[1]).toContain("Alto a sinistra");
    expect(said()).toHaveLength(6);
    expect(said()[5]).toContain("Vittoria di Emma");
    expect(said().join()).not.toMatch(/[{}]/);
    expect(mocks.vibrate).not.toHaveBeenCalled();
  });

  it("interrotta a metà non festeggia", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, commentator: "sport" };
    await play([1, 30]);
    expect(said().join()).not.toContain("Vittoria");
    expect(mocks.stopSpeaking).toHaveBeenCalled();
  });

  it("nel giorno al contrario dice le zone dall'ultima alla prima", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, commentator: "robot", backwardsDays: ["2026-12-28"] };
    await play([1, 30, 60, 90]);
    expect(said()[1]).toContain("Basso a sinistra");
    expect(said()[3]).toContain("Alto a destra");
  });

  it("a faccia in giù dice e fa sentire ogni zona, anche senza altre voci, e la fine", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, creatureVoice: false };
    markFaceDown();
    await play([1, 30, 60, 90, 120]);
    expect(said()).toHaveLength(5);
    expect(said()[0]).toMatch(/alto a destra/i);
    expect(said()[4]).toContain("Finito!");
    expect(mocks.vibrate.mock.calls.map(([pattern]) => (pattern as number[]).length)).toEqual([3, 5, 7, 9, 2]);
    // The next one, with the screen up, is silent again.
    mocks.speak.mockClear();
    await play([1, 30]);
    expect(said()).toEqual([]);
  });

  it("il mostro del bambino svanisce zona dopo zona", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, monster: { image: "/9j/AAAA", name: "Placcone", day: "2026-12-10" } };
    const opacity = async (activeElapsed: number) => {
      mocks.brush = { ...mocks.brush, isActive: true, activeElapsed };
      await show(<SessionCompanion ink="#000" />);
      return (find("session-monster")!.props.style as { opacity: number }[])[1].opacity;
    };
    const start = await opacity(1);
    expect(start).toBeGreaterThan(0.9);
    expect(await opacity(70)).toBeLessThan(start);
    expect(await opacity(119.9)).toBeLessThan(0.3);
    expect(find("session-monster")!.props.accessibilityLabel).toBe("Placcone");
  });
});

describe("capricci e peluche", () => {
  it("una risposta debole non chiude, una buona sì, e dopo tre si va a lavarsi", async () => {
    await show(<Tantrum />);
    expect(read("tantrum-progress")).toBe("Capriccio 1 di 3");
    await press("tantrum-weak");
    expect(read("tantrum-says")).toContain("non mi convince");
    expect(find("tantrum-weak")!.props.disabled).toBe(true);
    for (const answer of ["tantrum-good0", "tantrum-good1", "tantrum-good0"]) {
      await press(answer);
      await press("tantrum-next");
    }
    expect(read("tantrum-says")).toContain("Ci laviamo i denti insieme?");
    await press("tantrum-brush");
    expect(mocks.navigate).toHaveBeenCalledWith("/(tabs)");
    expect(read("tantrum-progress")).toBe("Capriccio 1 di 3");
  });

  it("la visita del peluche si salva, si stampa e il modulo torna vuoto", async () => {
    await show(<PlushDentist />);
    expect(find("plush-save")!.props.disabled).toBe(true);
    await press("plush-kind-dinosaur");
    await type("plush-name", "Teo");
    for (let tooth = 0; tooth < 3; tooth += 1) await press("plush-tooth-add");
    await press("plush-finding-honey");
    await press("plush-finding-shiny");
    await press("plush-finding-shiny");
    await press("plush-advice-hug");
    await press("plush-save");
    const [visit] = saved().plushVisits;
    expect(visit).toMatchObject({ name: "Teo", kind: "dinosaur", teeth: 3, findings: ["honey"], advice: ["hug"], day: "2026-12-28" });
    expect(read("plush-teeth")).toContain("0");
    await press(`plush-print-${visit.id}`);
    expect(mocks.html[0]).toContain("Teo");
    expect(mocks.html[0]).toContain("Emma");
    await press(`plush-remove-${visit.id}`);
    expect(saved().plushVisits).toEqual([]);
  });

  it("la lettera porta il nome e il dente", async () => {
    await show(<MousePost tooth="Incisivo" date="3 maggio 2026" />);
    await press("mouse-post-print");
    expect(mocks.html[0]).toContain("Ciao Emma!");
    expect(mocks.html[0]).toContain("Incisivo · 3 maggio 2026");
    mocks.profile.name = "Il mio sorriso";
    await show(<MousePost key="two" tooth="Incisivo" date="3 maggio 2026" />);
    await press("mouse-post-print");
    expect(mocks.html[1]).toContain(">Ciao!<");
  });
});

describe("la capsula del tempo", () => {
  it("chiusa non dice che cosa c'è dentro, e si apre con il dente", async () => {
    await show(<TimeCapsules />);
    await press("capsule-new");
    expect(find("capsule-seal")!.props.disabled).toBe(true);
    await type("capsule-write", "So andare in bici!");
    await act(async () => mocks.record!({ audio: "AAAA", mimeType: "audio/mp4", seconds: 4, recordedAt: 1 }));
    await press("capsule-seal");
    expect(saved().capsules).toEqual([expect.objectContaining({ opens: "tooth", text: "So andare in bici!", audio: { audio: "AAAA", mimeType: "audio/mp4", seconds: 4 }, openedOn: null })]);
    expect(find("capsule-closed")).toBeDefined();
    expect(page()).not.toContain("bici");
    mocks.lostTeeth = [{ id: "t", day: "2099-01-01" }];
    await show(<TimeCapsules key="later" />);
    await press("capsule-open");
    expect(mocks.playVoice).toHaveBeenCalledWith(expect.objectContaining({ audio: "AAAA" }));
    expect(read("capsule-text")).toBe("So andare in bici!");
    expect(saved().capsules[0].openedOn).toBe("2026-12-28");
  });

  it("senza data di nascita manda a scriverla, e oltre tre chiuse aspetta", async () => {
    await show(<TimeCapsules />);
    await press("capsule-new");
    await type("capsule-write", "Ciao");
    await press("capsule-when-birthday");
    expect(find("capsule-seal")!.props.disabled).toBe(true);
    await press("capsule-birthday");
    expect(mocks.push).toHaveBeenCalledWith("/(tabs)/birthday");
    const capsule = { sealedAt: now, opens: "tooth", teeth: [], text: "x", audio: null, openedOn: null };
    mocks.extras = { ...DEFAULT_EXTRAS, capsules: ["a", "b", "c"].map((id) => ({ ...capsule, id })) };
    await show(<TimeCapsules key="full" />);
    expect(find("capsule-full")).toBeDefined();
    expect(find("capsule-new")).toBeUndefined();
    await press("capsule-remove");
    expect(saved().capsules).toHaveLength(3);
    await act(async () => { (mocks.confirm.mock.calls[0][0] as { onConfirm: () => void }).onConfirm(); });
    expect(saved().capsules).toHaveLength(2);
  });
});

describe("il mostro disegnato", () => {
  it("la foto prende il posto del mostro, tiene il nome e si può togliere", async () => {
    await show(<MyMonster />);
    expect(find("monster-picture")).toBeUndefined();
    await act(async () => mocks.takePicture!("/9j/AAAA"));
    await settle();
    expect((find("monster-picture")!.props.source as { uri: string }).uri).toBe("data:image/jpeg;base64,/9j/AAAA");
    expect(find("monster-save-name")!.props.disabled).toBe(true);
    await type("monster-name", " Placcone ");
    await press("monster-save-name");
    expect(saved().monster).toEqual({ image: "/9j/AAAA", name: "Placcone", day: "2026-12-28" });
    await act(async () => mocks.takePicture!("/9j/BBBB"));
    await settle();
    expect(saved().monster).toMatchObject({ image: "/9j/BBBB", name: "Placcone" });
    await press("monster-remove");
    await act(async () => { (mocks.confirm.mock.calls[0][0] as { onConfirm: () => void }).onConfirm(); });
    await settle();
    expect(saved().monster).toBeNull();
    expect(find("monster-picture")).toBeUndefined();
  });
});
