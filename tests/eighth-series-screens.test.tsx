import React, { act, useEffect, type ReactNode } from "react";
import { createRoot, type Root } from "test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mocks = vi.hoisted(() => ({
  now: 0, brush: { isActive: false, activeElapsed: 0, activeTarget: 120, demoMode: false }, playBand: vi.fn(), bandPlaying: false, lostTeeth: [] as unknown[], voices: ["it-IT", "da-DK"],
  extras: {} as Record<string, unknown>,
  history: [] as unknown[],
  profile: { id: "primary", name: "Emma" },
  push: vi.fn(), speak: vi.fn(), confirm: vi.fn(), gate: vi.fn((action: () => void) => action()),
  html: [] as string[], sharePicture: vi.fn(async () => undefined),
}));
vi.mock("react-native", async () => {
  const ReactModule = await import("react");
  const host = (type: string) => ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) => ReactModule.createElement(type, props, children);
  return {
    AppState: { addEventListener: () => ({ remove: () => undefined }) }, Platform: { OS: "ios" }, Pressable: host("Pressable"), Text: host("Text"), View: host("View"),
    Image: host("Image"), Switch: host("Switch"),
    StyleSheet: { create: (styles: unknown) => styles },
  };
});
vi.mock("expo-router", () => ({ useRouter: () => ({ push: mocks.push }), useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) }));
vi.mock("@/hooks/use-colors", () => ({ useColors: () => ({}) }));
vi.mock("@/hooks/use-async-action", () => ({ useAsyncAction: () => (work: Promise<unknown>) => void work.catch(() => undefined) }));
vi.mock("@/hooks/use-minute-clock", () => ({ useMinuteClock: () => mocks.now }));
vi.mock("@/hooks/use-family-histories", () => ({ useFamilyHistories: () => [{ profileId: "primary", name: "Emma", history: mocks.history }] }));
vi.mock("@/contexts/grown-ups-context", () => ({ useGrownUps: () => ({ data: { people: [], sessions: [] } }) }));
vi.mock("@/contexts/village-context", () => ({ useVillage: () => ({ ready: true, state: { lostTeeth: mocks.lostTeeth, grownTeeth: [] } }) }));
vi.mock("@/contexts/audio-feedback-context", () => ({ useAudioFeedback: () => ({ playBand: mocks.playBand, bandPlaying: mocks.bandPlaying }) }));
vi.mock("@/lib/postcard-capture", () => ({ canSharePostcard: true, sharePostcard: mocks.sharePicture }));
vi.mock("@/hooks/use-current-day", () => ({ useCurrentDayTimestamp: () => mocks.now }));
vi.mock("@/components/app-icon", () => ({ default: () => null }));
vi.mock("@/components/celebration-burst", () => ({ CelebrationBurst: () => null }));
vi.mock("@/components/brushling-avatar", () => ({ BrushlingAvatar: () => null }));
vi.mock("@/components/design-text", async () => ({ DesignText: (await import("react-native")).Text }));
vi.mock("@/components/app-text-input", async () => ({ TextInput: (await import("react-native")).View }));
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
  return { useExtras, useOptionalExtras: useExtras, useOptionalCreatureName: () => undefined, useCreatureName: (id: string, own: string) => (mocks.extras.creatureNames as Record<string, string>)[id] ?? own };
});
vi.mock("@/contexts/family-context", () => ({ useFamily: () => ({ active: mocks.profile, profiles: [mocks.profile] }) }));
vi.mock("@/contexts/family-context-value", () => ({ useOptionalFamily: () => ({ active: mocks.profile, profiles: [mocks.profile] }) }));
vi.mock("@/contexts/brush-context", () => ({ useBrush: () => ({ ...mocks.brush, realHistory: mocks.history, history: mocks.history }) }));
vi.mock("@/contexts/brushling-context", async () => {
  const { BRUSHLINGS } = await import("@/lib/brushlings");
  return { useBrushling: () => ({ selectedId: "bloopi", selected: BRUSHLINGS[0], stats: { completedSessions: 10, level: 1 } }) };
});
vi.mock("@/contexts/parent-gate-context", () => ({ useParentGate: () => ({ requireParent: mocks.gate }) }));
vi.mock("expo-speech", () => ({}));
vi.mock("@/lib/speech", async (original) => ({ ...(await original<typeof import("@/lib/speech")>()), speak: mocks.speak, stopSpeaking: () => undefined, voiceLanguages: async () => mocks.voices }));
vi.mock("@/lib/dialogs", () => ({ showMessage: vi.fn(), confirmDestructive: mocks.confirm }));
vi.mock("@/lib/print", () => {
  const keep = async (html: string) => void mocks.html.push(html);
  return { canSharePdf: false, printHtml: keep, sharePdf: keep, printSheet: keep, shareSheet: keep };
});

import { BrushBandCard, SessionBand } from "@/components/brush-band";
import { SkipDiaryCard } from "@/components/skip-diary";
import { VillagePaper } from "@/components/village-paper";
import { BrushingOpened, HomeSurprises } from "@/components/waiting-surprises";
import { WorldTour } from "@/components/world-tour";
import { addDays } from "@/lib/day-progress";
import { DEFAULT_EXTRAS, normalizeExtras, type Extras } from "@/lib/extras";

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
const render = async (screen: ReactNode, locale: "it" | "ar" = "it") => {
  await act(async () => { root.render(<TestLocaleProvider locale={locale}>{screen}</TestLocaleProvider>); });
  await settle();
};
const extras = () => mocks.extras as unknown as Extras;
const setExtras = (change: Partial<Extras>) => { mocks.extras = { ...mocks.extras, ...change }; };
const brushed = (day: string, time: string) => ({ id: `${day}${time}`, startedAt: new Date(`${day}T${time}`).getTime(), durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual" });
const link = (testID: string, _icon: string, text: string, route: unknown) => React.createElement("View", { testID, route }, React.createElement("Text", null, text));

beforeEach(async () => {
  vi.clearAllMocks();
  mocks.extras = normalizeExtras({ ...DEFAULT_EXTRAS }) as unknown as Record<string, unknown>;
  mocks.history = [];
  mocks.lostTeeth = [];
  mocks.html.length = 0;
  mocks.bandPlaying = false;
  mocks.brush = { isActive: false, activeElapsed: 0, activeTarget: 120, demoMode: false };
  mocks.now = new Date("2026-12-28T10:00:00").getTime();
  root = createRoot();
});

describe("«Stasera no»", () => {
  it("finché non si accende non dice niente; poi chiede il perché e alla fine propone una cosa", async () => {
    await render(<><SkipDiaryCard /><HomeSurprises link={link as never} /></>);
    expect(find("home-skip")).toBeUndefined();
    await press("skip-start");
    expect(extras().skipDiary).toEqual({ start: "2026-12-28", reasons: [] });
    expect(read("skip-progress")).toBe("Giorno 1 di 14");
    expect(find("skip-empty")).toBeDefined();
    // Three evenings later.
    mocks.now = new Date("2026-12-31T10:00:00").getTime();
    mocks.history = ["29", "30"].map((day) => brushed(`2026-12-${day}`, "07:30"));
    await render(<><SkipDiaryCard /><HomeSurprises link={link as never} /></>);
    expect(read("home-skip")).toBe("Stasera no · un perché da segnare");
    for (const day of ["28", "29", "30"]) await press(`skip-2026-12-${day}-evening-hurts`);
    expect(extras().skipDiary!.reasons).toHaveLength(3);
    expect(find("home-skip")).toBeUndefined();
    // No verdict before the two weeks are over.
    expect(find("skip-result")).toBeUndefined();
    mocks.now = new Date("2027-01-11T10:00:00").getTime();
    setExtras({ protectedDays: Array.from({ length: 11 }, (_, index) => ({ day: addDays("2026-12-31", index), reason: "holiday" as const })) });
    await render(<><SkipDiaryCard /><HomeSurprises link={link as never} /></>);
    expect(read("home-skip")).toBe("Stasera no · guardate che cosa si ripete");
    expect(read("skip-count-hurts")).toMatch(/Dava fastidio.*3/);
    expect(read("skip-remedy")).toContain("dentista");
    // Three weeks of nothing would be a long page: the latest ones first, the others on request.
    setExtras({ protectedDays: [] });
    await render(<SkipDiaryCard />);
    const listed = () => all(root.container as unknown as Node).filter((node) => String(node.props.testID).startsWith("skipped-")).length;
    expect(listed()).toBe(8);
    await press("skip-older");
    expect(listed()).toBeGreaterThan(20);
    expect(find("skip-older")).toBeUndefined();
    await press("skip-remedy-open");
    expect(mocks.push).toHaveBeenCalledWith("/(tabs)/dental-booklet");
    await press("skip-again");
    expect(extras().skipDiary).toEqual({ start: "2027-01-11", reasons: [] });
  });

  it("si elimina solo dopo una conferma", async () => {
    setExtras({ skipDiary: { start: "2026-12-20", reasons: [] } });
    await render(<SkipDiaryCard />);
    await press("skip-close");
    expect(extras().skipDiary).not.toBeNull();
    await act(async () => mocks.confirm.mock.calls[0][0].onConfirm());
    expect(extras().skipDiary).toBeNull();
  });
});

describe("il giro del mondo", () => {
  it("parte senza contare la spazzolata già fatta, e ogni tappa ha saluto, voce e usanza", async () => {
    mocks.history = [brushed("2026-12-28", "07:30")];
    await render(<WorldTour />);
    await press("tour-start");
    expect(extras().tour).toEqual({ round: 1, startedOn: "2026-12-28", before: ["2026-12-28 morning"], moments: [] });
    expect(read("tour-next")).toContain("parte con la prossima spazzolata");
    expect(find("tour-print")).toBeUndefined();
    setExtras({ tour: { ...extras().tour!, moments: ["2026-12-28 evening", "2026-12-29 morning", "2026-12-29 evening"] } });
    await render(<><WorldTour /><HomeSurprises link={link as never} /></>);
    expect(read("tour-progress")).toBe("Tappa 3 di 80");
    expect(read("tour-city")).toBe("Copenaghen");
    expect(read("tour-hello")).toContain("Hej");
    expect(read("tour-custom")).toContain("Tandfeen");
    expect(read("home-tour")).toBe("Giro del mondo · 🇩🇰 Copenaghen · 3/80");
    await press("tour-listen");
    expect(mocks.speak).toHaveBeenCalledWith("Hej", "da-DK");
    // Dublin: no Irish voice on this phone and no custom.
    await act(async () => { (nodes("tour-stamp")[0].props.onPress as () => void)(); });
    await settle();
    expect(read("tour-city")).toBe("Dublino");
    expect([find("tour-listen"), find("tour-custom")]).toEqual([undefined, undefined]);
    await press("tour-print");
    expect(mocks.html[0].match(/place stamp/g)).toHaveLength(3);
    expect(mocks.html[0]).toContain("Tappa 3 di 80");
  });

  it("alla fine si può ripartire, e fermarsi è cosa da grandi", async () => {
    const moments = Array.from({ length: 40 }, (_, index) => addDays("2026-11-01", index)).flatMap((day) => [`${day} evening`, `${day} morning`]).sort();
    setExtras({ tour: { round: 1, startedOn: "2026-11-01", before: [], moments } });
    await render(<><WorldTour /><HomeSurprises link={link as never} /></>);
    expect(read("tour-city")).toBe("Londra");
    expect([find("home-tour"), find("tour-stop")]).toEqual([undefined, undefined]);
    await press("tour-again");
    await act(async () => mocks.confirm.mock.calls[0][0].onConfirm());
    await settle();
    expect(extras().tour).toMatchObject({ round: 2, startedOn: "2026-12-28", moments: [] });
    await press("tour-stop");
    expect(mocks.gate).toHaveBeenCalledTimes(1);
    await act(async () => mocks.confirm.mock.calls[1][0].onConfirm());
    expect(extras().tour).toBeNull();
  });
});

describe("il giornale del villaggio", () => {
  it("il lunedì racconta la settimana finita, e si legge, si stampa e si sfoglia", async () => {
    mocks.history = ["22", "23"].map((day) => brushed(`2026-12-${day}`, "20:00"));
    mocks.lostTeeth = [{ id: "81", day: "2026-12-22" }];
    await render(<><VillagePaper /><HomeSurprises link={link as never} /></>);
    expect(read("home-paper")).toBe("È uscito il giornale del villaggio!");
    expect(read("paper-lost")).toMatch(/Caduto un dente!.*MARTEDÌ · Il topolino dei denti indaga/s);
    expect(read("paper-brushings")).toContain("2 spazzolate in una settimana");
    await press("paper-listen");
    expect(mocks.speak.mock.calls[0][0]).toContain("Caduto un dente!");
    // It may carry the child's name: a grown-up sends it.
    mocks.gate.mockImplementationOnce(() => undefined);
    await press("paper-share");
    expect(mocks.sharePicture).not.toHaveBeenCalled();
    await press("paper-share");
    expect(mocks.sharePicture).toHaveBeenCalledTimes(1);
    await press("paper-print");
    expect(mocks.html[0]).toContain("MARTEDÌ");
    // The week before nothing happened: the page comes out all the same.
    await press("paper-week-2026-12-14");
    expect(find("paper-lost")).toBeUndefined();
    expect(read("paper-quiet")).toContain("Settimana tranquilla");
  });

  it("in Oggi non c'è in mezzo alla settimana, senza notizie o con il villaggio nascosto", async () => {
    mocks.history = [brushed("2026-12-22", "20:00")];
    mocks.now = new Date("2026-12-30T10:00:00").getTime();
    await render(<HomeSurprises link={link as never} />);
    expect(find("home-paper")).toBeUndefined();
    mocks.now = new Date("2026-12-28T10:00:00").getTime();
    setExtras({ hiddenFeatures: ["village"] });
    await render(<HomeSurprises link={link as never} />);
    expect(find("home-paper")).toBeUndefined();
    setExtras({ hiddenFeatures: [] });
    mocks.history = [];
    await render(<HomeSurprises link={link as never} />);
    expect(find("home-paper")).toBeUndefined();
  });
});

describe("la banda dello spazzolino", () => {
  it("si accende, si sceglie chi suona e si ascolta", async () => {
    await render(<BrushBandCard />);
    expect(find("band-listen")).toBeUndefined();
    await act(async () => { (find("band-switch")!.props.onValueChange as (value: boolean) => void)(true); });
    await settle();
    expect(extras().band.since).toBeGreaterThan(0);
    expect(read("band-order")).toContain("🪥 → 🥁 → 🎸 → 🎹");
    expect(find("band-trumpet")!.props.disabled).toBe(true);
    expect(read("band-next")).toBe("Prossimo strumento: 🥥 noci di cocco. Mancano 3 spazzolate.");
    await press("band-toothbrush");
    expect(read("band-order")).toContain("🥁 → 🎸 → 🎹 → 🪥");
    await press("band-listen");
    expect(mocks.playBand).toHaveBeenLastCalledWith(["drum", "guitar", "piano", "toothbrush"]);
    setExtras({ calmMode: true });
    await render(<BrushBandCard />, "ar");
    expect(read("band-order")).toContain("🥁 ← 🎸");
    expect(find("band-calm")).toBeDefined();
  });

  it("durante la spazzolata si vede chi suona; in modalità tranquilla niente", async () => {
    setExtras({ band: { since: 1, players: [], plays: [] } });
    mocks.brush = { ...mocks.brush, isActive: true, activeElapsed: 31 };
    await render(<SessionBand ink="#000" />);
    expect([nodes("session-band-on").length, nodes("session-band-off").length]).toEqual([2, 2]);
    expect(find("session-band")!.props.accessibilityLabel).toBe("Nella banda suonano: spazzolino, tamburo");
    setExtras({ calmMode: true });
    await render(<SessionBand ink="#000" />);
    expect(find("session-band")).toBeUndefined();
  });
});

describe("dopo la spazzolata", () => {
  it("il premio dice la tappa nuova e lo strumento arrivato, solo se sono di adesso", async () => {
    const plays = ["2026-12-26 evening", "2026-12-27 evening", "2026-12-28 morning"];
    setExtras({ tour: { round: 1, startedOn: "2026-12-27", before: [], moments: ["2026-12-27 evening", "2026-12-28 morning"] }, band: { since: 1, players: [], plays } });
    await render(<BrushingOpened ink="#000" panel="#fff" />);
    expect(read("brushing-opened")).toMatch(/Nuova tappa: Reykjavík! «Halló».*Nuovo nella banda: noci di cocco!/s);
    mocks.now = new Date("2026-12-28T20:00:00").getTime();
    await render(<BrushingOpened ink="#000" panel="#fff" />);
    expect(find("brushing-opened")).toBeUndefined();
  });
});
