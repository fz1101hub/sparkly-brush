import React, { act, useEffect, type ReactNode } from "react";
import { createRoot, type Root } from "test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mocks = vi.hoisted(() => ({
  extras: {} as Record<string, unknown>,
  profiles: [{ id: "primary", name: "Emma" }, { id: "child-b", name: "Leo" }, { id: "child-c", name: "Zoe" }],
  saved: {} as Record<string, unknown>,
  push: vi.fn(), switchProfile: vi.fn(async () => undefined), message: vi.fn(), speak: vi.fn(),
  openInCalendar: vi.fn(async () => true), shareText: vi.fn(async () => undefined),
  html: [] as string[],
  song: { uri: "file:///canzoni/a.mp3" as string | null, pick: vi.fn(), keep: vi.fn() },
  brushing: false,
}));
vi.mock("react-native", async () => {
  const ReactModule = await import("react");
  const host = (type: string) => ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) => ReactModule.createElement(type, props, children);
  return {
    AppState: { addEventListener: () => ({ remove: () => undefined }) }, Platform: { OS: "ios" }, Pressable: host("Pressable"), Text: host("Text"), View: host("View"),
    StyleSheet: { create: (styles: unknown) => styles },
  };
});
vi.mock("expo-router", () => ({ useRouter: () => ({ push: mocks.push }), useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) }));
vi.mock("@/hooks/use-colors", () => ({ useColors: () => ({}) }));
vi.mock("@/hooks/use-async-action", () => ({ useAsyncAction: () => (work: Promise<unknown>) => void work.catch(() => undefined) }));
vi.mock("@/hooks/use-current-day", () => ({ useCurrentDayTimestamp: () => new Date("2026-12-27T10:00:00").getTime() }));
vi.mock("@/components/app-icon", () => ({ default: () => null }));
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
  const { useReducer } = await import("react");
  return {
    useExtras: () => {
      const [, redraw] = useReducer((count: number) => count + 1, 0);
      return { ready: true, extras: mocks.extras, apply: async (change: (previous: unknown) => Record<string, unknown>) => { mocks.extras = change(mocks.extras); redraw(); } };
    },
  };
});
vi.mock("@/contexts/family-context", () => ({ useFamily: () => ({ profiles: mocks.profiles, active: mocks.profiles[0], busy: false, switchProfile: mocks.switchProfile }) }));
vi.mock("@/contexts/family-context-value", () => ({ useOptionalFamily: () => ({ active: mocks.profiles[0], profiles: mocks.profiles }) }));
vi.mock("@/contexts/brush-context", () => ({ useBrush: () => ({ isActive: mocks.brushing }) }));
vi.mock("@/contexts/brushling-context", () => ({ useBrushling: () => ({ selectedId: "bloopi", stats: { completedSessions: 10 } }) }));
vi.mock("@/contexts/village-context", () => ({ useVillage: () => ({ ready: true, state: { lostTeeth: [{ day: "2026-05-02" }], grownTeeth: [] } }) }));
vi.mock("@/lib/speech", () => ({ speak: mocks.speak, stopSpeaking: () => undefined }));
vi.mock("@/lib/voice-playback", () => ({ playVoiceFile: async () => undefined, stopVoiceMessage: () => undefined }));
vi.mock("@/lib/dialogs", () => ({ showMessage: mocks.message }));
vi.mock("@/lib/phone-calendar", () => ({ canOpenCalendar: true, openInCalendar: mocks.openInCalendar }));
vi.mock("@/lib/postcard-capture", () => ({ canSharePostcard: true, sharePostcard: async () => undefined }));
vi.mock("@/lib/print", () => {
  const keep = async (html: string) => void mocks.html.push(html);
  return { canSharePdf: true, printHtml: keep, sharePdf: keep, printSheet: keep, shareSheet: keep, shareTextFile: mocks.shareText };
});
vi.mock("@/lib/own-song-files", () => ({ ownSongAvailable: true, ownSongUri: (song: unknown) => (song ? mocks.song.uri : null), pickOwnSong: mocks.song.pick, keepOwnSong: mocks.song.keep }));
vi.mock("@/lib/brush-storage", () => ({
  getBrushStorage: (id: string) => ({ loadSessionsSince: async () => { if (mocks.saved[id] === "broken") throw new Error("disk"); return (mocks.saved[id] as { sessions: unknown[] }).sessions; } }),
}));
vi.mock("@/lib/extras", async (original) => ({
  ...(await original<typeof import("@/lib/extras")>()),
  getExtrasStorage: (id: string) => ({ load: async () => (mocks.saved[id] as { extras?: unknown }).extras }),
}));

import { BrushingGuide } from "@/components/brushing-guide";
import { CourageMedals } from "@/components/courage-medals";
import { FamilyOverview } from "@/components/family-overview";
import { OwnSongSettings } from "@/components/own-song-settings";
import { StoryBooklet } from "@/components/story-booklet";
import { Treatments } from "@/components/treatments";
import { VisitCalendar } from "@/components/visit-calendar";
import { YearRecap } from "@/components/year-recap";
import { DEFAULT_EXTRAS } from "@/lib/extras";
import { LocalizedError } from "@/lib/localized-error";

type Node = { props: Record<string, unknown>; children: (Node | string)[] };
let root: Root;
const all = (node: Node | string): Node[] => (typeof node === "string" ? [] : [node, ...node.children.flatMap(all)]);
const words = (node: Node | string): string => (typeof node === "string" ? node : node.children.map(words).join(" "));
const find = (testID: string) => all(root.container as unknown as Node).find((node) => node.props.testID === testID);
const read = (testID: string) => words(find(testID)!);
const page = () => words(root.container as unknown as Node);
const settle = () => act(async () => { await new Promise((done) => setTimeout(done, 5)); });
const press = async (testID: string) => {
  await act(async () => { (find(testID)!.props.onPress as () => void)(); });
  await settle();
};
const show = async (element: ReactNode) => {
  await act(async () => root.render(<TestLocaleProvider locale="it">{element}</TestLocaleProvider>));
  await settle();
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.extras = { ...DEFAULT_EXTRAS };
  mocks.html.length = 0;
  mocks.song.uri = "file:///canzoni/a.mp3";
  mocks.brushing = false;
  mocks.profiles[0].name = "Emma";
  root = createRoot();
});

describe("guida e cure", () => {
  it("si apre all'età del bambino e legge quello che si vede", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, ageGroup: "over6" };
    await show(<BrushingGuide />);
    expect(read("brush-guide-steps")).toContain("1350");
    await press("brush-guide-under3");
    expect(read("brush-guide-steps")).toContain("chicco di riso");
    await press("brush-guide-listen");
    expect(mocks.speak).toHaveBeenCalledWith(expect.stringContaining("chicco di riso"), "it-IT");
  });

  it("racconta ogni cura e solo per la radiografia parla di radiazioni", async () => {
    await show(<Treatments />);
    expect(find("treatment-xray-note")).toBeUndefined();
    await press("treatment-xray");
    expect(read("treatment-steps")).toContain("fotografia");
    expect(find("treatment-xray-note")).toBeDefined();
    await press("treatment-filling");
    expect(read("treatment-steps")).toContain("pizzico");
  });
});

describe("medaglie del coraggio", () => {
  it("si festeggia una volta, senza mostrare le note dei genitori", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, dentalRecords: [{ id: "a", kind: "visit", day: "2026-12-10", note: "ha pianto" }] };
    await show(<CourageMedals />);
    expect(read("courage-new")).toContain("Emma");
    expect(page()).not.toContain("ha pianto");
    await press("courage-thanks");
    expect(find("courage-new")).toBeUndefined();
    expect(mocks.extras.courageSeen).toEqual(["2026-12-10"]);
    expect(read("courage-count")).toBe("1 medaglia del coraggio");
    await press("courage-print");
    expect(mocks.html[0]).toContain("Emma");
    expect(mocks.html[0]).not.toContain("ha pianto");
  });

  it("prima della prima visita spiega come arriva, senza contare zero", async () => {
    await show(<CourageMedals />);
    expect(find("courage-count")).toBeUndefined();
    expect(find("courage-empty")).toBeDefined();
    expect(find("courage-print")).toBeUndefined();
  });

  it("non saluta un profilo senza nome", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, dentalRecords: [{ id: "a", kind: "visit", day: "2026-12-10", note: "" }] };
    // The second one was made with the app in English.
    for (const name of ["Il mio sorriso", "My smile"]) {
      mocks.profiles[0].name = name;
      await show(<CourageMedals key={name} />);
      expect(read("courage-new")).toContain("Medaglia del coraggio!");
      expect(page()).not.toContain(name);
    }
  });
});

describe("la visita nel calendario", () => {
  const visit = { dentistVisit: { day: "2027-01-15", noticeDays: 3, time: "16:30" }, clinic: { name: "Studio Sorriso", address: "", phone: "02 123" } };
  it("apre il calendario del telefono con nome, ora e studio", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, ...visit };
    await show(<VisitCalendar />);
    await press("visit-calendar-open");
    expect(mocks.openInCalendar).toHaveBeenCalledWith(expect.objectContaining({ title: "Dentista: Emma", start: new Date(2027, 0, 15, 16, 30), location: "Studio Sorriso", phone: "02 123" }));
    expect(mocks.shareText).not.toHaveBeenCalled();
    await press("visit-calendar-share");
    expect(mocks.shareText).toHaveBeenCalledWith(expect.stringContaining("SUMMARY:Dentista: Emma"), "visita-dentista-2027-01-15.ics", "text/calendar", expect.any(String), "com.apple.ical.ics");
  });

  it("se il calendario non si apre manda il file, e senza visita non c'è niente", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, ...visit };
    mocks.openInCalendar.mockResolvedValueOnce(false);
    await show(<VisitCalendar />);
    await press("visit-calendar-open");
    expect(mocks.shareText).toHaveBeenCalledTimes(1);
    mocks.extras = { ...DEFAULT_EXTRAS };
    await show(<VisitCalendar key="none" />);
    expect(find("visit-calendar-share")).toBeUndefined();
  });
});

describe("tutti i bambini in una pagina", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-23T21:00:00") });
    mocks.saved = {
      primary: { sessions: [{ id: "a", completed: true, startedAt: new Date("2026-12-23T07:30:00").getTime() }], extras: { ...DEFAULT_EXTRAS, dentistVisit: { day: "2026-12-30", noticeDays: 3, time: "16:30" }, headChangedOn: "2026-09-01" } },
      "child-b": { sessions: [], extras: DEFAULT_EXTRAS },
      "child-c": "broken",
    };
    return () => void vi.useRealTimers();
  });

  it("mostra ogni figlio con i suoi dati, e un disco che non risponde non ferma gli altri", async () => {
    await show(<FamilyOverview />);
    expect(read("overview-morning-primary")).toBe("Mattina: fatta");
    expect(read("overview-evening-primary")).toBe("Sera: non ancora");
    expect(read("overview-week-primary")).toContain("1 su 14");
    expect(read("overview-visit-primary")).toMatch(/30 dicembre · 16:30/);
    expect(read("overview-brush-primary")).toContain("adesso");
    expect(read("overview-morning-child-b")).toBe("Mattina: non ancora");
    expect(read("overview-visit-child-b")).toBe("Nessuna visita in programma");
    expect(find("overview-failed-child-c")).toBeDefined();
  });

  it("apre un altro bambino, ma non durante una spazzolata", async () => {
    await show(<FamilyOverview />);
    await press("overview-open-primary");
    expect(mocks.push).toHaveBeenCalledWith("/");
    await press("overview-open-child-b");
    expect(mocks.switchProfile).toHaveBeenCalledWith("child-b");
    mocks.brushing = true;
    await show(<FamilyOverview key="busy" />);
    expect(find("overview-open-child-b")!.props.disabled).toBe(true);
    expect(find("overview-open-primary")!.props.disabled).toBe(false);
  });
});

describe("il vostro anno di sorrisi", () => {
  const month = (key: string, days: number) => ({ month: key, days, sessions: days * 2, mornings: 0, evenings: 0, seconds: 0, perfectDays: 0 });
  it("racconta l'anno, e quello prima senza le figurine di oggi", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, monthStats: [month("2025-11", 9), month("2026-03", 20), month("2026-04", 12)] };
    await show(<YearRecap />);
    expect(read("year-headline")).toBe("2026: l’anno di sorrisi di Emma");
    expect(read("year-sessions")).toContain("64 spazzolate");
    expect(read("year-best")).toContain("marzo");
    expect(read("year-lost")).toContain("1 dentino caduto");
    expect(find("year-stickers")).toBeDefined();
    await press("year-2025");
    expect(read("year-headline")).toContain("2025");
    expect(find("year-stickers")).toBeUndefined();
    expect(find("year-lost")).toBeUndefined();
    await press("year-print");
    expect(mocks.html[0]).toContain("18 spazzolate");
  });
});

describe("il libretto", () => {
  it("mette in copertina il nome scritto, o quello del bambino", async () => {
    const story = { id: "a", title: "Il drago", hero: "bloopi" as const, locale: "it" as const, pages: ["C’era una volta"] };
    await show(<StoryBooklet story={story} />);
    await press("story-book-print");
    expect(mocks.html[0]).toContain("di Emma");
    await act(async () => { (find("story-book-author")!.props.onChangeText as (text: string) => void)(" Emma e <Leo> "); });
    await press("story-book-pdf");
    expect(mocks.html[1]).toContain("di Emma e &lt;Leo&gt;");
    await act(async () => { (find("story-book-author")!.props.onChangeText as (text: string) => void)(""); });
    await press("story-book-print");
    expect(mocks.html[2]).not.toMatch(/>di /);
  });
});

describe("la vostra canzone", () => {
  const song = { file: "primary--a.mp3", title: "Azzurro" };
  it("scegliere un brano accende la canzone e toglie l'audio di prima", async () => {
    mocks.song.pick.mockResolvedValueOnce(song);
    await show(<OwnSongSettings />);
    expect(find("own-song-remove")).toBeUndefined();
    await press("own-song-choose");
    expect(mocks.extras).toMatchObject({ ownSong: song, sessionSong: true });
    expect(mocks.song.keep).toHaveBeenCalledWith("primary", song);
    await press("own-song-remove");
    expect(mocks.extras).toMatchObject({ ownSong: null, sessionSong: true });
    expect(mocks.song.keep).toHaveBeenLastCalledWith("primary", null);
  });

  it("un file che non va lo dice, e la scelta di prima resta", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, ownSong: song };
    mocks.song.pick.mockRejectedValueOnce(new LocalizedError("ownSong.error.unreadable"));
    await show(<OwnSongSettings />);
    await press("own-song-choose");
    expect(mocks.message).toHaveBeenCalledWith("La vostra canzone", expect.stringContaining("MP3"));
    expect(mocks.extras.ownSong).toEqual(song);
    mocks.song.pick.mockResolvedValueOnce(null);
    await press("own-song-choose");
    expect(mocks.extras.ownSong).toEqual(song);
    expect(find("own-song-choose")!.props.disabled).toBe(false);
  });

  it("dice quando l'audio è rimasto sull'altro telefono", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, ownSong: song };
    mocks.song.uri = null;
    await show(<OwnSongSettings />);
    expect(read("own-song-title")).toContain("Azzurro");
    expect(find("own-song-missing")).toBeDefined();
    expect(find("own-song-listen")).toBeUndefined();
  });
});
