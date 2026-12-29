import { describe, expect, it } from "vitest";

import { courageMedals, newMedals } from "@/lib/courage";
import { addDays } from "@/lib/day-progress";
import { normalizeDiscomforts } from "@/lib/dental-notes";
import { DEFAULT_EXTRAS, normalizeExtras, type Extras } from "@/lib/extras";
import { mergeExtras } from "@/lib/family-merge";
import { brushSoon, childOverview } from "@/lib/family-overview";
import { FLOSS_STEPS, GUIDE_STEPS, REFUSAL_STEPS } from "@/lib/brushing-guide";
import { AGE_GROUPS } from "@/lib/dental-care";
import { fdiNumber, teethFor, toothFromFdi, type Dentition } from "@/lib/learning/tooth-names";
import { translate, type TranslationKey, type TranslationParams } from "@/lib/i18n";
import { SUPPORTED_LOCALES } from "@/lib/locale-types";
import { normalizeOwnSong, SONG_FADE_SECONDS, songExtension, songFilePrefix, songPosition, songTitle, songVolume, SONG_VOLUME, SONG_VOLUME_UNDER_VOICE } from "@/lib/own-song";
import { dentistReport, dentistReportHtml } from "@/lib/reports";
import { BOOKLET_ROWS, bookletFontSize, bookletPages, coverTitleSize, storyBookletHtml } from "@/lib/story-booklet";
import { placeLabel } from "@/lib/tooth-label";
import { TREATMENTS } from "@/lib/treatments";
import { visitEvent, visitIcs, wholeDayInUtc } from "@/lib/visit-event";
import { recapLines, usualYear, yearRecap, yearRecapHtml, yearSeason, yearsToTell } from "@/lib/year-recap";

const text = translate as (locale: string, key: string, params?: TranslationParams) => string;
const it_ = (key: TranslationKey, params?: TranslationParams) => text("it", key, params);
const at = (day: string, time = "12:00") => new Date(`${day}T${time}:00`).getTime();
const extras = (change: Partial<Extras>): Extras => normalizeExtras({ ...DEFAULT_EXTRAS, ...change });

describe("«Dove ti fa male?»", () => {
  it("finds every tooth again from the dentists' number", () => {
    for (const dentition of ["primary", "permanent"] satisfies Dentition[]) {
      for (const tooth of teethFor(dentition)) expect(toothFromFdi(fdiNumber(tooth, dentition))).toEqual({ tooth, dentition });
    }
    for (const wrong of [0, 19, 56, 86, 90, 11.5]) expect(toothFromFdi(wrong)).toBeNull();
  });

  it("keeps a real place and drops an invented one, without losing the note", () => {
    const note = { id: "a", day: "2026-12-01", kind: "toothache", note: "" };
    const places = [54, 11, "tongue", 99, "ear", null, undefined].map((place, index) => ({ ...note, id: `n${index}`, place }));
    const kept = normalizeDiscomforts(places);
    expect(kept).toHaveLength(7);
    expect(kept.filter((item) => "place" in item).map((item) => item.place).sort()).toEqual([11, 54, "tongue"].sort());
  });

  it("says the place in words in every language, with the number only for the dentist", () => {
    expect(placeLabel(54, "it", it_)).toMatch(/molare.*da latte/i);
    expect(placeLabel(54, "it", it_)).not.toContain("54");
    expect(placeLabel(54, "it", it_, true)).toMatch(/^54 · /);
    expect(placeLabel("tongue", "it", it_)).toBe("Lingua");
    for (const locale of SUPPORTED_LOCALES) expect(placeLabel(11, locale, (key, params) => text(locale, key, params))).toMatch(/\(.+\)$/);
  });

  it("writes it in the dentist's report, escaped", () => {
    const html = dentistReportHtml(dentistReport([], at("2026-12-20"), 90), {
      childName: "Emma", clinic: { name: "", address: "", phone: "" }, months: [], records: [], t: it_,
      discomforts: [{ id: "a", day: "2026-12-01", kind: "toothache", note: "ieri", place: 54 }, { id: "b", day: "2026-12-02", kind: "toothache", note: "" }],
      placeName: (place) => `<${place}>`, formatDate: String, formatMonth: String,
    });
    expect(html).toContain("&lt;54&gt;");
    expect(html).not.toContain("<54>");
    expect(html).not.toContain("undefined");
  });
});

describe("guida e cure", () => {
  it("has every step in every language", () => {
    const keys = [
      ...AGE_GROUPS.flatMap((age) => Array.from({ length: GUIDE_STEPS[age] }, (_, index) => `brushGuide.${age}.${index + 1}`)),
      ...Array.from({ length: FLOSS_STEPS }, (_, index) => `brushGuide.floss.${index + 1}`),
      ...Array.from({ length: REFUSAL_STEPS }, (_, index) => `brushGuide.refusal.${index + 1}`),
      ...TREATMENTS.flatMap(({ id, steps }) => Array.from({ length: steps }, (_, index) => `treatment.${id}.${index + 1}`)),
    ] as TranslationKey[];
    for (const locale of SUPPORTED_LOCALES) {
      for (const key of keys) expect(text(locale, key), `${locale} ${key}`).not.toBe(key);
      // No text is written and then forgotten.
      expect(text(locale, "brushGuide.under3.5")).toBe("brushGuide.under3.5");
    }
  });
});

describe("medaglie del coraggio", () => {
  const record = (id: string, day: string, kind: "visit" | "sealant" = "visit") => ({ id, day, kind, note: "privata" });
  it("gives one for each day at the dentist's, never for a day to come", () => {
    const medals = courageMedals([record("a", "2026-12-10"), record("b", "2026-12-10", "sealant"), record("c", "2026-03-01"), record("d", "2027-01-05")], "2026-12-20");
    expect(medals).toEqual(["2026-03-01", "2026-12-10"]);
    expect(newMedals(medals, ["2026-03-01"])).toEqual(["2026-12-10"]);
  });

  it("keeps the days already celebrated, from both phones", () => {
    expect(normalizeExtras({ ...DEFAULT_EXTRAS, courageSeen: ["2026-03-01", "boh", 3] }).courageSeen).toEqual(["2026-03-01"]);
    expect(mergeExtras(extras({ courageSeen: ["2026-03-01"] }), extras({ courageSeen: ["2026-12-10"] })).courageSeen).toEqual(["2026-03-01", "2026-12-10"]);
  });
});

describe("la visita nel calendario", () => {
  const clinic = { name: "Studio Rossi, Bianchi; soci", address: "Via Roma 1\nMilano", phone: "02 123" };

  it("keeps a time only when it is one", () => {
    const visit = (time: unknown) => normalizeExtras({ ...DEFAULT_EXTRAS, dentistVisit: { day: "2027-01-15", noticeDays: 3, time } }).dentistVisit;
    expect(visit("16:30")).toEqual({ day: "2027-01-15", noticeDays: 3, time: "16:30" });
    for (const wrong of ["24:00", "9:30", "16:60", 5, null, undefined, ""]) expect(visit(wrong)).toEqual({ day: "2027-01-15", noticeDays: 3 });
  });

  it("lasts an hour with a time and the whole day without", () => {
    const timed = visitEvent({ day: "2027-01-15", noticeDays: 3, time: "16:30" }, clinic, "Dentista: Emma");
    expect(timed).toMatchObject({ allDay: false, start: new Date(2027, 0, 15, 16, 30), end: new Date(2027, 0, 15, 17, 30) });
    const day = visitEvent({ day: "2027-01-15", noticeDays: 3 }, clinic, "Dentista: Emma");
    expect(day.allDay).toBe(true);
    expect([day.start, day.end].map((date) => date.getDate())).toEqual([15, 15]);
  });

  it("on Android a whole day is that day in universal time, from Hawaii to New Zealand", () => {
    const zone = process.env.TZ;
    try {
      for (const TZ of ["Pacific/Auckland", "Pacific/Apia", "Europe/Rome", "Pacific/Honolulu"]) {
        process.env.TZ = TZ;
        const { start, end } = wholeDayInUtc(visitEvent({ day: "2027-01-10", noticeDays: 3 }, clinic, "x"));
        expect([start, end].map((date) => date.toISOString()), TZ).toEqual(["2027-01-10T12:00:00.000Z", "2027-01-10T13:00:00.000Z"]);
      }
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });

  it("writes a file calendars can read: lines, escapes, ends of day and of year", () => {
    const now = Date.UTC(2026, 11, 27, 8, 0, 0);
    const text = visitIcs(visitEvent({ day: "2026-12-31", noticeDays: 3 }, clinic, "Dentista: Anna, Леся e الأسنان con un nome davvero lunghissimo per una riga"), "id@app", now);
    expect(text.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(text.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    for (const line of text.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    const lines = text.replace(/\r\n /g, "").split("\r\n");
    expect(lines).toContain("DTSTART;VALUE=DATE:20261231");
    expect(lines).toContain("DTEND;VALUE=DATE:20270101");
    expect(lines).toContain("LOCATION:Studio Rossi\\, Bianchi\\; soci\\, Via Roma 1\\nMilano");
    expect(lines).toContain("DTSTAMP:20261227T080000Z");
    expect(lines.find((line) => line.startsWith("SUMMARY:"))).toContain("Леся e الأسنان");
    const timed = visitIcs(visitEvent({ day: "2026-07-31", noticeDays: 3, time: "09:05" }, { name: "", address: "", phone: "" }, "x"), "id", now);
    const start = new Date(2026, 6, 31, 9, 5).toISOString().slice(0, 16).replace(/[-:]/g, "");
    expect(timed).toContain(`DTSTART:${start}00Z`);
    expect(timed).not.toContain("LOCATION");
    expect(timed).not.toContain("DESCRIPTION:\r\n");
  });

  it("a file made later replaces the one before", () => {
    const sequence = (now: number) => Number(/SEQUENCE:(\d+)/.exec(visitIcs(visitEvent({ day: "2026-12-31", noticeDays: 3 }, clinic, "x"), "id", now))![1]);
    expect(sequence(at("2026-12-28"))).toBeGreaterThan(sequence(at("2026-12-27")));
  });
});

describe("tutti i bambini in una pagina", () => {
  // Wednesday.
  const now = at("2026-12-23", "21:00");
  const session = (day: string, time: string, change = {}) => ({ id: `${day}${time}`, startedAt: at(day, time), completed: true, durationSeconds: 120, targetSeconds: 120, source: "manual", ...change }) as never;

  it("counts today and the week, from Monday", () => {
    const view = childOverview([session("2026-12-20", "20:00"), session("2026-12-21", "07:30"), session("2026-12-22", "20:00"), session("2026-12-23", "07:30"), session("2026-12-23", "07:40", { completed: false })], DEFAULT_EXTRAS, now);
    expect(view).toMatchObject({ morning: true, evening: false, week: 3, visit: null, confirmVisit: null, bookVisit: false, brushDaysLeft: null });
  });

  it("knows a brushing told by hand, for today only", () => {
    expect(childOverview([], extras({ offlineToday: { day: "2026-12-23", morning: false, evening: true } }), now)).toMatchObject({ morning: false, evening: true });
    expect(childOverview([], extras({ offlineToday: { day: "2026-12-22", morning: true, evening: true } }), now)).toMatchObject({ morning: false, evening: false });
  });

  it("shows the next visit, asks about the last one and about the check-up to book", () => {
    expect(childOverview([], extras({ dentistVisit: { day: "2026-12-30", noticeDays: 3, time: "16:30" } }), now).visit).toMatchObject({ day: "2026-12-30", time: "16:30", inDays: 7 });
    expect(childOverview([], extras({ dentistVisit: { day: "2026-12-22", noticeDays: 3 } }), now)).toMatchObject({ visit: null, confirmVisit: "2026-12-22" });
    expect(childOverview([], extras({ checkupMonths: 6, dentalRecords: [{ id: "a", kind: "visit", day: "2026-06-10", note: "" }] }), now)).toMatchObject({ visit: null, bookVisit: true });
  });

  it("looks at the brush that is due first", () => {
    const view = childOverview([], extras({ headChangedOn: "2026-12-20", manualBrushOn: "2026-10-01" }), now);
    expect(view.brushDaysLeft).toBeLessThan(14);
    expect(brushSoon(view)).toBe(true);
    expect(brushSoon(childOverview([], extras({ headChangedOn: "2026-12-20" }), now))).toBe(false);
  });
});

describe("il vostro anno di sorrisi", () => {
  const month = (key: string, days: number, sessions: number) => ({ month: key, days, sessions, mornings: 0, evenings: 0, seconds: sessions * 120, perfectDays: 0 }) as never;
  const teeth = { lostTeeth: [{ day: "2026-05-02" }, { day: null }], grownTeeth: [{ day: "2025-05-02" }] } as never;
  const kept = extras({
    monthStats: [month("2025-12", 31, 62), month("2026-01", 20, 30), month("2026-02", 20, 38), month("2026-03", 5, 9)],
    brushedDays: ["2025-12-31", "2026-01-01", "2026-01-02", "2026-01-04", "2026-01-05", "2026-02-10"],
    protectedDays: [{ day: "2026-01-03", reason: "sick" }],
    dentalRecords: [{ id: "a", kind: "visit", day: "2026-06-10", note: "" }, { id: "b", kind: "visit", day: "2027-06-10", note: "" }],
  });

  it("adds up only that year", () => {
    const recap = yearRecap(kept, teeth, 2026, "2026-12-27");
    expect(recap).toMatchObject({ sessions: 77, days: 45, lostTeeth: 1, grownTeeth: 0, visits: 1 });
    // Same days: the month with more brushings.
    expect(recap.bestMonth?.month).toBe("2026-02");
    // The day the child was sick neither breaks the run nor counts.
    expect(recap.longestRun).toBe(4);
  });

  it("offers the years there are, and in early January the one just over", () => {
    expect(yearsToTell(kept, teeth, "2026-12-27")).toEqual([2026, 2025]);
    expect(yearsToTell(DEFAULT_EXTRAS, { lostTeeth: [], grownTeeth: [] }, "2026-12-27")).toEqual([]);
    expect(["2026-12-31", "2027-01-01", "2027-01-14", "2027-01-15"].map(usualYear)).toEqual([2026, 2026, 2026, 2027]);
    expect(["2026-12-25", "2026-12-26", "2027-01-06", "2027-01-07"].map(yearSeason)).toEqual([false, true, true, false]);
  });

  it("tells what there was and never a zero", () => {
    const lines = recapLines(yearRecap(kept, teeth, 2026, "2026-12-27"), 12, it_, (key) => key);
    expect(lines.map((line) => line.id)).toEqual(["sessions", "days", "best", "run", "lost", "visits", "stickers"]);
    expect(recapLines(yearRecap(DEFAULT_EXTRAS, { lostTeeth: [], grownTeeth: [] }, 2026, "2026-12-27"), 0, it_, String)).toEqual([]);
    const html = yearRecapHtml("2026: <Emma>", lines, "Bravi", "rtl");
    expect(html).toContain("2026: &lt;Emma&gt;");
    expect(html).toContain('dir="rtl"');
  });

  it("walks the days across the change of the hour and of the year", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
    expect(addDays("2026-10-25", 1)).toBe("2026-10-26");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("il libro delle vostre storie", () => {
  const story = { id: "a", title: "Il drago <b>", hero: "bloopi" as const, locale: "it" as const, pages: ["Uno", "Due & tre"] };
  const texts = { by: "di Emma", draw: "Disegna qui", end: "Fine", back: "Casa · dicembre 2026" };

  it("folds into the right order of pages", () => {
    for (const { top, bottom } of Object.values(BOOKLET_ROWS)) {
      expect([...top, ...bottom].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      // Folded lengthwise each column is one leaf: the outer ones hold two pages in a row, and the
      // cut in the middle leaves the four of the other two leaves.
      const leaves = [0, 3].map((column) => [top[column], bottom[column]].sort());
      expect(leaves).toContainEqual([3, 4]);
      expect(leaves).toContainEqual([7, 8]);
      expect([top[1], top[2]].sort()).toEqual([5, 6]);
      expect([bottom[1], bottom[2]].sort()).toEqual([1, 2]);
    }
  });

  it("leaves pages to draw on between those to read", () => {
    expect(bookletPages(["a"])).toEqual(["a", null, null, null, null]);
    expect(bookletPages(["a", "b"])).toEqual(["a", null, "b", null, null]);
    expect(bookletPages(["a", "b", "c"])).toEqual(["a", null, "b", null, "c"]);
    expect(bookletPages(["a", "b", "c", "d"])).toEqual(["a", "b", "c", "d", null]);
  });

  it("makes the letters smaller for a long page", () => {
    expect(bookletFontSize("Ciao")).toBe(18);
    const long = bookletFontSize("parola ".repeat(57));
    expect(long).toBeLessThan(16);
    expect(long).toBeGreaterThan(9);
    expect(bookletFontSize("a\n".repeat(60))).toBe(7);
    // Words are not broken: twelve of them need more lines than their letters alone would.
    expect(bookletFontSize("elefante ".repeat(12).trim(), 24)).toBeLessThan(bookletFontSize("e".repeat(107), 24));
    expect(bookletFontSize("PAROLA ".repeat(57))).toBeLessThan(long);
  });

  it("keeps on the cover the room for the creature and the author", () => {
    const title = "Der kleine Drache Funkel und das Geheimnis der Zahnbürste";
    expect(coverTitleSize("Il drago", "di Emma")).toBe(24);
    expect(coverTitleSize(title, "von Anna")).toBeLessThan(bookletFontSize(title, 24) - 2);
    expect(coverTitleSize(title, "von Anna")).toBeLessThanOrEqual(coverTitleSize(title, ""));
    expect(coverTitleSize(title, "von Anna")).toBeGreaterThan(10);
  });

  it("on the phones the sheet is as wide as the page, also where the iPhone counts it smaller", () => {
    expect(storyBookletHtml(story, "", "💧", texts, "page")).toContain("--u: max(1.248px, calc(100vw / 595))");
    // The iPhone's print lays 595 points out on 743 px: the sheet must not be wider.
    expect(1.248 * 595).toBeLessThan(743);
    expect(1.248 * 595).toBeGreaterThan(742);
    expect(storyBookletHtml(story, "", "💧", texts, "pt")).toContain("--u: 1pt");
  });

  it("escapes what the family wrote, and turns round for a story in Arabic", () => {
    const html = storyBookletHtml(story, "Emma", "💧", texts, "page");
    expect(html).toContain("Il drago &lt;b&gt;");
    expect(html).toContain("Due &amp; tre");
    expect(html).not.toContain("<b>");
    expect(html.match(/Disegna qui/g)).toHaveLength(3);
    const order = (page: string) => [...page.matchAll(/data-page="(\d)"/g)].map((found) => Number(found[1]));
    expect(order(html)).toEqual([7, 6, 5, 4, 8, 1, 2, 3]);
    expect(order(storyBookletHtml({ ...story, locale: "ar" }, "", "💧", texts, "pt"))).toEqual([4, 5, 6, 7, 3, 2, 1, 8]);
    expect(storyBookletHtml(story, "", "💧", texts, "pt")).not.toContain("di Emma");
  });
});

describe("la vostra canzone", () => {
  it("keeps only a file of its own folder, with a title", () => {
    expect(normalizeOwnSong({ file: "child-a-b--x1.mp3", title: "  Azzurro \n" })).toEqual({ file: "child-a-b--x1.mp3", title: "Azzurro" });
    for (const file of ["../x.mp3", "a/b.mp3", "a.mp3.exe", "", "A.mp3", 3]) expect(normalizeOwnSong({ file, title: "x" })).toBeNull();
    expect(normalizeOwnSong({ file: "a.mp3", title: " " })).toBeNull();
    expect(songFilePrefix("primary")).toBe("primary--");
  });

  it("reads the title and the kind from the name of the file", () => {
    expect([songTitle("La_mia canzone.v2.mp3"), songTitle(".mp3"), songTitle("Azzurro")]).toEqual(["La mia canzone.v2", ".mp3", "Azzurro"]);
    expect([songExtension("A.MP3"), songExtension("a.b.m4a"), songExtension("senza")]).toEqual(["mp3", "m4a", "mp3"]);
  });

  it("goes down in the last seconds and stays under the voices", () => {
    expect(songVolume(0, 120, false)).toBe(SONG_VOLUME);
    expect(songVolume(0, 120, true)).toBe(SONG_VOLUME_UNDER_VOICE);
    expect(songVolume(120 - SONG_FADE_SECONDS, 120, false)).toBe(SONG_VOLUME);
    expect(songVolume(117, 120, false)).toBeCloseTo(SONG_VOLUME / 2);
    expect([songVolume(120, 120, false), songVolume(130, 120, false)]).toEqual([0, 0]);
  });

  it("goes on after a pause, and starts over when it is shorter than the brushing", () => {
    expect([songPosition(0, 200), songPosition(3, 200), songPosition(45, 200), songPosition(100, 40), songPosition(50, 0), songPosition(50, Number.NaN)]).toEqual([0, 0, 45, 20, 0, 0]);
  });

  it("comes from the other phone only where there is none", () => {
    const song = (title: string) => ({ file: "a.mp3", title });
    expect(mergeExtras(extras({ ownSong: song("mia") }), extras({ ownSong: song("sua") })).ownSong?.title).toBe("mia");
    expect(mergeExtras(extras({}), extras({ ownSong: song("sua") })).ownSong?.title).toBe("sua");
  });
});
