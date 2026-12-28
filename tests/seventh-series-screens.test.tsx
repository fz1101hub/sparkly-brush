import React, { act, useEffect, type ReactNode } from "react";
import { createRoot, type Root } from "test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TestLocaleProvider } from "@/tests/helpers/test-locale-provider";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mocks = vi.hoisted(() => ({
  extras: {} as Record<string, unknown>,
  history: [] as unknown[],
  profile: { id: "primary", name: "Emma" },
  push: vi.fn(), speak: vi.fn(), speakLines: vi.fn(), confirm: vi.fn(), gate: vi.fn((action: () => void) => action()),
  share: vi.fn(async (_content: { message: string }) => ({})), html: [] as string[],
}));
vi.mock("react-native", async () => {
  const ReactModule = await import("react");
  const host = (type: string) => ({ children, ...props }: Record<string, unknown> & { children?: ReactNode }) => ReactModule.createElement(type, props, children);
  return {
    AppState: { addEventListener: () => ({ remove: () => undefined }) }, Platform: { OS: "ios" }, Pressable: host("Pressable"), Text: host("Text"), View: host("View"),
    Image: host("Image"), Share: { share: mocks.share },
    StyleSheet: { create: (styles: unknown) => styles },
  };
});
vi.mock("expo-router", () => ({ useRouter: () => ({ push: mocks.push }), useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) }));
vi.mock("@/hooks/use-colors", () => ({ useColors: () => ({}) }));
vi.mock("@/hooks/use-async-action", () => ({ useAsyncAction: () => (work: Promise<unknown>) => void work.catch(() => undefined) }));
vi.mock("@/hooks/use-current-day", () => ({ useCurrentDayTimestamp: () => new Date("2026-12-28T10:00:00").getTime() }));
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
vi.mock("@/contexts/brush-context", () => ({ useBrush: () => ({ realHistory: mocks.history }) }));
vi.mock("@/contexts/brushling-context", async () => {
  const { BRUSHLINGS } = await import("@/lib/brushlings");
  return { useBrushling: () => ({ selectedId: "bloopi", selected: BRUSHLINGS[0], stats: { completedSessions: 10, level: 1 } }) };
});
// The village paper has tests of its own.
vi.mock("@/hooks/use-paper-facts", () => ({ usePaperFacts: () => ({ extras: mocks.extras, teeth: { lostTeeth: [], grownTeeth: [] }, moments: new Set(), bossDay: () => null }) }));
vi.mock("@/contexts/parent-gate-context", () => ({ useParentGate: () => ({ requireParent: mocks.gate }) }));
vi.mock("@/lib/speech", () => ({ speak: mocks.speak, speakLines: mocks.speakLines, stopSpeaking: () => undefined }));
vi.mock("@/lib/dialogs", () => ({ showMessage: vi.fn(), confirmDestructive: mocks.confirm }));
vi.mock("@/lib/print", () => {
  const keep = async (html: string) => void mocks.html.push(html);
  return { canSharePdf: false, printHtml: keep, sharePdf: keep, printSheet: keep, shareSheet: keep };
});

import { CreatureVisits } from "@/components/creature-visits";
import { DayRiddles } from "@/components/day-riddle";
import { PuppetTheatre } from "@/components/puppet-theatre";
import { TreasureHunt } from "@/components/treasure-hunt";
import { BrushingOpened, HomeSurprises } from "@/components/waiting-surprises";
import { visitCode, type SentVisit } from "@/lib/creature-visits";
import { DEFAULT_EXTRAS, normalizeExtras, type Extras } from "@/lib/extras";
import { RIDDLE_TEXTS, riddleOf } from "@/lib/riddles";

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
const show = async (element: ReactNode) => {
  await act(async () => root.render(<TestLocaleProvider locale="it">{element}</TestLocaleProvider>));
  await settle();
};
const saved = () => mocks.extras as unknown as Extras;
const session = (moment: string) => ({ id: moment, startedAt: new Date(moment).getTime(), durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual", timeConfidence: "exact" });
const link = (testID: string, _icon: string, text: string) => React.createElement("View", { key: testID, testID }, text);
let shown = 0;
/** Another brushing in the history: the screen is drawn again with it. */
const after = async (element: (key: number) => ReactNode, ...moments: string[]) => {
  mocks.history = moments.map(session);
  await show(element(++shown));
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.gate.mockImplementation((action) => action());
  mocks.share.mockResolvedValue({});
  mocks.extras = { ...DEFAULT_EXTRAS };
  mocks.history = [];
  mocks.html.length = 0;
  mocks.profile.name = "Emma";
  root = createRoot();
});

describe("la caccia al tesoro", () => {
  it("si prepara, si apre un indizio alla volta e finisce con il tesoro", async () => {
    await after((key) => <TreasureHunt key={key} />, "2026-12-28T07:30:00");
    await press("hunt-prepare");
    expect(mocks.gate).toHaveBeenCalledTimes(1);
    await press("hunt-steps-3");
    expect(nodes("hunt-stop-3")).toHaveLength(1);
    expect(nodes("hunt-stop-4")).toHaveLength(0);
    const first = read("hunt-stop-1");
    await press("hunt-another-1");
    expect(read("hunt-stop-1")).not.toBe(first);
    await press("hunt-write-3");
    expect(find("hunt-start")!.props.disabled).toBe(true);
    await type("hunt-text-3", " Dove dorme il gatto ");
    await press("hunt-start");
    expect(saved().hunt).toMatchObject({ startedOn: "2026-12-28", before: ["2026-12-28 morning"], opened: 0, foundOn: null });
    expect(saved().hunt!.clues[2]).toEqual({ text: "Dove dorme il gatto" });
    expect(normalizeExtras(saved()).hunt).toEqual(saved().hunt);
    expect(find("hunt-open")).toBeUndefined();
    expect(find("hunt-waiting")).toBeDefined();
    expect(page()).not.toContain("Dove dorme il gatto");

    await after((key) => <><TreasureHunt key={key} /><BrushingOpened key={`o${key}`} ink="#000" panel="#fff" /></>, "2026-12-28T07:30:00", "2026-12-28T20:00:00");
    expect(read("brushing-opened")).toContain("C’è un indizio da aprire!");
    await press("hunt-open");
    expect(nodes("hunt-clue-1")).toHaveLength(1);
    expect(find("hunt-open")).toBeUndefined();
    await after((key) => <TreasureHunt key={key} />, "2026-12-28T07:30:00", "2026-12-28T20:00:00", "2026-12-29T07:30:00", "2026-12-29T20:00:00");
    await press("hunt-open");
    await press("hunt-open");
    expect(read("hunt-clue-3")).toContain("Dove dorme il gatto");
    await press("hunt-treasure");
    expect(saved().hunt!.foundOn).toBe("2026-12-28");
    expect(find("hunt-found")).toBeDefined();
    expect(find("hunt-prepare")).toBeDefined();
  });

  it("i nascondigli e l'eliminazione sono dei grandi", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, hunt: { id: "h", startedOn: "2026-12-28", before: [], clues: [{ place: "pillow" }, { place: "sofa" }, { place: "coat" }], opened: 0, foundOn: null } };
    mocks.gate.mockImplementation(() => undefined);
    await show(<TreasureHunt />);
    await press("hunt-places");
    expect(nodes("hunt-place")).toHaveLength(0);
    mocks.gate.mockImplementation((action) => action());
    await press("hunt-places");
    expect(nodes("hunt-place")).toHaveLength(3);
    await press("hunt-remove");
    expect(saved().hunt).not.toBeNull();
    await act(async () => { (mocks.confirm.mock.calls[0][0] as { onConfirm: () => void }).onConfirm(); });
    expect(saved().hunt).toBeNull();
  });
});

describe("l'indovinello a due tempi", () => {
  const question = RIDDLE_TEXTS.it[riddleOf("2026-12-28")].question;
  const answer = RIDDLE_TEXTS.it[riddleOf("2026-12-28")].answer;

  it("la risposta non c'è finché non arriva la sera, poi si apre e si dice com'è andata", async () => {
    await show(<DayRiddles />);
    expect(read("riddle-today-question")).toBe(question);
    expect(page()).not.toContain(answer);
    expect(find("riddle-today-open")).toBeUndefined();
    await press("riddle-today-listen");
    expect(mocks.speak).toHaveBeenLastCalledWith(question, "it");
    await press("riddle-send");
    expect(mocks.gate).toHaveBeenCalledTimes(1);
    expect(mocks.share.mock.calls[0][0].message).toContain(question);
    expect(mocks.share.mock.calls[0][0].message).not.toContain(answer);
    await after((key) => <DayRiddles key={key} />, "2026-12-28T20:00:00");
    expect(find("riddle-send")).toBeUndefined();
    expect(page()).not.toContain(answer);
    await press("riddle-today-open");
    expect(read("riddle-today-answer")).toContain(answer);
    await press("riddle-today-win");
    expect(saved().riddleWins).toEqual(["2026-12-28"]);
    expect(read("riddle-wins")).toContain("1");
    expect(find("riddle-today-win")).toBeUndefined();
  });

  it("in Oggi c'è la domanda, poi che la risposta è pronta, e niente se il villaggio è nascosto", async () => {
    await show(<HomeSurprises link={link} />);
    expect(read("home-riddle")).toBe(question);
    await after((key) => <HomeSurprises key={key} link={link} />, "2026-12-28T20:00:00");
    expect(read("home-riddle")).toBe("La risposta dell’indovinello è pronta!");
    mocks.extras = { ...DEFAULT_EXTRAS, hiddenFeatures: ["village"] };
    await show(<><HomeSurprises key="hidden" link={link} /><BrushingOpened key="opened" ink="#000" panel="#fff" /></>);
    expect(find("home-riddle")).toBeUndefined();
    expect(find("brushing-opened")).toBeUndefined();
  });
});

describe("la creatura in visita", () => {
  const friend: SentVisit = { id: "friend", creature: "spriggo", stage: 0, name: "Fogliolina", gift: "shell", greeting: "story", sentOn: "2026-12-27" };

  it("parte con il regalo e il saluto scelti, senza il nome del bambino", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, creatureNames: { bloopi: "Emma" } };
    await show(<CreatureVisits />);
    await press("visit-gift-kite");
    await press("visit-say-brush");
    await press("visit-send");
    expect(mocks.gate).toHaveBeenCalledTimes(1);
    const { message } = mocks.share.mock.calls[0][0];
    expect(message).toContain("Bloopi viene a trovarti!");
    expect(message).toContain("Stasera ci laviamo i denti insieme?");
    expect(message).not.toContain("Emma");
    expect(saved().visitsSent).toHaveLength(1);
    await type("visit-input", message);
    expect(read("visit-problem")).toContain("partito da qui");
  });

  it("quella di un amico entra con un sì dei grandi, resta e lascia il regalo", async () => {
    await show(<CreatureVisits />);
    expect(find("visit-nobody")).toBeDefined();
    await type("visit-input", `Ciao!\n${visitCode(friend)}`);
    expect(read("visit-preview")).toContain("Fogliolina");
    mocks.gate.mockImplementation(() => undefined);
    await press("visit-welcome");
    expect(saved().visits).toEqual([]);
    mocks.gate.mockImplementation((action) => action());
    await press("visit-welcome");
    expect(saved().visits).toEqual([{ id: "friend", creature: "spriggo", stage: 0, name: "Fogliolina", gift: "shell", greeting: "story", arrivedOn: "2026-12-28" }]);
    expect(normalizeExtras(saved()).visits).toEqual(saved().visits);
    expect(read("visit-guest")).toContain("Mi racconti una storia?");
    expect(read("visit-guest")).toContain("mercoledì 30 dicembre");
    expect(read("visit-shelf")).toContain("una conchiglia");
    expect(find("visit-input")!.props.value).toBe("");
    await type("visit-input", visitCode(friend));
    expect(read("visit-problem")).toContain("già arrivata");
    await show(<HomeSurprises key="home" link={link} />);
    expect(read("home-visit")).toBe("Fogliolina è in visita da te!");
    await show(<CreatureVisits key="again" />);
    await press("visit-remove");
    await act(async () => { (mocks.confirm.mock.calls[0][0] as { onConfirm: () => void }).onConfirm(); });
    expect(saved().visits).toEqual([]);
  });

  it("senza finestra di condivisione il messaggio si vede, da copiare", async () => {
    mocks.share.mockRejectedValue(new Error("no share"));
    await show(<CreatureVisits />);
    await press("visit-send");
    expect(read("visit-message")).toContain("SBV1-");
  });
});

describe("il teatrino", () => {
  it("si stampano marionette e copione, e le battute si ascoltano con tre voci", async () => {
    mocks.extras = { ...DEFAULT_EXTRAS, creatureNames: { bloopi: "Pallina" }, monster: { image: "/9j/AAAA", name: "Sgranocchio", day: "2026-12-20" } };
    await show(<PuppetTheatre />);
    expect(find("theatre-drawn-monster")).toBeDefined();
    await press("theatre-print");
    expect(mocks.html[0]).toContain("Sgranocchio");
    expect(mocks.html[0]).toContain("data:image/jpeg;base64,/9j/AAAA");
    expect(mocks.html[0]).toContain("data:image/webp;base64,");
    await press("theatre-scene-party");
    await press("theatre-print-scene");
    expect(mocks.html[1]).toContain("La festa delle briciole");
    expect(mocks.html[1]).toContain("Pallina");
    await press("theatre-listen");
    const [lines, locale] = mocks.speakLines.mock.calls[0] as [{ text: string; voice: { pitch: number } }[], string];
    expect(locale).toBe("it");
    expect(lines).toHaveLength(8);
    expect(new Set(lines.map((line) => line.voice.pitch)).size).toBe(3);
  });
});
