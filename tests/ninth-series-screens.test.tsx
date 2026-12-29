import React, { act, useEffect, type ReactNode } from "react";
import { createRoot, type Root } from "test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mocks = vi.hoisted(() => ({
  now: 0, store: new Map<string, string>(), sessions: {} as Record<string, unknown[]>, history: [] as unknown[], restoring: false,
  extras: {} as Record<string, unknown>,
  profiles: [{ id: "primary", name: "Emma" }, { id: "leo", name: "Leo" }],
  share: vi.fn(), speakLines: vi.fn(), speak: vi.fn(), confirm: vi.fn(), gate: vi.fn((action: () => void) => action()), sharePicture: vi.fn(async () => undefined),
  html: [] as string[],
}));
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: { getItem: async (key: string) => mocks.store.get(key) ?? null, setItem: async (key: string, value: string) => void mocks.store.set(key, value) },
}));
vi.mock("react-native", async () => {
  const ReactModule = await import("react");
  const host = (type: string) => ({ children, onLayout, ...props }: Record<string, unknown> & { children?: ReactNode; onLayout?: (event: unknown) => void }) => {
    ReactModule.useEffect(() => onLayout?.({ nativeEvent: { layout: { width: 300, height: 100 } } }));
    return ReactModule.createElement(type, props, children);
  };
  return {
    Platform: { OS: "ios" }, Pressable: host("Pressable"), Text: host("Text"), View: host("View"), Image: host("Image"), Share: { share: mocks.share },
    StyleSheet: { create: (styles: unknown) => styles },
  };
});
vi.mock("react-native-svg", () => ({ SvgXml: () => null }));
vi.mock("expo-router", () => ({ useRouter: () => ({ push: vi.fn() }), useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) }));
vi.mock("@/hooks/use-colors", () => ({ useColors: () => ({}) }));
vi.mock("@/hooks/use-async-action", () => ({ useAsyncAction: () => (work: Promise<unknown>) => void work.catch((error) => { throw error; }) }));
vi.mock("@/hooks/use-minute-clock", () => ({ useMinuteClock: () => mocks.now }));
vi.mock("@/hooks/use-current-day", () => ({ useCurrentDayTimestamp: () => mocks.now }));
vi.mock("@/hooks/use-restore-active", () => ({ useRestoreActive: () => mocks.restoring }));
vi.mock("@/hooks/use-family-histories", () => ({ useFamilyHistories: () => [{ profileId: "primary", name: "Emma", history: mocks.history }] }));
vi.mock("@/lib/brush-storage", () => ({ getBrushStorage: (id: string) => ({ loadSessionsSince: async () => mocks.sessions[id] ?? [] }) }));
vi.mock("@/contexts/grown-ups-context", () => ({ useGrownUps: () => ({ data: { people: [], sessions: [] } }) }));
vi.mock("@/contexts/village-context", () => ({ useVillage: () => ({ ready: true, state: { lostTeeth: [], grownTeeth: [] } }) }));
vi.mock("@/lib/postcard-capture", () => ({ canSharePostcard: true, sharePostcard: mocks.sharePicture }));
vi.mock("@/components/app-icon", () => ({ default: () => null }));
vi.mock("@/components/celebration-burst", () => ({ CelebrationBurst: ({ active }: { active: boolean }) => (active ? React.createElement("View", { testID: "burst" }) : null) }));
vi.mock("@/components/brushling-avatar", () => ({ BrushlingAvatar: () => null }));
vi.mock("@/components/reference-artwork", () => ({ ReferenceArtwork: () => null }));
vi.mock("@/components/numbered-steps", () => ({ NumberedSteps: () => null }));
vi.mock("@/components/design-text", async () => ({ DesignText: (await import("react-native")).Text }));
vi.mock("@/components/app-text-input", async () => ({ TextInput: (await import("react-native")).View }));
vi.mock("@/components/village-ui", async () => {
  const { Pressable, Text, View } = await import("react-native");
  return {
    ChoiceChips: ({ testIDPrefix, value, onChange, options }: { testIDPrefix: string; value: unknown; onChange: (value: unknown) => void; options: { value: unknown; label: string }[] }) => (
      <View testID={testIDPrefix} accessibilityValue={{ text: String(value) }}>{options.map((item) => <Pressable key={String(item.value)} testID={`${testIDPrefix}-${item.value}`} onPress={() => onChange(item.value)}><Text>{item.label}</Text></Pressable>)}</View>
    ),
    VillageButton: ({ label, ...props }: { label: string }) => <Pressable {...props}><Text>{label}</Text></Pressable>,
    VillageCard: ({ children }: { children: ReactNode }) => <View>{children}</View>,
    villageStyles: {},
  };
});
vi.mock("@/contexts/extras-context", async () => {
  const { useSyncExternalStore } = await import("react");
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => { listeners.add(listener); return () => void listeners.delete(listener); };
  const apply = async (change: (previous: unknown) => Record<string, unknown>) => { mocks.extras = change(mocks.extras); listeners.forEach((listener) => listener()); };
  const useExtras = () => ({ ready: true, extras: useSyncExternalStore(subscribe, () => mocks.extras), apply });
  return { useExtras, useOptionalExtras: useExtras, useOptionalCreatureName: () => undefined, useCreatureName: (_id: string, own: string) => own };
});
vi.mock("@/contexts/family-context", () => ({ useFamily: () => ({ active: mocks.profiles[0], profiles: mocks.profiles }) }));
vi.mock("@/contexts/family-context-value", () => ({ useOptionalFamily: () => ({ active: mocks.profiles[0], profiles: mocks.profiles }) }));
vi.mock("@/contexts/brush-context", () => ({ useBrush: () => ({ isActive: false, demoMode: false, historyReady: true, realHistory: mocks.history, history: mocks.history }) }));
vi.mock("@/contexts/brushling-context", async () => {
  const { BRUSHLINGS } = await import("@/lib/brushlings");
  return { useBrushling: () => ({ selectedId: "bloopi", selected: BRUSHLINGS[0], stats: { completedSessions: 10, level: 1, unlockedIds: ["bloopi", "spriggo"] } }) };
});
vi.mock("@/contexts/parent-gate-context", () => ({ useParentGate: () => ({ requireParent: mocks.gate }) }));
vi.mock("expo-speech", () => ({}));
vi.mock("@/lib/speech", async (original) => ({ ...(await original<typeof import("@/lib/speech")>()), speak: mocks.speak, speakLines: mocks.speakLines, stopSpeaking: () => undefined }));
vi.mock("@/lib/dialogs", () => ({ showMessage: vi.fn(), confirmDestructive: mocks.confirm }));
vi.mock("@/lib/print", () => {
  const keep = async (html: string) => void mocks.html.push(html);
  return { canSharePdf: true, printHtml: keep, sharePdf: keep, printSheet: keep, shareSheet: keep };
});

import { ComicStudio } from "@/components/comic-studio";
import { MoonTracker } from "@/components/moon-tracker";
import { MoonTrip } from "@/components/moon-trip";
import { BrushingOpened, HomeSurprises } from "@/components/waiting-surprises";
import { DEFAULT_EXTRAS, normalizeExtras, type Extras } from "@/lib/extras";
import { boardTrip, moonCode, moonTripRecord, NO_MOON_TRIPS, withFamilySeconds, type MoonTrips } from "@/lib/moon-trip";

type Node = { props: Record<string, unknown>; children: (Node | string)[] };
let root: Root;
const all = (node: Node | string): Node[] => (typeof node === "string" ? [] : [node, ...node.children.flatMap(all)]);
const words = (node: Node | string): string => (typeof node === "string" ? node : node.children.map(words).join(" "));
const nodes = (testID: string) => all(root.container as unknown as Node).filter((node) => node.props.testID === testID);
const find = (testID: string) => nodes(testID)[0] as Node | undefined;
const read = (testID: string) => words(find(testID)!);
const page = () => words(root.container as unknown as Node);
const settle = (ms = 5) => act(async () => { await new Promise((done) => setTimeout(done, ms)); });
const press = async (testID: string) => {
  await act(async () => { (find(testID)!.props.onPress as () => void)(); });
  await settle();
};
const type = async (testID: string, text: string) => {
  await act(async () => { (find(testID)!.props.onChangeText as (text: string) => void)(text); });
};
const leave = async (testID: string) => {
  await act(async () => { (find(testID)!.props.onBlur as () => void)(); });
  await settle();
};
const render = async (screen: ReactNode, locale: "it" | "es" = "it") => {
  await act(async () => { root.render(<TestLocaleProvider locale={locale}>{screen}</TestLocaleProvider>); });
  await settle();
};
const DAY = "2026-12-28";
const extras = () => mocks.extras as unknown as Extras;
const brushed = (day: string, time: string) => ({ id: `${day}${time}`, startedAt: new Date(`${day}T${time}`).getTime(), durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual" });
const link = (testID: string, _icon: string, text: string, route: unknown) => React.createElement("View", { testID, route }, React.createElement("Text", null, text));
const bari = (seconds: number): MoonTrips => withFamilySeconds(boardTrip(NO_MOON_TRIPS, { name: "Gli zii di Bari", creature: "spriggo", stage: 0 }, { goal: 120, id: "trip-b" }, "bari", DAY), "trip-b", seconds, DAY);
const message = (data: MoonTrips) => `Ciao!\n${moonCode(data.trip!)}`;

beforeEach(async () => {
  vi.clearAllMocks();
  mocks.share.mockResolvedValue({});
  mocks.extras = normalizeExtras({ ...DEFAULT_EXTRAS }) as unknown as Record<string, unknown>;
  mocks.store.clear();
  mocks.sessions = {};
  mocks.history = [];
  mocks.restoring = false;
  mocks.html.length = 0;
  mocks.now = new Date(`${DAY}T21:00:00`).getTime();
  root = createRoot();
});

describe("Fino alla Luna insieme", () => {
  const Everything = () => <><MoonTracker /><MoonTrip /><HomeSurprises link={link as never} /></>;

  it("si parte con un nome, e le spazzolate di tutti i bambini di casa spingono il razzo", async () => {
    mocks.history = [brushed(DAY, "20:30")];
    mocks.sessions = { primary: [brushed("2026-12-27", "20:30"), brushed(DAY, "07:30")], leo: [brushed(DAY, "20:15")] };
    await render(<Everything />);
    expect(find("home-moon")).toBeUndefined();
    expect(find("moon-start")!.props.disabled).toBe(true);
    await type("moon-name", "I cugini di Roma");
    expect(read("moon-days")).toContain("circa 20 giorni; con 20, circa 3 giorni");
    await press("moon-goal-120");
    expect(read("moon-days")).toContain("circa 10 giorni");
    await press("moon-start");
    await settle();
    // The one still on its way to the archive counts too, once.
    const { trip } = await moonTripRecord.load();
    expect(trip!.crews[0]).toMatchObject({ name: "I cugini di Roma", seconds: 360 });
    expect(read("moon-km")).toBe("19.220 km su 384.400");
    expect(read("home-moon")).toBe("Fino alla Luna · 19.220 km");
    expect(find("moon-stop-station")).toBeDefined();
    expect(find("moon-stop-navigation")).toBeUndefined();
    // Without cousins or friends the rocket flies all the same.
    expect(read("moon-alone")).toContain("il razzo vola lo stesso");
    await press("moon-listen");
    expect(mocks.speak.mock.calls[0][0]).toContain("La stazione spaziale");
    await press("moon-send");
    const sent = mocks.share.mock.calls[0][0].message as string;
    expect(sent).toContain("I cugini di Roma: il nostro razzo è a 19.220 km");
    expect(sent).toContain("SBL1-");
    expect(sent).not.toMatch(/Emma|Leo/);
  });

  it("durante un ripristino non si conta niente", async () => {
    mocks.restoring = true;
    mocks.sessions = { primary: [brushed(DAY, "07:30")] };
    await render(<Everything />);
    await type("moon-name", "Noi");
    await press("moon-start");
    await settle();
    expect((await moonTripRecord.load()).trip!.crews[0].seconds).toBe(0);
    expect(find("moon-next")).toBeDefined();
    expect(page()).toContain("parte con la prossima spazzolata");
  });

  it("si sale sul razzo di un messaggio, si carica quello dopo e si atterra insieme", async () => {
    await render(<Everything />);
    await type("moon-input", "ciao");
    expect(read("moon-problem")).toContain("manca il codice");
    await type("moon-input", message(bari(600)));
    expect(read("moon-invite")).toContain("Gli zii di Bari");
    expect(find("moon-unnamed")).toBeDefined();
    expect(find("moon-board")!.props.disabled).toBe(true);
    await type("moon-name", "Noi");
    await press("moon-board");
    expect(nodes("moon-crew").map(words)).toEqual([expect.stringContaining("Siete voi"), expect.stringContaining("Ultime notizie: 28 dicembre")]);
    await type("moon-input", message(bari(600)));
    expect(read("moon-problem")).toContain("Niente di nuovo");
    await type("moon-input", message(bari(7200)));
    expect(find("burst")).toBeUndefined();
    await type("moon-input", message(bari(7080)));
    expect(read("moon-news")).toMatch(/^Il razzo sale di 34\d\.\d{3} km\.$/);
    await press("moon-load");
    expect(read("moon-thanks")).toContain("Fatto!");
    expect(find("moon-input")!.props.value).toBe("");
    mocks.history = [brushed(DAY, "20:45")];
    await render(<><Everything /><BrushingOpened ink="#000" panel="#fff" /></>);
    await settle();
    expect(find("burst")).toBeDefined();
    expect(read("moon-km")).toBe("🌕 Siamo sulla Luna!");
    expect(read("brushing-opened")).toContain("🌕 Siamo sulla Luna!");
    expect(read("home-moon")).toBe("Fino alla Luna · Siamo sulla Luna!");
    expect(read("moon-stone")).toContain("Noi, Gli zii di Bari");
    expect(find("moon-leave")).toBeUndefined();
    await press("moon-again");
    expect(find("moon-start")).toBeDefined();
    expect(find("moon-stone")).toBeDefined();
  });

  it("cambiare razzo e scendere chiedono conferma", async () => {
    await render(<Everything />);
    await type("moon-name", "Noi");
    await press("moon-start");
    await type("moon-input", message(bari(600)));
    await press("moon-board");
    expect(mocks.confirm).toHaveBeenCalledOnce();
    expect((await moonTripRecord.load()).trip!.id).not.toBe("trip-b");
    await act(async () => { mocks.confirm.mock.calls[0][0].onConfirm(); });
    await settle();
    expect((await moonTripRecord.load()).trip).toMatchObject({ id: "trip-b", crews: [{ name: "Noi" }, { name: "Gli zii di Bari" }] });
    await press("moon-rename");
    await type("moon-rename-input", "I pirati");
    await leave("moon-rename-input");
    expect(nodes("moon-crew").map(words)[0]).toContain("I pirati");
    await press("moon-leave");
    await act(async () => { mocks.confirm.mock.calls[1][0].onConfirm(); });
    await settle();
    expect(await moonTripRecord.load()).toMatchObject({ trip: null, left: { id: "trip-b" } });
  });

  it("senza finestra di condivisione il messaggio si può copiare", async () => {
    mocks.share.mockRejectedValue(new Error("no share"));
    await render(<Everything />);
    await type("moon-name", "Noi");
    await press("moon-start");
    await press("moon-send");
    expect(read("moon-message")).toContain("SBL1-");
  });
});

describe("Il fumetto della creatura", () => {
  it("parte da una storiella, cambia faccia, posto e parole, e si riapre com'era", async () => {
    await render(<ComicStudio />);
    await press("comic-idea-hiccup");
    expect(extras().comics).toHaveLength(1);
    expect(find("comic-panel-1")!.props.accessibilityLabel).toBe("Vignetta 1. Parco. Il mostro della placca: Si stupisce. Hic! Aiuto! Hic! Non riesco a smettere!");
    await press("comic-tool-right");
    await press("comic-right-face-laugh");
    await press("comic-tool-left");
    await press("comic-left-spriggo");
    await press("comic-tool-where");
    await press("comic-place-space");
    await press("comic-tool-prop");
    await press("comic-prop-🚀");
    await press("comic-tool-words");
    expect(words(find("comic-speaker")!)).toContain("Spriggo");
    await press("comic-speaker-left");
    await type("comic-line", "Ciao mostro!");
    await leave("comic-line");
    expect(extras().comics[0].panels[0]).toEqual({
      place: "space", left: { who: "spriggo", stage: 0, face: "happy" }, right: { who: "monster", stage: 0, face: "laugh" }, prop: "🚀", speaker: "left", words: { text: "Ciao mostro!" },
    });
    // A ready line takes the place of the words in the box.
    await press("comic-number-3");
    await press("comic-ready-king");
    expect(find("comic-line")!.props.value).toBe("Allora, maestà, adesso serve lo spazzolino reale.");
    await press("comic-tool-name");
    await type("comic-title", "Hic nello spazio");
    await press("comic-close");
    expect(read("comic-open")).toBe("Hic nello spazio · 28 dicembre");
  });

  it("si ascolta con le voci dei personaggi, si stampa e si manda; cancellare chiede conferma", async () => {
    await render(<ComicStudio />);
    await press("comic-idea-hiccup");
    await press("comic-mode-read");
    expect(read("comic-strip")).toContain("di Emma");
    await press("comic-listen");
    const said = mocks.speakLines.mock.calls[0][0] as { text: string; voice: { pitch: number } }[];
    expect(said).toHaveLength(4);
    expect(said[0].voice.pitch).toBeLessThan(said[2].voice.pitch);
    await press("comic-print");
    await press("comic-pdf");
    expect(mocks.html).toHaveLength(2);
    expect(mocks.html[0]).toContain("Il singhiozzo");
    await press("comic-share");
    expect(mocks.sharePicture).toHaveBeenCalledOnce();
    // The picture and the file leave the phone, with the child's name: a parent is asked.
    expect(mocks.gate).toHaveBeenCalledTimes(2);
    await press("comic-remove");
    expect(extras().comics).toHaveLength(1);
    await act(async () => { mocks.confirm.mock.calls[0][0].onConfirm(); });
    expect(extras().comics).toHaveLength(0);
    expect(find("comic-empty")).toBeDefined();
  });

  it("in spagnolo il dentino lo porta via il topolino; il mostro disegnato entra nel fumetto", async () => {
    mocks.extras = normalizeExtras({ ...DEFAULT_EXTRAS, monster: { image: "/9j/AAAA", name: "Brutus", day: DAY } }) as unknown as Record<string, unknown>;
    await render(<ComicStudio />, "es");
    await press("comic-idea-hiccup");
    expect(extras().comics[0].panels[2].left!.who).toBe("mouse");
    expect(find("comic-drawn-monster")).toBeDefined();
    await press("comic-tool-right");
    expect(words(find("comic-right")!)).toContain("Brutus");
    // A drawing keeps its own face.
    expect(find("comic-right-face")).toBeUndefined();
  });

  it("arrivati al massimo si dice di cancellarne uno", async () => {
    await render(<ComicStudio />);
    for (let count = 0; count < 12; count += 1) {
      await press("comic-empty");
      await press("comic-close");
    }
    expect(find("comic-full")).toBeDefined();
    expect(find("comic-empty")).toBeUndefined();
    expect(nodes("comic-open")).toHaveLength(12);
    expect(words(nodes("comic-open")[0])).toContain("Senza titolo");
  });
});
