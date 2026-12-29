import { describe, expect, it, vi } from "vitest";

vi.mock("expo-speech", () => ({}));

import { BAND_RATE, bandFinale, bandLoop, FINALE_SECONDS, finaleOf, LOOP_SAMPLES, mixOf, partOf, PARTS } from "@/lib/band-sound";
import { bandAfter, bandPlayers, DEFAULT_BAND, INSTRUMENTS, instrumentsOf, JOINS_AFTER, mergeBands, newInstrument, nextInstrument, normalizeBand, playingAt, withPlayer } from "@/lib/brush-band";
import type { BrushSession } from "@/lib/brush-types";
import { addDays, parseLocalDateKey } from "@/lib/day-progress";
import { DEFAULT_EXTRAS, normalizeExtras, type Extras } from "@/lib/extras";
import { contentText } from "@/lib/learning/content";
import { SUPPORTED_LOCALES } from "@/lib/locale-types";
import { motivationUpdates } from "@/lib/motivation";
import { mergeSkipDiaries, normalizeSkipDiary, reasonOf, SKIP_REASONS, skipJustOver, skipOver, skippedBrushings, skipSettled, skipSummary, withReason, type SkipDiary } from "@/lib/skip-diary";
import { findVoice } from "@/lib/speech";
import { passportHtml } from "@/lib/tour-passport";
import { MAX_STORIES, PAPER_ADS, PAPER_WEATHER, paperCorners, paperHtml, paperIsNew, paperStories, paperWeeks, printedStories, STORY_IDS, type PaperFacts, type PaperNames } from "@/lib/village-paper";
import { bossDefeatDay, familyBossWeeks, weekStart } from "@/lib/weekly";
import { customOf, flagOf, mergeTours, normalizeTour, stopsBetween, TOUR_CITIES, TOUR_CUSTOM_TEXTS, TOUR_CUSTOMS, TOUR_LENGTH, TOUR_STOPS, tourAfter, tourOver, type WorldTour } from "@/lib/world-tour";
import { TOUR_NAMES } from "@/lib/world-tour-names";

const at = (day: string, time: string) => new Date(`${day}T${time}`).getTime();
const session = (day: string, time: string, extra: Partial<BrushSession> = {}): BrushSession =>
  ({ id: `${day}-${time}`, startedAt: at(day, time), durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual", ...extra });
const NOTHING = { offlineToday: null, protectedDays: [] };

describe("«Stasera no»", () => {
  const START = "2026-12-01";
  const diary = (reasons: SkipDiary["reasons"] = []): SkipDiary => ({ start: START, reasons });

  it("cerca le spazzolate mancate dal primo giorno, senza quella mattina e senza stasera", () => {
    const skipped = skippedBrushings(diary(), new Set(["2026-12-01 evening", "2026-12-02 morning"]), [], "2026-12-03", 13);
    expect(skipped).toEqual([{ day: "2026-12-03", moment: "morning" }, { day: "2026-12-02", moment: "evening" }]);
    // Before noon this morning's may still come.
    expect(skippedBrushings(diary(), new Set(["2026-12-01 evening", "2026-12-02 morning"]), [], "2026-12-03", 11)).toHaveLength(1);
    expect(skippedBrushings(diary(), new Set(), [], START, 23)).toEqual([]);
  });

  it("lascia fuori malattia, vacanza e i giorni senza telefono; di pomeriggio vale per la mattina", () => {
    const protectedDays: Extras["protectedDays"] = [{ day: "2026-12-01", reason: "sick" }, { day: "2026-12-02", reason: "offline" }, { day: "2026-12-04", reason: "offline" }];
    const done = new Set(["2026-12-02 offline", "2026-12-03 none", "2026-12-04 morning"]);
    expect(skippedBrushings(diary(), done, protectedDays, "2026-12-04", 20)).toEqual([{ day: "2026-12-03", moment: "evening" }]);
  });

  it("si ferma dopo due settimane", () => {
    const skipped = skippedBrushings(diary(), new Set(), [], "2026-12-24", 9);
    expect(skipped).toHaveLength(14 + 13);
    expect(skipped[0]).toEqual({ day: "2026-12-14", moment: "evening" });
    expect([skipOver(diary(), "2026-12-14"), skipOver(diary(), "2026-12-15")]).toEqual([false, true]);
    expect([skipJustOver(diary(), "2026-12-14"), skipJustOver(diary(), "2026-12-17"), skipJustOver(diary(), "2026-12-18")]).toEqual([false, true, false]);
  });

  it("quando l'app non ricorda più quelle spazzolate, valgono solo i motivi scritti", () => {
    const written = diary([{ day: "2026-12-02", moment: "morning", reason: "rush" }, { day: "2026-12-05", moment: "evening", reason: "tired" }, { day: "2026-12-02", moment: "evening", reason: "rush" }]);
    // The brushings of two months ago are gone from the recent history: they must not look skipped.
    expect(skippedBrushings(written, new Set(), [], "2027-02-10", 9)).toEqual([{ day: "2026-12-05", moment: "evening" }, { day: "2026-12-02", moment: "evening" }, { day: "2026-12-02", moment: "morning" }]);
    expect([skipSettled(written, "2026-12-24"), skipSettled(written, "2026-12-25")]).toEqual([false, true]);
  });

  it("propone una cosa sola, e solo se un motivo torna almeno tre volte", () => {
    const evenings = ["02", "03", "05"].map((day) => ({ day: `2026-12-${day}`, moment: "evening" as const }));
    const skipped = [...evenings, { day: "2026-12-06", moment: "morning" as const }];
    let current = diary();
    for (const brushing of evenings) current = withReason(current, brushing, "tired");
    current = withReason(current, skipped[3], "rush");
    expect(skipSummary(current, skipped)).toEqual({ counts: [{ reason: "tired", count: 3 }, { reason: "rush", count: 1 }], main: "tired" });
    // One of the three arrived later from the toothbrush: it was not skipped.
    expect(skipSummary(current, skipped.slice(1)).main).toBeNull();
    // The same tap again takes the reason away.
    expect(reasonOf(withReason(current, evenings[0], "tired"), evenings[0])).toBeNull();
    expect(reasonOf(withReason(current, evenings[0], "play"), evenings[0])).toBe("play");
  });

  it("a parità vince il motivo più recente", () => {
    const list = ["02", "03", "04", "05", "06", "07"].map((day, index) => ({ day: `2026-12-${day}`, moment: "evening" as const, reason: index % 2 ? "rush" as const : "taste" as const }));
    expect(skipSummary(diary(list), list).main).toBe("rush");
  });

  it("due telefoni con lo stesso diario si uniscono, altrimenti resta il più nuovo", () => {
    const first = diary([{ day: "2026-12-02", moment: "evening", reason: "tired" }]);
    const second = diary([{ day: "2026-12-02", moment: "evening", reason: "rush" }, { day: "2026-12-03", moment: "morning", reason: "rush" }]);
    expect(mergeSkipDiaries(first, second)!.reasons.map((item) => item.reason)).toEqual(["tired", "rush"]);
    const later: SkipDiary = { start: "2026-12-20", reasons: [] };
    expect(mergeSkipDiaries(first, later)).toBe(later);
    expect(mergeSkipDiaries(null, first)).toBe(first);
  });

  it("scarta ciò che non è suo", () => {
    expect(normalizeSkipDiary({ start: "ieri" })).toBeNull();
    expect(normalizeSkipDiary({ start: START, reasons: [{ day: "2026-12-20", moment: "evening", reason: "tired" }, { day: "2026-12-02", moment: "noon", reason: "tired" }, { day: "2026-12-02", moment: "evening", reason: "boh" }, null, { day: "2026-12-02", moment: "evening", reason: "tired", note: "x" }] }))
      .toEqual({ start: START, reasons: [{ day: "2026-12-02", moment: "evening", reason: "tired" }] });
    expect(SKIP_REASONS).toHaveLength(6);
  });
});

describe("il giro del mondo", () => {
  const tour = (extra: Partial<WorldTour> = {}): WorldTour => ({ round: 1, startedOn: "2026-12-01", before: [], moments: [], ...extra });

  it("ha ottanta città diverse e finisce a Londra", () => {
    expect(TOUR_LENGTH).toBe(80);
    expect(new Set(TOUR_STOPS.map((stop) => stop.id)).size).toBe(80);
    expect(TOUR_STOPS[79].id).toBe("london");
    expect(flagOf("IT")).toBe("🇮🇹");
    // In the order of the journey, so that nobody waits too long for the next one.
    const places = TOUR_CUSTOMS.map((id) => TOUR_STOPS.findIndex((stop) => stop.id === id));
    expect(places).not.toContain(-1);
    expect(customOf("tokyo")).toBe("tokyo");
    expect(customOf("rome")).toBeNull();
  });

  it("ogni lingua ha nomi e usanze per tutte le tappe, senza doppioni", () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(new Set(Object.values(TOUR_CITIES[locale])).size, locale).toBe(80);
      expect(Object.keys(TOUR_CUSTOM_TEXTS[locale]).sort(), locale).toEqual([...TOUR_CUSTOMS].sort());
      expect(new Set(Object.values(TOUR_CUSTOM_TEXTS[locale])).size, locale).toBe(TOUR_CUSTOMS.length);
      for (const { country, language } of TOUR_STOPS) {
        expect(TOUR_NAMES[locale].countries[country]?.length, `${locale} ${country}`).toBeGreaterThan(2);
        expect(TOUR_NAMES[locale].languages[language]?.length, `${locale} ${language}`).toBeGreaterThan(1);
      }
    }
  });

  it("fuori dall'alfabeto latino c'è scritto come si legge", () => {
    for (const stop of TOUR_STOPS) expect("read" in stop, stop.id).toBe(/\p{L}/u.test(stop.hello) && !/\p{Script=Latin}/u.test(stop.hello));
  });

  it("avanza di una tappa per ogni momento della giornata, non per ogni spazzolata", () => {
    const history = [session("2026-12-01", "07:30"), session("2026-12-01", "20:00"), session("2026-12-01", "20:10"), session("2026-12-02", "20:00"), session("2026-12-02", "07:00", { completed: false }), session("2026-12-02", "07:10", { source: "demo" })];
    expect(tourAfter(tour(), history, NOTHING)!.moments).toEqual(["2026-12-01 evening", "2026-12-01 morning", "2026-12-02 evening"]);
    // Already done when it left.
    expect(tourAfter(tour({ before: ["2026-12-01 morning"] }), history, NOTHING)!.moments).toHaveLength(2);
    const now = tourAfter(tour(), history, NOTHING)!;
    expect(tourAfter(now, history, NOTHING)).toBeNull();
    expect(tourAfter(null, history, NOTHING)).toBeNull();
  });

  it("conserva le tappe quando la storia recente si accorcia, e un giorno senza telefono non conta due volte", () => {
    const now = tour({ moments: ["2026-12-01 evening", "2026-12-02 morning"] });
    expect(tourAfter(now, [session("2026-12-05", "20:00")], NOTHING)!.moments).toHaveLength(3);
    // Recorded today as morning, tomorrow the day is only «offline».
    expect(tourAfter(now, [], { offlineToday: null, protectedDays: [{ day: "2026-12-02", reason: "offline" }] })).toBeNull();
    expect(tourAfter(now, [], { offlineToday: null, protectedDays: [{ day: "2026-12-03", reason: "offline" }] })!.moments).toContain("2026-12-03 offline");
  });

  it("si ferma a ottanta", () => {
    const moments = Array.from({ length: 41 }, (_, index) => addDays("2026-10-01", index)).flatMap((day) => [`${day} morning`, `${day} evening`]);
    const full = normalizeTour(tour({ startedOn: "2026-10-01", moments }))!;
    expect(full.moments).toHaveLength(80);
    expect(tourOver(full)).toBe(true);
    expect(tourAfter(full, [session("2026-12-01", "20:00")], NOTHING)).toBeNull();
    expect(stopsBetween(full, "2026-11-09", "2026-11-15").map((stop) => stop.id)).toEqual(["nuuk", "london"]);
  });

  it("due telefoni: lo stesso viaggio si unisce, quello più avanti vince", () => {
    const mine = tour({ moments: ["2026-12-01 evening"], startedOn: "2026-12-01" });
    const theirs = tour({ moments: ["2026-12-02 morning", "2026-12-01 evening"], startedOn: "2026-12-02" });
    expect(mergeTours(mine, theirs)).toEqual(tour({ moments: ["2026-12-01 evening", "2026-12-02 morning"] }));
    const second = tour({ round: 2, startedOn: "2026-12-20" });
    expect(mergeTours(mine, second)).toBe(second);
    expect(mergeTours(null, mine)).toBe(mine);
  });

  it("scarta ciò che non è suo", () => {
    expect(normalizeTour({ startedOn: "boh" })).toBeNull();
    expect(normalizeTour({ startedOn: "2026-12-01", round: -3, moments: ["2026-12-01 night", 4, "2026-12-01 evening", "2026-12-01 evening"], before: "x" })).toEqual(tour({ moments: ["2026-12-01 evening"] }));
  });

  it("il passaporto ha un posto per ogni tappa e non lascia passare codice", () => {
    const html = passportHtml({ title: "Passaporto di <b>", by: "Emma", count: "Tappa 1 di 80" }, [{ country: "IE", city: "Dublino", day: "1/12/26" }], "data:x", "ltr", "page");
    expect(html.match(/class="place/g)).toHaveLength(80);
    expect(html.match(/class="place stamp"/g)).toHaveLength(1);
    expect(html).toContain("🇮🇪");
    expect(html).not.toContain("<b>,");
    expect(html).toContain("Passaporto di &lt;b&gt;");
  });
});

describe("la voce del telefono per un'altra lingua", () => {
  it("prende il paese giusto, poi la stessa lingua, altrimenti niente", () => {
    expect(findVoice(["it-IT", "pt-PT", "pt-BR"], "pt-BR")).toBe("pt-BR");
    expect(findVoice(["it_IT", "ar_001"], "ar-SA")).toBe("ar_001");
    expect(findVoice(["no-NO"], "nb-NO")).toBe("no-NO");
    expect(findVoice(["it-IT"], "is-IS")).toBeNull();
    expect(findVoice([], "it-IT")).toBeNull();
  });
});

describe("il giornale del villaggio", () => {
  // Monday 21 – Sunday 27 December 2026.
  const WEEK = "2026-12-21";
  const facts = (extras: Partial<Extras> = {}, moments: string[] = [], teeth: PaperFacts["teeth"] = { lostTeeth: [], grownTeeth: [] }): PaperFacts =>
    ({ extras: { ...DEFAULT_EXTRAS, ...extras }, teeth, moments: new Set(moments), bossDay: () => "2026-12-22" });
  const names: PaperNames = { child: "Emma", creature: "Bloopi", collector: "Il topolino", monster: "Il mostro", city: (id) => id, weekday: () => "martedì" };
  const ids = (list: PaperFacts) => paperStories(WEEK, list).map((story) => story.id);

  it("esce la domenica sera, e fino ad allora si legge quello di prima", () => {
    expect(paperWeeks(at("2026-12-27", "18:29"))).toEqual(["2026-12-14", "2026-12-07", "2026-11-30", "2026-11-23"]);
    expect(paperWeeks(at("2026-12-27", "18:30"))[0]).toBe(WEEK);
    expect(paperWeeks(at("2026-12-28", "08:00"))[0]).toBe(WEEK);
    expect([paperIsNew(at("2026-12-27", "10:00")), paperIsNew(at("2026-12-27", "19:00")), paperIsNew(at("2026-12-28", "10:00")), paperIsNew(at("2026-12-29", "10:00"))]).toEqual([false, true, true, false]);
  });

  it("racconta solo i fatti di quella settimana, i più importanti davanti", () => {
    const story = facts(
      { bossWins: [WEEK, "2026-12-14"], challengeWins: ["2026-12-14"], riddleWins: ["2026-12-20", "2026-12-22", "2026-12-23"], birthday: "12-24" },
      ["2026-12-20 evening", "2026-12-21 morning", "2026-12-21 evening"],
      { lostTeeth: [{ id: "a", day: "2026-12-22" }, { id: "b", day: "2026-12-28" }], grownTeeth: [{ id: "c", day: null }] },
    );
    expect(paperStories(WEEK, story)).toEqual([
      { id: "birthday", count: 1, day: "2026-12-24" }, { id: "lost", count: 1, day: "2026-12-22" }, { id: "boss", count: 1, day: "2026-12-22" }, { id: "riddles", count: 2 }, { id: "brushings", count: 2 },
    ]);
  });

  it("non dice mai che cosa è mancato: con poco parla di poco, con niente esce lo stesso", () => {
    expect(ids(facts({}, ["2026-12-21 morning"]))).toEqual(["brushings"]);
    expect(ids(facts())).toEqual([]);
    const quiet = printedStories([], names, (key) => key);
    expect(quiet.map((story) => story.id)).toEqual(["quiet"]);
  });

  it("sette sere valgono più dei giorni perfetti, e in prima pagina ci stanno cinque notizie", () => {
    const days = Array.from({ length: 7 }, (_, index) => addDays(WEEK, index));
    const all = days.flatMap((day) => [`${day} morning`, `${day} evening`]);
    expect(ids(facts({}, all))).toEqual(["evenings", "brushings"]);
    expect(ids(facts({}, all.slice(0, 6)))).toEqual(["perfect", "brushings"]);
    expect(ids(facts({}, all.slice(0, 4)))).toEqual(["brushings"]);
    const busy = facts({ birthday: "12-24", bossWins: [WEEK], challengeWins: [WEEK], riddleWins: [WEEK], dentalRecords: [{ id: "x", day: WEEK, kind: "visit" } as unknown as Extras["dentalRecords"][number]] }, all, { lostTeeth: [{ id: "a", day: WEEK }], grownTeeth: [{ id: "a", day: WEEK }] });
    expect(ids(busy)).toHaveLength(MAX_STORIES);
    expect(ids(busy)[0]).toBe("birthday");
  });

  it("segue il viaggio e annuncia l'arrivo", () => {
    const moments = Array.from({ length: 40 }, (_, index) => addDays("2026-11-12", index)).flatMap((day) => [`${day} evening`, `${day} morning`]).sort();
    const tour: WorldTour = { round: 1, startedOn: "2026-11-12", before: [], moments };
    expect(paperStories(WEEK, facts({ tour })).map((story) => story.id)).toEqual(["tourEnd"]);
    const half = paperStories(WEEK, facts({ tour: { ...tour, moments: ["2026-12-20 evening", "2026-12-21 morning", "2026-12-22 evening"] } }));
    expect(half).toEqual([{ id: "tour", count: 2, city: "copenhagen" }]);
  });

  it("il giorno in cui è caduto il mostro viene dalle spazzolate di tutti", () => {
    const start = weekStart(at("2026-12-23", "12:00"));
    const brush = (day: string, seconds: number) => session(day, "20:00", { durationSeconds: seconds });
    const one = [brush("2026-12-21", 900), brush("2026-12-24", 900)];
    const two = [brush("2026-12-22", 900), brush("2026-12-26", 60)];
    const hp = familyBossWeeks([one, two], at("2026-12-27", "20:00")).at(-1)!.hp;
    const reached = [["2026-12-21", 900], ["2026-12-22", 1800], ["2026-12-24", 2700], ["2026-12-26", 2760]].find(([, total]) => Number(total) >= hp)?.[0] ?? null;
    expect(bossDefeatDay([one, two], start)).toBe(reached);
    expect(bossDefeatDay([[brush("2026-12-21", 30)]], start)).toBeNull();
  });

  it("mette il giorno davanti alla notizia e cambia gli auguri se non sa il nome", () => {
    const t = (key: string, params?: Record<string, unknown>) => `${key} ${params?.child ?? ""}`;
    expect(printedStories([{ id: "lost", count: 1, day: WEEK }], names, t)[0].text).toMatch(/^MARTEDÌ · paper\.lost\.text/);
    expect(printedStories([{ id: "birthday", count: 1 }], names, t)[0].title).toBe("paper.birthday.title Emma");
    expect(printedStories([{ id: "birthday", count: 1 }], { ...names, child: "" }, t)[0].title).toBe("paper.birthdayAlone.title ");
  });

  it("il tempo e gli annunci cambiano ogni settimana e le coppie non tornano per mesi", () => {
    for (const locale of SUPPORTED_LOCALES) expect([PAPER_WEATHER[locale].length, PAPER_ADS[locale].length], locale).toEqual([6, 7]);
    let week = WEEK;
    const seen = new Set<string>();
    let before = paperCorners(addDays(week, -7), PAPER_WEATHER.it, PAPER_ADS.it);
    for (let index = 0; index < 26; index += 1) {
      const now = paperCorners(week, PAPER_WEATHER.it, PAPER_ADS.it);
      expect(now.weather).not.toBe(before.weather);
      expect(now.ad).not.toBe(before.ad);
      expect(now.ad).toBeTruthy();
      seen.add(`${now.weather} ${now.ad}`);
      before = now;
      week = addDays(week, 7);
    }
    expect(seen.size).toBe(26);
  });

  it("la pagina da stampare non lascia passare codice", () => {
    const story = { id: "lost" as const, emoji: "🦷", title: "<i>", text: "x" };
    const html = paperHtml({ name: "Giornale", week: "21–27", editor: "A cura di <b>", stories: [story, story, story, story], weatherTitle: "Tempo", weather: "Sole", adTitle: "Annunci", ad: "Calzino" }, "data:x", "rtl", "pt");
    expect(html).toContain('dir="rtl"');
    expect(html).not.toMatch(/<i>|di <b>/);
    expect(html.match(/class="story"/g)).toHaveLength(3);
  });

  it("ogni notizia ha il suo titolo", () => {
    expect(new Set(STORY_IDS).size).toBe(STORY_IDS.length);
  });
});

describe("la banda dello spazzolino", () => {
  it("quattro strumenti da subito, gli altri con le spazzolate", () => {
    expect(instrumentsOf(0)).toEqual(["toothbrush", "drum", "guitar", "piano"]);
    expect(instrumentsOf(3)).toContain("coconuts");
    expect(instrumentsOf(33)).toHaveLength(INSTRUMENTS.length);
    expect([nextInstrument(0), nextInstrument(3), nextInstrument(33)]).toEqual(["coconuts", "bass", null]);
    expect([newInstrument(0), newInstrument(2), newInstrument(3), newInstrument(4)]).toEqual([null, null, "coconuts", null]);
    expect(Object.values(JOINS_AFTER)).toEqual([...Object.values(JOINS_AFTER)].sort((first, second) => first - second));
  });

  it("entra uno strumento per zona", () => {
    expect([0, 29, 30, 60, 90, 119, 120, 200].map((elapsed) => playingAt(elapsed, 120))).toEqual([1, 1, 2, 3, 4, 4, 4, 4]);
    expect(playingAt(0, 0)).toBe(1);
  });

  it("si sceglie chi suona, sempre quattro", () => {
    const band = { ...DEFAULT_BAND, plays: ["2026-12-01 evening", "2026-12-02 evening", "2026-12-03 evening"] };
    const chosen = withPlayer(band, "coconuts");
    expect(bandPlayers(chosen)).toEqual(["drum", "guitar", "piano", "coconuts"]);
    expect(bandPlayers(withPlayer(chosen, "drum"))).toEqual(["guitar", "piano", "coconuts", "drum"]);
    // Not here yet.
    expect(withPlayer(band, "trumpet")).toBe(band);
    expect(bandPlayers({ ...band, players: ["trumpet", "piano"] })).toEqual(["piano", "toothbrush", "drum", "guitar"]);
  });

  it("conta le spazzolate da quando è accesa, una per momento", () => {
    const since = at("2026-12-02", "12:00");
    const history = [session("2026-12-02", "07:00"), session("2026-12-02", "20:00"), session("2026-12-02", "20:10"), session("2026-12-03", "07:00", { completed: false }), session("2026-12-03", "20:00", { source: "demo" }), session("2026-12-04", "20:00", { timeConfidence: "approximate" })];
    expect(bandAfter({ ...DEFAULT_BAND, since }, history)!.plays).toEqual(["2026-12-02 evening"]);
    expect(bandAfter(DEFAULT_BAND, history)).toBeNull();
    expect(bandAfter({ ...DEFAULT_BAND, since, plays: ["2026-12-02 evening"] }, history)).toBeNull();
  });

  it("si unisce senza perdere strumenti e scarta ciò che non è suo", () => {
    const mine = { since: 5, players: [], plays: ["2026-12-01 evening"] };
    const theirs = { since: null, players: ["drum" as const], plays: ["2026-12-02 evening"] };
    expect(mergeBands(mine, theirs)).toEqual({ since: 5, players: ["drum"], plays: ["2026-12-01 evening", "2026-12-02 evening"] });
    expect(normalizeBand({ since: "sì", players: ["drum", "drum", "arpa"], plays: ["mai", "2026-12-01 evening"] })).toEqual({ since: null, players: ["drum"], plays: ["2026-12-01 evening"] });
    expect(normalizeBand(undefined)).toEqual(DEFAULT_BAND);
  });

  it("tutte le parti usano le stesse note della stessa scala", () => {
    const C_MAJOR = new Set([0, 2, 4, 5, 7, 9, 11]);
    for (const [id, part] of Object.entries(PARTS)) {
      const notes = part();
      expect(notes.length, id).toBeGreaterThan(8);
      for (const { at: start, length, note } of notes) {
        expect(C_MAJOR.has(((note % 12) + 12) % 12), `${id} ${note}`).toBe(true);
        expect(start >= 0 && start < 64 && length > 0, `${id} ${start}`).toBe(true);
      }
    }
  });

  it("ogni strumento si sente, il giro si chiude senza scatti e nessuna combinazione va oltre il massimo", async () => {
    const parts = await Promise.all(INSTRUMENTS.map(partOf));
    parts.forEach((part, index) => {
      expect(part).toHaveLength(LOOP_SAMPLES);
      const power = Math.sqrt(part.reduce((sum, value) => sum + value ** 2, 0) / part.length);
      expect(power, INSTRUMENTS[index]).toBeGreaterThan(0.02);
      expect(power, INSTRUMENTS[index]).toBeLessThan(0.09);
      expect(Math.abs(part[0] - part[part.length - 1]), INSTRUMENTS[index]).toBeLessThan(0.08);
    });
    const loudest = (list: Int16Array) => list.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0);
    expect(loudest(await mixOf(INSTRUMENTS))).toBeLessThanOrEqual(31_000);
    // More instruments, more sound: one alone is never as loud as four.
    const [one, four] = [await mixOf(["toothbrush"]), await mixOf(["toothbrush", "drum", "guitar", "piano"])];
    expect(loudest(four)).toBeGreaterThan(loudest(one));
  });

  it("il giro dura una quindicina di secondi e il finale si spegne da solo", async () => {
    expect(LOOP_SAMPLES / BAND_RATE).toBeCloseTo(16.6, 0);
    const finale = await finaleOf(["drum", "piano"]);
    expect(finale.length / BAND_RATE).toBeCloseTo(FINALE_SECONDS, 3);
    expect(FINALE_SECONDS).toBeLessThan(10);
    expect(Math.abs(finale[finale.length - 1])).toBeLessThan(5);
    const uri = await bandLoop(["drum"]);
    expect(uri.startsWith("data:audio/wav;base64,UklGR")).toBe(true);
    expect(await bandLoop(["drum"])).toBe(uri);
    expect((await bandFinale(["drum"])).length).toBeLessThan(uri.length);
  });
});

describe("i dati nuovi nel profilo", () => {
  it("restano dopo un salvataggio e partono vuoti", () => {
    const full: Partial<Extras> = {
      skipDiary: { start: "2026-12-01", reasons: [{ day: "2026-12-02", moment: "evening", reason: "hurts" }] },
      tour: { round: 2, startedOn: "2026-12-01", before: ["2026-12-01 morning"], moments: ["2026-12-01 evening"] },
      band: { since: 1_700_000_000_000, players: ["piano", "drum"], plays: ["2026-12-01 evening"] },
    };
    expect(normalizeExtras(JSON.parse(JSON.stringify({ ...DEFAULT_EXTRAS, ...full })))).toMatchObject(full);
    expect(normalizeExtras({})).toMatchObject({ skipDiary: null, tour: null, band: DEFAULT_BAND });
  });

  it("le spazzolate fanno avanzare viaggio e banda insieme", () => {
    const now = at("2026-12-03", "21:00");
    const extras: Extras = { ...DEFAULT_EXTRAS, tour: { round: 1, startedOn: "2026-12-03", before: [], moments: [] }, band: { ...DEFAULT_BAND, since: parseLocalDateKey("2026-12-03").getTime() } };
    const updates = motivationUpdates(extras, { history: [session("2026-12-03", "20:00")], familyHistories: [], completedSessions: 1, now });
    expect(updates.tour?.moments).toEqual(["2026-12-03 evening"]);
    expect(updates.band?.plays).toEqual(["2026-12-03 evening"]);
  });

  it("i testi inventati sono diversi tra loro in ogni lingua", () => {
    const corners = contentText((pack) => [...pack.paperWeather, ...pack.paperAds]);
    for (const locale of SUPPORTED_LOCALES) expect(new Set(corners[locale]).size, locale).toBe(13);
  });
});
