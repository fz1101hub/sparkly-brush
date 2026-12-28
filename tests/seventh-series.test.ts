import { describe, expect, it } from "vitest";

import { brushingMoments } from "@/lib/brushing-moments";
import { BRUSHLINGS } from "@/lib/brushlings";
import type { BrushSession } from "@/lib/brush-types";
import { CREATURE_PICTURES } from "@/lib/creature-pictures";
import { giftShelf, lastDayOf, MAX_VISITS, normalizeVisits, readVisitMessage, travelName, VISIT_CODE_DAYS, VISIT_GIFTS, VISIT_GREETINGS, visitCode, visitorsOf, type CreatureVisit, type SentVisit } from "@/lib/creature-visits";
import { addDays } from "@/lib/day-progress";
import { DEFAULT_EXTRAS, normalizeExtras, type Extras } from "@/lib/extras";
import { mergeExtras } from "@/lib/family-merge";
import { translate } from "@/lib/i18n";
import { SUPPORTED_LOCALES } from "@/lib/locale-types";
import { creaturePicture, puppetSheetHtml, SCENE_ROLES, SCENE_TEXTS, SCENES, sceneSheetHtml } from "@/lib/puppet-theatre";
import { dayRiddles, RIDDLE_TEXTS, RIDDLES, riddleOf } from "@/lib/riddles";
import { alreadyDone, clueText, clueWhere, cluesEarned, HUNT_PLACES, HUNT_TEXTS, huntPlaces, mergeHunts, nextPlace, normalizeHunt, type TreasureHunt } from "@/lib/treasure-hunt";

const session = (moment: string, extra: Partial<BrushSession> = {}): BrushSession => ({
  id: moment, startedAt: new Date(moment).getTime(), durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual", timeConfidence: "exact", ...extra,
});
const none = { offlineToday: null, protectedDays: [] };

describe("le spazzolate da un giorno in poi", () => {
  it("una per momento: due di fila valgono una, le interrotte e quelle di prova niente", () => {
    const history = [
      session("2026-12-26T20:00:00"), session("2026-12-27T07:00:00"), session("2026-12-27T07:10:00"), session("2026-12-27T14:00:00"),
      session("2026-12-27T20:00:00", { completed: false }), session("2026-12-28T20:00:00", { source: "demo" }), session("2026-12-28T07:00:00"),
    ];
    expect([...brushingMoments(history, none, "2026-12-27")].sort()).toEqual(["2026-12-27 morning", "2026-12-27 none", "2026-12-28 morning"]);
  });

  it("contano anche quelle segnate senza telefono, non le malattie", () => {
    const moments = brushingMoments([session("2026-12-28T07:00:00")], {
      offlineToday: { day: "2026-12-28", morning: true, evening: true },
      protectedDays: [{ day: "2026-12-28", reason: "offline" }, { day: "2026-12-27", reason: "offline" }, { day: "2026-12-26", reason: "sick" }, { day: "2026-12-20", reason: "offline" }],
    } as Pick<Extras, "offlineToday" | "protectedDays">, "2026-12-25");
    expect([...moments].sort()).toEqual(["2026-12-27 offline", "2026-12-28 evening", "2026-12-28 morning"]);
  });
});

describe("la caccia al tesoro", () => {
  const hunt: TreasureHunt = { id: "h", startedOn: "2026-12-28", before: ["2026-12-28 morning"], clues: [{ place: "pillow" }, { text: "Dove dorme il gatto" }, { place: "sofa" }], opened: 0, foundOn: null };

  it("la spazzolata già fatta non apre niente, poi una ne apre uno, mai più di quanti sono", () => {
    expect(cluesEarned(hunt, new Set(["2026-12-28 morning"]))).toBe(0);
    expect(cluesEarned(hunt, new Set(["2026-12-28 morning", "2026-12-28 evening"]))).toBe(1);
    expect(cluesEarned(hunt, new Set(["a", "b", "c", "d"]))).toBe(3);
    // Deleting a brushing from the history does not close a clue again.
    expect(cluesEarned({ ...hunt, opened: 2 }, new Set())).toBe(2);
  });

  it("anche una spazzolata segnata senza telefono prima della caccia non apre niente, né oggi né domani", () => {
    const offline = { offlineToday: { day: "2026-12-28", morning: true, evening: false }, protectedDays: [{ day: "2026-12-28", reason: "offline" as const }] };
    const before = alreadyDone("2026-12-28", brushingMoments([], offline, "2026-12-28"), offline);
    const tomorrow = { ...offline, offlineToday: null };
    expect(cluesEarned({ ...hunt, before }, brushingMoments([], offline, "2026-12-28"))).toBe(0);
    expect(cluesEarned({ ...hunt, before }, brushingMoments([], tomorrow, "2026-12-28"))).toBe(0);
    expect(cluesEarned({ ...hunt, before }, brushingMoments([session("2026-12-28T20:00:00")], tomorrow, "2026-12-28"))).toBe(1);
    expect(alreadyDone("2026-12-28", new Set(), { offlineToday: null })).toEqual([]);
  });

  it("i posti pronti sono tutti diversi, e «un altro posto» non ne ripete uno", () => {
    expect(new Set(huntPlaces(6)).size).toBe(6);
    let clues = huntPlaces(6).map((place) => ({ place }));
    for (let turn = 0; turn < 30; turn += 1) {
      const next = nextPlace(clues, clues[2].place);
      expect(clues.map((clue) => clue.place)).not.toContain(next);
      clues = clues.map((clue, index) => (index === 2 ? { place: next } : clue));
    }
    expect(nextPlace([], undefined)).toBe(HUNT_PLACES[0]);
    expect(clueText(hunt.clues[1], "de")).toBe("Dove dorme il gatto");
    expect(clueWhere(hunt.clues[0], "it")).toBe(HUNT_TEXTS.it.pillow.where);
  });

  it("nel registro resta solo una caccia intera", () => {
    expect(normalizeHunt(hunt)).toEqual(hunt);
    expect(normalizeHunt({ ...hunt, opened: 9, foundOn: "2026-12-30" })).toMatchObject({ opened: 3, foundOn: "2026-12-30" });
    expect(normalizeHunt({ ...hunt, foundOn: "2026-12-30" })!.foundOn).toBeNull();
    for (const broken of [null, "x", {}, { ...hunt, id: "" }, { ...hunt, startedOn: "2026-02-31" }, { ...hunt, clues: [{ place: "oven" }, { place: "sofa" }, { place: "table" }] }, { ...hunt, clues: hunt.clues.slice(0, 2) }, { ...hunt, clues: "no" }]) expect(normalizeHunt(broken)).toBeNull();
  });

  it("unendo due telefoni si va avanti dal punto più lontano, e una caccia da finire vince", () => {
    expect(mergeHunts({ ...hunt, opened: 1 }, { ...hunt, opened: 3, foundOn: "2026-12-30" })).toMatchObject({ opened: 3, foundOn: "2026-12-30" });
    const other = { ...hunt, id: "other" };
    expect(mergeHunts({ ...hunt, opened: 3, foundOn: "2026-12-30" }, other)!.id).toBe("other");
    expect(mergeHunts(hunt, other)!.id).toBe("h");
    expect(mergeHunts(null, other)!.id).toBe("other");
    expect(mergeHunts(hunt, null)!.id).toBe("h");
  });
});

describe("l'indovinello a due tempi", () => {
  it("uno al giorno, tutti prima di ricominciare, anche prima della data di partenza", () => {
    const days = Array.from({ length: RIDDLES.length }, (_, index) => riddleOf(addDays("2026-12-28", index)));
    expect(new Set(days).size).toBe(RIDDLES.length);
    expect(riddleOf(addDays("2026-12-28", RIDDLES.length))).toBe(days[0]);
    expect(RIDDLES).toContain(riddleOf("2025-06-01"));
  });

  it("la risposta si apre di sera; quella saltata, il giorno dopo con la prima spazzolata", () => {
    const open = (...moments: string[]) => {
      const { today, yesterday } = dayRiddles("2026-12-28", new Set(moments));
      return [today.open, yesterday.open];
    };
    expect(open()).toEqual([false, false]);
    expect(open("2026-12-27 morning")).toEqual([false, false]);
    expect(open("2026-12-27 evening")).toEqual([false, true]);
    expect(open("2026-12-27 offline")).toEqual([false, true]);
    expect(open("2026-12-28 morning")).toEqual([false, true]);
    expect(open("2026-12-28 evening")).toEqual([true, true]);
  });

  const LITTLE_WORDS = new Set("il lo la l i le un una uno tuo tua dei a an the your der die das ein eine dein deine le la les ton ta de el los las tu o os as um seu sua het een je twój twoje twoja do tău твоя твоє".split(" "));
  it.each(SUPPORTED_LOCALES)("%s: la domanda non contiene la risposta", (locale) => {
    const wordsOf = (text: string) => text.toLocaleLowerCase().match(/[\p{L}\p{M}]+(?:’[\p{L}\p{M}]{2,})?/gu)!;
    for (const { question, answer } of Object.values(RIDDLE_TEXTS[locale])) {
      const main = wordsOf(answer).filter((word) => !LITTLE_WORDS.has(word));
      expect(main.length).toBeGreaterThan(0);
      for (const word of main) expect(wordsOf(question)).not.toContain(word);
    }
  });
});

describe("la creatura in visita", () => {
  const visit: SentVisit = { id: "abc-1", creature: "flarello", stage: 1, name: "Pûffo ’25", gift: "kite", greeting: "brush", sentOn: "2026-12-27" };
  const message = (code: string) => `Pûffo viene a trovarti!\n\n${code}\nCiao`;

  it("passa intera dentro un messaggio, anche con caratteri invisibili nel codice", () => {
    expect(readVisitMessage(message(visitCode(visit)), "2026-12-28", [], [])).toEqual({ visit });
    const code = visitCode(visit);
    expect(readVisitMessage(message(`${code.slice(0, 12)}\u200b${code.slice(12)}`), "2026-12-28", [], [])).toEqual({ visit });
    expect(code).not.toContain("|");
  });

  it("dice che cosa non va", () => {
    const code = visitCode(visit);
    expect(readVisitMessage("ciao", "2026-12-28", [], [])).toEqual({ problem: "missing" });
    expect(readVisitMessage(code.slice(0, -1), "2026-12-28", [], [])).toEqual({ problem: "broken" });
    expect(readVisitMessage(code, "2026-12-28", [], ["abc-1"])).toEqual({ problem: "mine" });
    expect(readVisitMessage(code, "2026-12-28", [{ ...visit, arrivedOn: "2026-12-27" }], [])).toEqual({ problem: "known" });
    expect(readVisitMessage(code, addDays(visit.sentOn, VISIT_CODE_DAYS), [], [])).toEqual({ visit });
    expect(readVisitMessage(code, addDays(visit.sentOn, VISIT_CODE_DAYS + 1), [], [])).toEqual({ problem: "old" });
    // Two phones a time zone apart, not a date far ahead.
    expect(readVisitMessage(code, addDays(visit.sentOn, -1), [], [])).toEqual({ visit });
    expect(readVisitMessage(code, addDays(visit.sentOn, -2), [], [])).toEqual({ problem: "broken" });
  });

  it.each([{ creature: "dragon" }, { stage: 7 }, { name: "<>" }, { gift: "knife" }, { greeting: "http" }, { id: "<b>" }, { sentOn: "2026-13-01" }])("un codice scritto da altri con %o non entra", (change) => {
    expect(readVisitMessage(visitCode({ ...visit, ...change } as unknown as SentVisit), "2026-12-28", [], [])).toEqual({ problem: "broken" });
  });

  it("nel codice c'è solo quello che si vede, e un nome troppo lungo si accorcia", () => {
    const read = readVisitMessage(visitCode({ ...visit, name: "A".repeat(90) }), "2026-12-28", [], []);
    expect("visit" in read && read.visit.name).toBe("A".repeat(16));
  });

  it("una creatura chiamata come il bambino viaggia con il suo primo nome", () => {
    expect(travelName("Pallina", "Emma", "Bloopi")).toBe("Pallina");
    expect(travelName("EMMA", "Emma", "Bloopi")).toBe("Bloopi");
    expect(travelName("Emmà due", "emma ", "Bloopi")).toBe("Bloopi");
    expect(travelName("Pallina", "", "Bloopi")).toBe("Pallina");
    expect(travelName(undefined, "Emma", "Bloopi")).toBe("Bloopi");
  });

  it("resta tre giorni, il regalo per sempre", () => {
    const { sentOn: _, ...traveller } = visit;
    const guest: CreatureVisit = { ...traveller, arrivedOn: "2026-12-28" };
    expect(lastDayOf(guest)).toBe("2026-12-30");
    expect(["2026-12-27", "2026-12-28", "2026-12-30", "2026-12-31"].map((day) => visitorsOf([guest], day).length)).toEqual([0, 1, 1, 0]);
    expect(giftShelf([guest, { ...guest, id: "2" }, { ...guest, id: "3", gift: "book" }])).toEqual([{ gift: "kite", count: 2 }, { gift: "book", count: 1 }]);
    const many = Array.from({ length: MAX_VISITS + 5 }, (_, index) => ({ ...guest, id: `v${index}`, arrivedOn: addDays("2026-01-01", index) }));
    expect(normalizeVisits([...many, null, { ...guest, id: "" }, many[9]])).toEqual(many.slice(5));
  });

  it.each(SUPPORTED_LOCALES)("%s: il messaggio dice dove incollarlo con i nomi veri dell'app", (locale) => {
    const how = translate(locale, "visits.messageHow");
    expect(how).toContain(translate(locale, "visits.title"));
    expect(how).toContain(translate(locale, "tabs.world"));
    expect(new Set(VISIT_GIFTS.map((gift) => translate(locale, `visits.gift.${gift}`))).size).toBe(VISIT_GIFTS.length);
    expect(new Set(VISIT_GREETINGS.map((say) => translate(locale, `visits.say.${say}`))).size).toBe(VISIT_GREETINGS.length);
  });
});

describe("il teatrino", () => {
  const texts = { title: "Il teatrino", how: "Ritaglia", draw: "Disegna", creature: "<b>Bloopi", monster: "Mostro", collector: "Topolino" };

  it("ogni creatura ha la sua figura dentro il codice, una per ogni forma", () => {
    expect(CREATURE_PICTURES).toHaveLength(11);
    for (const picture of CREATURE_PICTURES) expect(Buffer.from(picture, "base64").subarray(8, 12).toString()).toBe("WEBP");
    expect(new Set(BRUSHLINGS.flatMap((creature) => [0, 1, 2].map((stage) => creaturePicture(creature.id, stage)))).size).toBe(11);
  });

  it("il foglio ha quattro marionette, con il mostro disegnato dal bambino se c'è", () => {
    const html = puppetSheetHtml(texts, { creature: creaturePicture("bloopi", 0), monster: null, fairy: false }, "ltr", "pt");
    expect(html.match(/class="figure"/g)).toHaveLength(4);
    expect(html.match(/class="strip"/g)).toHaveLength(4);
    expect(html).toContain("&lt;b&gt;Bloopi");
    expect(html.match(/<img/g)).toHaveLength(1);
    const drawn = puppetSheetHtml(texts, { creature: creaturePicture("bloopi", 0), monster: "data:image/jpeg;base64,/9j/", fairy: true }, "rtl", "page");
    expect(drawn.match(/<img/g)).toHaveLength(2);
    expect(drawn).toContain('dir="rtl"');
    expect(drawn).not.toContain("<script");
  });

  it.each(SUPPORTED_LOCALES)("%s: ogni battuta ha chi la dice e il copione sta in una pagina", (locale) => {
    for (const scene of SCENES) {
      const text = SCENE_TEXTS[locale][scene];
      expect(text.lines).toHaveLength(SCENE_ROLES[scene].length);
      expect(new Set(SCENE_ROLES[scene]).size).toBe(3);
      const html = sceneSheetHtml(text, SCENE_ROLES[scene], "ltr", "pt");
      for (const line of text.lines) expect(html).toContain(line.replace(/'/g, "&#39;"));
    }
  });
});

describe("nel registro del bambino, nel backup e fra due telefoni", () => {
  it("quello che è valido resta com'è e il resto sparisce", () => {
    const hunt = { id: "h", startedOn: "2026-12-28", before: [], clues: [{ place: "pillow" }, { place: "sofa" }, { text: "qui" }], opened: 1, foundOn: null };
    const visits = [{ id: "v", creature: "bloopi", stage: 0, name: "Bibi", gift: "ball", greeting: "play", arrivedOn: "2026-12-28" }];
    const full = normalizeExtras({ ...DEFAULT_EXTRAS, hunt, visits, riddleWins: ["2026-12-27", "no"], visitsSent: ["a", "a", "<b>"] });
    expect(full).toMatchObject({ hunt, visits, riddleWins: ["2026-12-27"], visitsSent: ["a"] });
    expect(normalizeExtras(JSON.parse(JSON.stringify(full)))).toEqual(full);
    expect(normalizeExtras({ hunt: 3, visits: {}, riddleWins: "x", visitsSent: null })).toMatchObject({ hunt: null, visits: [], riddleWins: [], visitsSent: [] });
    const merged = mergeExtras(DEFAULT_EXTRAS, full);
    expect(merged).toMatchObject({ hunt, visits, riddleWins: ["2026-12-27"], visitsSent: ["a"] });
    expect(mergeExtras(full, full)).toMatchObject({ visits, riddleWins: ["2026-12-27"] });
  });
});
