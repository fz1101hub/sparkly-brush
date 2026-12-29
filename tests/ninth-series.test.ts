import { describe, expect, it, vi } from "vitest";

vi.mock("expo-speech", () => ({}));

import { BRUSHLINGS } from "@/lib/brushlings";
import type { BrushSession } from "@/lib/brush-types";
import { creatureFaceSvg, placeSvg, roleSvg, signSvg, tailSvg } from "@/lib/comic-art";
import { BARE_FACES } from "@/lib/comic-faces";
import { comicSheetHtml } from "@/lib/comic-sheet";
import {
  COMIC_FACES, COMIC_IDEAS, COMIC_PLACES, COMIC_TEXTS, balloonOf, comicFromIdea, DRAWN_ROLES, emptyComic, MAX_COMIC_WORDS, normalizeComics, titleOf, voiceOf, wordsOf, type Comic, type ComicCast,
} from "@/lib/comics";
import { CELL_SIZE, creatureCell } from "@/lib/creature-cells";
import { DEFAULT_EXTRAS, normalizeExtras } from "@/lib/extras";
import { mergeExtras } from "@/lib/family-merge";
import { SUPPORTED_LOCALES } from "@/lib/locale-types";
import { moonSkySvg, rocketAt } from "@/lib/moon-art";
import {
  boardTrip, daysWith, familySeconds, fuelOf, joinMoonTrips, kmOf, leaveTrip, MAX_CREWS, MOON_KM, MOON_STOPS, MOON_TEXTS, moonCode, nextStop, NO_MOON_TRIPS, normalizeMoonTrips, readMoonMessage,
  stopsReached, withFamilySeconds, withMessage, withOwnCrew, type MoonTrips, type ReadMoon,
} from "@/lib/moon-trip";

const DAY = "2026-12-28";
const at = (day: string, time: string) => new Date(`${day}T${time}`).getTime();
const session = (day: string, time: string, extra: Partial<BrushSession> = {}): BrushSession =>
  ({ id: `${day}-${time}`, startedAt: at(day, time), durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual", ...extra });
const ROME = { name: "I cugini di Roma", creature: "bloopi", stage: 1 } as const;
const BARI = { name: "Gli zii, di Bari; e | noi", creature: "spriggo", stage: 0 } as const;
const start = (id = "trip-1") => boardTrip(NO_MOON_TRIPS, ROME, { goal: 120, id }, "rome", DAY);
const seconds = (data: MoonTrips, amount: number, day = DAY) => withFamilySeconds(data, data.trip!.id, amount, day);
const messageOf = (read: ReadMoon) => {
  if (!("message" in read)) throw new Error(read.problem);
  return read.message;
};
/** Bari reads Rome's message and gets on. */
const board = (rome: MoonTrips, data = NO_MOON_TRIPS, crew = "bari", day = DAY) => boardTrip(data, BARI, { invited: messageOf(readMoonMessage(moonCode(rome.trip!), data, day)) }, crew, day);
const receive = (data: MoonTrips, from: MoonTrips, day = DAY) => withMessage(data, messageOf(readMoonMessage(`Ciao!\n${moonCode(from.trip!)}\nA presto`, data, day)), day);

describe("Fino alla Luna insieme", () => {
  it("conta due minuti per bambino, mattina e sera, dal giorno in cui si sale", () => {
    const emma = [session("2026-12-27", "20:00"), session(DAY, "07:30"), session(DAY, "08:00", { durationSeconds: 60 }), session(DAY, "20:00", { durationSeconds: 300 })];
    const leo = [session(DAY, "07:30", { durationSeconds: 90 }), session(DAY, "20:00", { completed: false }), session("2026-12-29", "20:00", { source: "demo" })];
    expect(familySeconds([emma, leo], DAY)).toBe(120 + 120 + 90);
    expect(daysWith(240, 3)).toBe(20);
    expect(daysWith(1200, 20)).toBe(15);
  });

  it("le tappe si aprono con la prima spazzolata e l'ultima è la Luna", () => {
    const trip = start();
    expect(stopsReached(trip.trip!)).toEqual([]);
    expect(nextStop(trip.trip!)!.id).toBe("liftoff");
    const moved = seconds(trip, 120).trip!;
    expect(kmOf(moved)).toBe(6406);
    expect(stopsReached(moved).map((stop) => stop.id)).toEqual(["liftoff", "space", "station"]);
    expect(nextStop(moved)!.id).toBe("navigation");
    expect(MOON_STOPS.at(-1)!.km).toBe(MOON_KM);
    expect([...MOON_STOPS].sort((first, second) => first.km - second.km)).toEqual(MOON_STOPS);
  });

  it("il numero di una famiglia non scende mai e lo stesso messaggio non conta due volte", () => {
    let rome = seconds(start(), 600);
    expect(seconds(rome, 600)).toBe(rome);
    expect(seconds(rome, 480)).toBe(rome);
    let bari = seconds(board(rome), 240);
    expect(bari.trip!.crews.map((crew) => [crew.id, crew.seconds])).toEqual([["bari", 240], ["rome", 600]]);
    const old = bari;
    bari = seconds(bari, 480);
    rome = receive(rome, bari);
    expect(rome.trip!.crews[1].name).toBe("Gli zii, di Bari; e");
    expect(fuelOf(rome.trip!)).toBe(1080);
    // The same message again, or an older one that comes late.
    expect(readMoonMessage(moonCode(bari.trip!), rome, DAY)).toEqual({ problem: "same" });
    expect(readMoonMessage(moonCode(old.trip!), rome, DAY)).toEqual({ problem: "same" });
    // A third family hears of Rome from Bari alone.
    const turin = board(bari, NO_MOON_TRIPS, "turin");
    expect(fuelOf(turin.trip!)).toBe(1080);
    const news = readMoonMessage(moonCode(turin.trip!), rome, DAY);
    expect(news).toMatchObject({ kind: "fuel", km: 0, joined: [turin.trip!.crews[0].name] });
  });

  it("si atterra una volta sola, su tutti i telefoni, e resta una pietra", () => {
    let rome = seconds(start(), 6000);
    const bari = seconds(board(rome), 1200, "2026-12-30");
    expect(bari.trip!.landedOn).toBe("2026-12-30");
    expect(bari.landings).toHaveLength(1);
    expect(seconds(bari, 2400, "2026-12-31")).toBe(bari);
    rome = receive(rome, bari, "2026-12-31");
    expect(rome.trip!.landedOn).toBe("2026-12-31");
    expect(rome.landings[0].crews).toHaveLength(2);
    expect(kmOf(rome.trip!)).toBe(MOON_KM);
    expect(readMoonMessage(moonCode(bari.trip!), rome, "2026-12-31")).toEqual({ problem: "over" });
    // Nobody gets on a rocket that has arrived.
    expect(readMoonMessage(moonCode(bari.trip!), NO_MOON_TRIPS, "2026-12-31")).toEqual({ problem: "over" });
    expect(leaveTrip(rome)).toMatchObject({ trip: null, left: null, landings: [{ id: "trip-1" }] });
  });

  it("scendere e risalire non perde i minuti dati", () => {
    const rome = seconds(start(), 600);
    const bari = seconds(board(rome), 480);
    const down = leaveTrip(bari);
    const back = board(receive(rome, bari), down, "another", "2027-01-05");
    expect(back.trip).toMatchObject({ joinedOn: DAY });
    expect(back.trip!.crews[0]).toMatchObject({ id: "bari", seconds: 480 });
    expect(back.left).toBeNull();
  });

  it("riconosce i messaggi rovinati, quelli di un altro razzo e il razzo pieno", () => {
    const rome = start();
    const code = moonCode(rome.trip!);
    expect(readMoonMessage("ciao", rome, DAY)).toEqual({ problem: "missing" });
    expect(readMoonMessage(code.slice(0, -3), rome, DAY)).toEqual({ problem: "broken" });
    expect(readMoonMessage(moonCode(start("trip-2").trip!), rome, DAY)).toMatchObject({ kind: "invite" });
    // The date of a phone that is ahead of the others by more than a day.
    expect(readMoonMessage(moonCode(boardTrip(NO_MOON_TRIPS, ROME, { goal: 120, id: "x" }, "rome", "2027-01-15").trip!), NO_MOON_TRIPS, DAY)).toEqual({ problem: "broken" });
    let full = rome;
    for (let crew = 1; crew < MAX_CREWS; crew += 1) full = receive(full, board(full, NO_MOON_TRIPS, `crew-${crew}`));
    expect(full.trip!.crews).toHaveLength(MAX_CREWS);
    expect(readMoonMessage(moonCode(full.trip!), NO_MOON_TRIPS, DAY)).toEqual({ problem: "full" });
    expect(readMoonMessage(moonCode(board(rome, NO_MOON_TRIPS, "late").trip!), full, DAY)).toEqual({ problem: "full" });
  });

  it("ci sta una classe intera, e il messaggio passa ancora in una chat", () => {
    let school = start();
    for (let crew = 1; crew < MAX_CREWS; crew += 1) school = receive(school, seconds(boardTrip(NO_MOON_TRIPS, { ...ROME, name: "القراصنة المرحون جدًا" }, { invited: messageOf(readMoonMessage(moonCode(school.trip!), NO_MOON_TRIPS, DAY)) }, `mb0k2x9f-${crew}`, DAY), 60));
    expect(school.trip!.crews).toHaveLength(30);
    expect(fuelOf(school.trip!)).toBe(29 * 60);
    expect(moonCode(school.trip!).length).toBeLessThan(10_000);
  });

  it("il nome dell'equipaggio lo decide la famiglia, e un nome vuoto non lo cancella", () => {
    const rome = start();
    const bari = board(rome);
    const renamed = withOwnCrew(rome, { name: "  Pirati 🏴‍☠️  " });
    expect(renamed.trip!.crews[0].name).toBe("Pirati 🏴‍☠️");
    expect(withOwnCrew(rome, { name: "  " }).trip!.crews[0].name).toBe(ROME.name);
    expect(receive(renamed, seconds(bari, 120)).trip!.crews[0].name).toBe("Pirati 🏴‍☠️");
    // A name cut in the middle of an emoji still makes a readable message.
    const long = boardTrip(NO_MOON_TRIPS, { ...ROME, name: `${"a".repeat(19)}🚀` }, { goal: 120, id: "t" }, "c", DAY);
    expect(readMoonMessage(moonCode(long.trip!), NO_MOON_TRIPS, DAY)).toMatchObject({ kind: "invite" });
  });

  it("nel messaggio non c'è altro che equipaggi, creature, secondi e date", () => {
    const text = Buffer.from(moonCode(seconds(start(), 240).trip!).slice(5).replace(/-/g, "+").replace(/_/g, "/"), "base64").toString();
    expect(text).toContain(`trip-1|120|${DAY}|rome,I%20cugini%20di%20Roma,bloopi,1,240,${DAY}`);
  });

  it("il file di famiglia unisce lo stesso viaggio e non porta via quello in corso", () => {
    const rome = seconds(start(), 600);
    const tablet = seconds(boardTrip(NO_MOON_TRIPS, ROME, { goal: 240, id: "trip-9" }, "tablet", DAY), 120);
    expect(joinMoonTrips(NO_MOON_TRIPS, rome, DAY)).toEqual(rome);
    expect(joinMoonTrips(rome, tablet, DAY).trip!.id).toBe("trip-1");
    expect(joinMoonTrips(rome, seconds(rome, 900), DAY).trip!.crews[0].seconds).toBe(900);
    const over = seconds(rome, 7200);
    const joined = joinMoonTrips(over, tablet, DAY);
    expect(joined.trip!.id).toBe("trip-9");
    expect(joined.crewId).toBe("tablet");
    expect(joined.landings).toHaveLength(1);
    expect(joinMoonTrips(leaveTrip(over), NO_MOON_TRIPS, DAY).landings).toHaveLength(1);
  });

  it("un dato rovinato non blocca la pagina", () => {
    expect(normalizeMoonTrips("x")).toEqual(NO_MOON_TRIPS);
    const rome = seconds(start(), 600);
    expect(normalizeMoonTrips(JSON.parse(JSON.stringify(rome)))).toEqual(rome);
    expect(normalizeMoonTrips({ ...rome, crewId: "someone-else" }).trip).toBeNull();
    expect(normalizeMoonTrips({ ...rome, trip: { ...rome.trip, goal: 7 } }).trip).toBeNull();
    expect(normalizeMoonTrips({ ...rome, landings: [{ id: "a", day: "boh", crews: [] }, null] }).landings).toEqual([]);
  });

  it("il razzo parte dalla Terra e arriva sulla Luna", () => {
    expect(rocketAt(0).y).toBeGreaterThan(rocketAt(0.5).y);
    expect(rocketAt(2)).toEqual(rocketAt(1));
    expect(moonSkySvg(1, true)).not.toBe(moonSkySvg(1, false));
    for (const locale of SUPPORTED_LOCALES) for (const { id } of MOON_STOPS) expect(MOON_TEXTS[locale][id].text.length, `${locale} ${id}`).toBeGreaterThan(20);
  });
});

const CAST: ComicCast = { hero: { who: "bloopi", stage: 1 }, collector: "mouse" };
const comic = (idea: (typeof COMIC_IDEAS)[number] = "hiccup", id = "c1"): Comic => comicFromIdea(idea, CAST, id, DAY);

describe("Il fumetto della creatura", () => {
  it("ogni storiella pronta ha quattro vignette, e in ognuna parla chi c'è", () => {
    for (const idea of COMIC_IDEAS) {
      const { panels } = comic(idea);
      expect(panels).toHaveLength(4);
      for (const panel of panels) {
        expect(panel.left ?? panel.right, idea).not.toBeNull();
        if (panel.speaker !== "story") expect(panel[panel.speaker], idea).not.toBeNull();
      }
      for (const locale of SUPPORTED_LOCALES) {
        const lines = panels.map((panel, index) => wordsOf(panel, index, COMIC_TEXTS[locale]));
        expect(new Set(lines).size, `${locale} ${idea}`).toBe(4);
        for (const line of lines) expect(line.length, line).toBeLessThanOrEqual(MAX_COMIC_WORDS);
        expect(titleOf(comic(idea), COMIC_TEXTS[locale])).toBeTruthy();
      }
    }
    expect(comic("hiccup").panels.map(voiceOf)).toEqual(["monster", "creature", "collector", "monster"]);
    expect(voiceOf(comic("dancer").panels[1])).toBe("story");
  });

  it("chi non c'è non parla: la vignetta diventa un racconto senza punta", () => {
    const panel = { ...comic().panels[0], right: null };
    expect(voiceOf(panel)).toBe("story");
    expect(balloonOf(panel)).toBeNull();
    expect(balloonOf(comic().panels[0])).toBe("right");
  });

  it("tiene le parole del bambino e scarta quello che non sa leggere", () => {
    const own = emptyComic(CAST, "own", DAY);
    own.panels[0].words = { text: `  Ciao\n mostro! ${"a".repeat(100)}` };
    const [kept] = normalizeComics([own]);
    expect(kept.panels[0].words.text!.startsWith("Ciao mostro!")).toBe(true);
    expect(kept.panels[0].words.text!.length).toBeLessThanOrEqual(MAX_COMIC_WORDS);
    expect(normalizeComics([comic()])).toEqual([comic()]);
    expect(normalizeComics([{ ...comic(), panels: comic().panels.slice(1) }, null, 3, { ...comic(), madeOn: "ieri" }])).toEqual([]);
    const odd = { ...comic(), panels: comic().panels.map((panel) => ({ ...panel, left: { who: "drago", stage: 0, face: "happy" }, prop: "💣", speaker: "boh" })) };
    expect(normalizeComics([odd])[0]?.panels[0]).toMatchObject({ left: null, prop: null, speaker: "story" });
    expect(normalizeExtras({ ...DEFAULT_EXTRAS, comics: [comic()] }).comics).toHaveLength(1);
  });

  it("due telefoni uniti tengono i fumetti di tutti e due", () => {
    const mine = { ...DEFAULT_EXTRAS, comics: [comic("king", "a"), comic("hiccup", "b")] };
    const theirs = { ...DEFAULT_EXTRAS, comics: [comic("hiccup", "b"), comic("rocket", "c")] };
    expect(mergeExtras(mine, theirs).comics.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });

  it("ogni creatura ha tutte le facce, disegnate dentro il suo riquadro", () => {
    for (const brushling of BRUSHLINGS) for (const stage of [0, 1, 2]) {
      const cell = creatureCell(brushling.id, stage);
      const { rect: [x, y, width, height], image } = BARE_FACES[cell];
      expect(Math.max(x + width, y + height)).toBeLessThanOrEqual(CELL_SIZE);
      expect(image.startsWith("/9j/")).toBe(true);
      for (const face of COMIC_FACES) expect(Boolean(creatureFaceSvg(face, cell)), `${brushling.id} ${face}`).toBe(face !== "happy");
    }
    const art = [...COMIC_PLACES.map(placeSvg), ...DRAWN_ROLES.flatMap((role) => COMIC_FACES.map((face) => roleSvg(role, face))), ...COMIC_FACES.flatMap((face) => signSvg(face) ?? []), tailSvg("left"), tailSvg("right")];
    expect(new Set(art).size).toBe(art.length);
    for (const svg of art) expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[^"]+">.*<\/svg>$/);
  });

  it("la stampa mette quattro vignette in un foglio, in arabo da destra", () => {
    const { panels } = comic();
    const words = ["Uno <b>", "Due", "", "Quattro"];
    const page = { title: "Il singhiozzo", by: "di Emma", words, monster: null };
    const html = comicSheetHtml(panels, page, "ltr", "pt");
    expect(html.match(/data-panel=/g)).toHaveLength(4);
    expect(html).toContain("Uno &lt;b&gt;");
    expect(html).toContain("di Emma");
    const left = (text: string, panel: number) => Number(new RegExp(`data-panel="${panel}" style="left:calc\\(var\\(--u\\)\\*([\\d.]+)`).exec(text)![1]);
    expect(left(html, 1)).toBeLessThan(left(html, 2));
    const arabic = comicSheetHtml(panels, page, "rtl", "page");
    expect(left(arabic, 1)).toBeGreaterThan(left(arabic, 2));
    // The drawing made by the child takes the place of the monster, never turned over.
    const drawn = comicSheetHtml(panels, { ...page, monster: "data:image/png;base64,AAA" }, "ltr", "pt");
    expect(drawn).toContain('class="drawn"');
    expect(drawn.match(/art turned/g)).toBeNull();
  });
});
