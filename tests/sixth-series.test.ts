import { describe, expect, it } from "vitest";

import { COMMENTATORS, CONSTELLATIONS, commentaryCue, commentaryLine, isBackwardsDay, reverseText, starsLit, zoneAt } from "@/lib/brush-modes";
import type { BrushSession } from "@/lib/brush-types";
import { COMMENTARY } from "@/lib/commentary";
import { cureEnd, cureReminders, cureTotal, dosesOn, familyCureReminders, mergeCures, normalizeCures, toggleDose, type Cure } from "@/lib/cure";
import { addDays } from "@/lib/day-progress";
import { dayCode, readDayMessage, sessionsOfDay, type SharedDay } from "@/lib/day-share";
import { MAX_MONSTER_BASE64, monsterUri, normalizeMonster } from "@/lib/drawn-monster";
import { DEFAULT_EXTRAS, normalizeExtras, type Extras } from "@/lib/extras";
import { FACE_DOWN_WAIT_MS, faceDownLongEnough, faceDownSince, isFaceDown, markFaceDown, takeFaceDown, zoneBuzz } from "@/lib/face-down";
import { mergeExtras } from "@/lib/family-merge";
import { EMPTY_HEALTH_CARD, healthRows, mergeHealthCards, normalizeHealthCard } from "@/lib/health-card";
import { translate, type TranslationKey, type TranslationParams } from "@/lib/i18n";
import { learnedSkills, LICENCE_SKILLS, licenceDay, licenceHtml, normalizeLicence } from "@/lib/licence";
import { SUPPORTED_LOCALES } from "@/lib/locale-types";
import { collectorEmoji, mousePostHtml } from "@/lib/mouse-post";
import { offlineBrushing, offlineKnown } from "@/lib/offline-brushing";
import { comparePlaque, nextPlaqueTest, normalizePlaqueTests } from "@/lib/plaque";
import { normalizePlushVisits, plushReportHtml } from "@/lib/plush-dentist";
import { plannedDays, plannedDoses } from "@/lib/reminder-plan";
import { careSections, healthSection } from "@/lib/report-sections";
import { clinicCode, dentistReport, dentistReportHtml, parseClinicCode } from "@/lib/reports";
import { SavedBrushings } from "@/lib/session-merge";
import { decodeCode, encodeCode } from "@/lib/share-code";
import { mergeSnackDiaries, normalizeSnackDiary, snackMomentAt, snacksByDay, type SnackDiary } from "@/lib/snack-diary";
import { EXCUSES, replyText, TANTRUM, tantrumRounds } from "@/lib/tantrum";
import { isCapsuleReady, mergeCapsules, normalizeCapsules, waitingCapsule, type Capsule } from "@/lib/time-capsule";

const text = translate as (locale: string, key: string, params?: TranslationParams) => string;
const it_ = (key: TranslationKey, params?: TranslationParams) => text("it", key, params);
const at = (day: string, time = "12:00") => new Date(`${day}T${time}:00`).getTime();
const extras = (change: Partial<Extras>): Extras => normalizeExtras({ ...DEFAULT_EXTRAS, ...change });
const session = (startedAt: number, change: Partial<BrushSession> = {}): BrushSession => ({
  id: `s-${startedAt}`, startedAt, timeConfidence: "exact", durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual", ...change,
});

describe("la cura del dentista", () => {
  const cure: Cure = { id: "a", what: "Gel", times: ["08:00", "20:30"], start: "2026-12-28", days: 3, done: [] };

  it("chiede le dosi solo nei suoi giorni, estremi compresi", () => {
    expect(cureEnd(cure)).toBe("2026-12-30");
    expect(cureTotal(cure)).toBe(6);
    expect(dosesOn(cure, "2026-12-27")).toEqual([]);
    expect(dosesOn(cure, "2026-12-28").map((dose) => dose.time)).toEqual(["08:00", "20:30"]);
    expect(dosesOn(cure, "2026-12-30")).toHaveLength(2);
    expect(dosesOn(cure, "2026-12-31")).toEqual([]);
  });

  it("una dose segnata si può togliere, e le altre cure non cambiano", () => {
    const other = { ...cure, id: "b" };
    const once = toggleDose([cure, other], "a", "2026-12-28 08:00");
    expect(dosesOn(once[0], "2026-12-28").map((dose) => dose.done)).toEqual([true, false]);
    expect(once[1].done).toEqual([]);
    expect(toggleDose(once, "a", "2026-12-28 08:00")[0].done).toEqual([]);
  });

  it("ricorda solo le dosi future ancora da dare, le più vicine per prime", () => {
    const given = toggleDose([cure], "a", "2026-12-28 20:30");
    const next = cureReminders(given, at("2026-12-28", "09:00"), 10);
    expect(next.map((item) => item.at)).toEqual([at("2026-12-29", "08:00"), at("2026-12-29", "20:30"), at("2026-12-30", "08:00"), at("2026-12-30", "20:30")]);
    expect(cureReminders([cure], at("2026-12-28", "07:00"), 3)).toHaveLength(3);
    expect(cureReminders([cure], at("2027-01-05"), 10)).toEqual([]);
    // Two children share the places on the phone: the soonest first, whoever they are for.
    const family = familyCureReminders([{ id: "emma", cures: [cure] }, { id: "luca", cures: [{ ...cure, id: "b", times: ["12:00"] }] }, { id: "ada", cures: [] }], at("2026-12-28", "07:00"), 5);
    expect(family.map(({ id }) => id)).toEqual(["emma", "luca", "ada"]);
    expect(family.flatMap(({ doses }) => doses)).toHaveLength(5);
    expect(family[1].doses.length).toBeGreaterThan(0);
    expect(family[2].doses).toEqual([]);
  });

  it("attraversa il cambio dell'ora senza perdere giorni", () => {
    const spring = { ...cure, start: "2027-03-27", days: 4 };
    expect(cureReminders([spring], at("2027-03-26"), 20)).toHaveLength(8);
  });

  it("scarta quello che non può essere una cura", () => {
    const kept = normalizeCures([
      { ...cure, done: ["2026-12-28 08:00", "2026-12-28 09:00", "2026-12-31 08:00", 4] },
      { ...cure, id: "times", times: ["20:30", "8:00", "20:30", "25:00", null] },
      { ...cure, id: "days", days: 400 }, { ...cure, id: "zero", days: 0 }, { ...cure, id: "day", start: "2026-02-30" }, { ...cure, id: "name", what: "  " },
      null, "x",
    ]);
    expect(kept.map((item) => item.id)).toEqual(["a", "times"]);
    expect(kept[0].done).toEqual(["2026-12-28 08:00"]);
    expect(kept[1].times).toEqual(["20:30"]);
    expect(normalizeCures("x")).toEqual([]);
  });

  it("su due telefoni una dose data è data", () => {
    const mine = { ...cure, done: ["2026-12-28 08:00"] };
    const theirs = { ...cure, done: ["2026-12-28 20:30"] };
    expect(mergeCures([mine], [theirs, { ...cure, id: "b" }]).map((item) => item.done.length)).toEqual([2, 0]);
  });

  it("lascia posto alle cure nel limite di avvisi dell'iPhone", () => {
    for (let children = 1; children <= 6; children += 1) expect(children * 3 * plannedDays(children, 64) + 20).toBeLessThanOrEqual(64);
    expect(plannedDoses(64)).toBeLessThan(20);
    expect(plannedDoses(null)).toBe(60);
  });
});

describe("la scheda salute", () => {
  it("un'allergia scritta su un telefono solo non sparisce mai", () => {
    const mine = { ...EMPTY_HEALTH_CARD, allergies: "Lattice", conditions: "asma" };
    const theirs = { ...EMPTY_HEALTH_CARD, allergies: "penicillina", medicines: "Ventolin", conditions: "Asma da sforzo" };
    expect(mergeHealthCards(mine, theirs)).toMatchObject({ allergies: "Lattice; penicillina", medicines: "Ventolin", conditions: "Asma da sforzo" });
    // Joined again, nothing is written twice.
    expect(mergeHealthCards(mergeHealthCards(mine, theirs), theirs).allergies).toBe("Lattice; penicillina");
    // The longest card of each phone still fits after the join.
    const long = "x".repeat(300);
    expect(extras(mergeExtras(extras({ healthCard: { ...mine, tell: long } }), extras({ healthCard: { ...theirs, tell: "aghi" } }))).healthCard.tell).toHaveLength(300);
  });

  it("mostra solo le voci scritte, prima di tutto il resto del rapporto", () => {
    expect(healthRows(EMPTY_HEALTH_CARD)).toEqual([]);
    expect(healthSection(EMPTY_HEALTH_CARD, it_)).toEqual([]);
    expect(normalizeHealthCard({ allergies: " noci\n<b> ", inFirstAid: false })).toMatchObject({ allergies: "noci <b>", inFirstAid: false });
    const html = dentistReportHtml(dentistReport([], at("2026-12-20"), 90), {
      childName: "Emma", clinic: { name: "", address: "", phone: "" }, months: [], records: [], t: it_, formatDate: String, formatMonth: String,
      health: healthSection({ ...EMPTY_HEALTH_CARD, allergies: "noci <b>" }, it_),
      care: careSections({
        cures: [{ id: "a", what: "Gel & co", times: ["20:30"], start: "2026-12-10", days: 2, done: ["2026-12-10 20:30"] }],
        plaqueTests: [{ id: "p", day: "2026-12-11", teeth: [54, 11] }],
        snackDiary: { start: "2026-12-12", snacks: [{ id: "s", day: "2026-12-12", moment: "morning", kind: "juice" }, { id: "t", day: "2026-12-12", moment: "morning", kind: "fruit" }] },
      }, it_, (day) => `<${day}>`, (numbers) => numbers.join(", ")),
    });
    expect(html).toContain("noci &lt;b&gt;");
    expect(html.indexOf("noci")).toBeLessThan(html.indexOf(it_("report.row.sessions")));
    expect(html).toContain("Gel &amp; co");
    expect(html).toContain("Segnate: 1 su 2");
    expect(html).toContain("2 denti colorati");
    expect(html).toContain("Succo di frutta, Frutta");
    expect(html).not.toContain("<2026-12-12>");
  });

  it("senza cure, prove e merende il rapporto resta quello di prima", () => {
    expect(careSections({ cures: [], plaqueTests: [], snackDiary: null }, it_, String, String)).toEqual([]);
    expect(careSections({ cures: [], plaqueTests: [], snackDiary: { start: "2026-12-12", snacks: [] } }, it_, String, String)).toEqual([]);
  });
});

describe("la giornata all'altro genitore", () => {
  const now = at("2026-12-28", "21:00");
  const day: SharedDay = {
    name: "Zoë | Sofía", day: "2026-12-28",
    sessions: [session(at("2026-12-28", "07:30")), session(at("2026-12-28", "20:30"), { id: "x", source: "device", deviceSessionId: 41, durationSeconds: 95, completed: false, utcOffsetMinutes: 60 })],
    offline: { morning: false, evening: true },
  };

  it("arriva intera anche dentro un messaggio di chat", () => {
    const message = `Ciao!\n«La giornata»\n${dayCode(day)}\nbuona notte`;
    const read = readDayMessage(message, now);
    expect(read).toEqual({ shared: { ...day, sessions: [
      { id: expect.any(String), startedAt: at("2026-12-28", "07:30"), rewardPolicy: "completed-only", durationSeconds: 120, targetSeconds: 120, completed: true, source: "manual", timeConfidence: "exact" },
      { id: expect.any(String), startedAt: at("2026-12-28", "20:30"), rewardPolicy: "completed-only", durationSeconds: 95, targetSeconds: 120, completed: false, source: "device", timeConfidence: "exact", deviceSessionId: 41, utcOffsetMinutes: 60 },
    ] } });
    // Invisible characters slipped in by a chat do not spoil it.
    expect(readDayMessage(message.replace("SBG1-", "SBG1-\u200b"), now)).toEqual(read);
  });

  it("letta sul telefono che l'ha mandata non aggiunge niente", () => {
    const read = readDayMessage(dayCode(day), now);
    const saved = new SavedBrushings(day.sessions);
    expect("shared" in read && read.shared.sessions.every((item) => saved.has(item))).toBe(true);
  });

  it("dice che cosa non va: niente codice, codice tagliato, giornata vecchia", () => {
    const code = dayCode(day);
    expect(readDayMessage("Oggi si sono lavati i denti", now)).toEqual({ problem: "missing" });
    expect(readDayMessage(code.slice(0, -8), now)).toEqual({ problem: "broken" });
    expect(readDayMessage(code.replace(/.(?=\.)/, (char) => (char === "A" ? "B" : "A")), now)).toEqual({ problem: "broken" });
    expect(readDayMessage(code, at("2027-01-04", "21:00"))).toHaveProperty("shared");
    expect(readDayMessage(code, at("2027-01-05", "21:00"))).toEqual({ problem: "old" });
    expect(readDayMessage(code, at("2026-12-26", "09:00"))).toEqual({ problem: "broken" });
  });

  it("non crede a un messaggio scritto a mano", () => {
    const fake = (row: string) => readDayMessage(encodeCode("SBG1-", `Emma|2026-12-28||${row}`), now);
    const start = at("2026-12-28", "07:30");
    expect(fake(`a,${start},120,120,1,m,e,,`)).toHaveProperty("shared");
    for (const wrong of [
      `a,${start},99999,120,1,m,e,,`, `a,${start},0,120,1,m,e,,`, `a,${at("2027-01-20")},120,120,1,m,e,,`, `a,${start},120,5,1,m,e,,`,
      `a,${start},120,120,1,demo,e,,`, `<a>,${start},120,120,1,m,e,,`, `a,${start},120,120,1,d,e,99999,`, `a,${start},120,120,1,m,e,,,extra`, "a",
    ]) expect(fake(wrong), wrong).toEqual({ problem: "broken" });
    // Twenty seconds are not a complete brushing, whatever the message says.
    const short = fake(`a,${start},20,120,1,m,e,,`);
    expect("shared" in short && short.shared.sessions[0].completed).toBe(false);
    expect(readDayMessage(encodeCode("SBG1-", "%E0%A4%A|2026-12-28|"), now)).toEqual({ problem: "broken" });
  });

  it("manda solo le spazzolate vere di quel giorno", () => {
    const history = [session(at("2026-12-28", "20:30")), session(at("2026-12-28", "07:30")), session(at("2026-12-27", "20:30")), session(at("2026-12-28", "09:00"), { source: "demo" })];
    expect(sessionsOfDay(history, "2026-12-28").map((item) => item.startedAt)).toEqual([at("2026-12-28", "07:30"), at("2026-12-28", "20:30")]);
  });

  it("«lavati senza app» già segnato non si conta di nuovo", () => {
    const today = offlineBrushing(DEFAULT_EXTRAS, "2026-12-28", "evening", now);
    expect(offlineKnown(today, "2026-12-28", "evening", now)).toBe(true);
    expect(offlineKnown(today, "2026-12-28", "morning", now)).toBe(false);
    expect(offlineKnown(DEFAULT_EXTRAS, "2026-12-27", "evening", now)).toBe(false);
    expect(offlineKnown(offlineBrushing(DEFAULT_EXTRAS, "2026-12-27", "evening", now), "2026-12-27", "evening", now)).toBe(true);
  });

  it("il codice dello studio di prima si legge ancora", () => {
    const clinic = { name: "Studio Città & Co", address: "Via Roma 1", phone: "02 123" };
    expect(parseClinicCode(` ${clinicCode(clinic).slice(0, 20)}\n${clinicCode(clinic).slice(20)} `)).toEqual(clinic);
    expect(decodeCode("SBG1-", clinicCode(clinic))).toBeNull();
  });
});

describe("patente, pastiglie e merende", () => {
  it("la patente arriva con tutte e cinque le cose, nel giorno dell'ultima", () => {
    const four = normalizeLicence({ paste: "2026-12-01", surfaces: "2026-12-03", back: "2026-12-02", time: "2026-12-05", other: "2026-12-05", spit: "ieri" });
    expect(learnedSkills(four)).toHaveLength(4);
    expect(licenceDay(four)).toBeNull();
    expect(licenceDay({ ...four, spit: "2026-12-04" })).toBe("2026-12-05");
    const html = licenceHtml("<Leo>", "🐲", "5 dicembre", it_);
    expect(html).toContain("&lt;Leo&gt;");
    for (const skill of LICENCE_SKILLS) expect(html).toContain(it_(`licence.skill.${skill}`));
    // The paper too says that a grown-up goes on helping.
    expect(html).toContain("un grande continua ad aiutare");
    expect(licenceHtml("", "🐲", "5", it_)).toContain("____");
    expect(licenceHtml("", "🐲", "5", (key, params) => text("ar", key, params))).toContain('dir="rtl"');
  });

  it("confronta l'ultima prova con quella prima, per giorno e non per ordine", () => {
    const tests = normalizePlaqueTests([
      { id: "b", day: "2026-12-10", teeth: [11, 54, 99, "x", 11] }, { id: "a", day: "2026-11-01", teeth: [54, 36, 46] }, { id: "c", day: "boh", teeth: [] }, { id: "d", day: "2026-12-11" },
    ]);
    expect(tests.map((test) => test.id)).toEqual(["a", "b"]);
    expect(comparePlaque(tests)).toEqual({ before: 3, now: 2, again: [54] });
    expect(comparePlaque(tests.slice(1))).toBeNull();
    expect(nextPlaqueTest(tests)).toBe("2027-01-09");
    expect(nextPlaqueTest([])).toBeNull();
  });

  it("il diario tiene i suoi quattro giorni e due telefoni lo riempiono insieme", () => {
    const snack = (id: string, day: string) => ({ id, day, moment: "morning" as const, kind: "fruit" as const });
    const mine = normalizeSnackDiary({ start: "2026-12-01", snacks: [snack("a", "2026-12-01"), snack("b", "2026-12-04"), snack("c", "2026-12-05"), { ...snack("d", "2026-12-02"), kind: "sushi" }] })!;
    expect(mine.snacks.map((item) => item.id)).toEqual(["a", "b"]);
    const theirs: SnackDiary = { start: "2026-12-02", snacks: [snack("b", "2026-12-04"), snack("e", "2026-12-03")] };
    expect(mergeSnackDiaries(mine, theirs)!.snacks.map((item) => item.id)).toEqual(["a", "b", "e"]);
    const later: SnackDiary = { start: "2026-12-20", snacks: [] };
    expect(mergeSnackDiaries(mine, later)).toBe(later);
    expect(mergeSnackDiaries(null, mine)).toBe(mine);
    expect(snacksByDay(mine).map((group) => group.day)).toEqual(["2026-12-01", "2026-12-04"]);
    expect([0, 7, 10, 13, 17, 20, 22, 23].map(snackMomentAt)).toEqual(["night", "breakfast", "morning", "lunch", "afternoon", "dinner", "evening", "night"]);
    expect(normalizeSnackDiary({ start: "x" })).toBeNull();
  });
});

describe("la telecronaca", () => {
  it("parla all'inizio, a ogni zona e a metà, mai due volte", () => {
    const said: string[] = [];
    for (let second = 1; second <= 120; second += 1) {
      const cue = commentaryCue(second - 1, second, 120);
      if (cue) said.push(`${second} ${cue.line}${"step" in cue ? cue.step : ""}`);
    }
    expect(said).toEqual(["1 start", "15 aside0", "30 zone1", "45 aside1", "60 zone2", "75 aside2", "90 zone3", "105 aside3"]);
    // Resumed half-way it does not greet again; a jump says only the last zone.
    expect(commentaryCue(0, 70, 120)).toBeNull();
    expect(commentaryCue(20, 95, 120)).toEqual({ line: "zone", step: 3 });
    // One minute: no time for the remarks.
    expect(commentaryCue(7, 8, 60)).toBeNull();
  });

  it("in ogni lingua ha tutte le frasi, con il nome e la zona al loro posto", () => {
    for (const locale of SUPPORTED_LOCALES) for (const id of COMMENTATORS) {
      const lines = COMMENTARY[locale][id];
      expect(lines.start, `${locale} ${id}`).toContain("{name}");
      expect(lines.end, `${locale} ${id}`).toContain("{name}");
      expect(lines.zones).toHaveLength(3);
      for (const line of lines.zones) expect(line, `${locale} ${id}`).toContain("{zone}");
      expect(new Set(lines.asides).size).toBe(5);
      for (const line of lines.asides) expect(line, `${locale} ${id}`).not.toMatch(/[{}]/);
      // Said in half a zone: longer ones would cover the next one.
      for (const line of [lines.start, lines.end, ...lines.zones, ...lines.asides]) expect(line.length, `${locale}: ${line}`).toBeLessThanOrEqual(150);
    }
  });

  it("cambia battuta da una spazzolata all'altra", () => {
    const lines = COMMENTARY.it.pirate;
    expect(commentaryLine(lines, { line: "start" }, 3)).toBe(lines.start);
    expect(commentaryLine(lines, { line: "zone", step: 3 }, 3)).toBe(lines.zones[2]);
    expect(new Set([0, 1, 2, 3, 4].map((seed) => commentaryLine(lines, { line: "aside", step: 1 }, seed))).size).toBe(5);
  });
});

describe("giorno al contrario, cielo e telefono a faccia in giù", () => {
  it("è uno al mese, sempre", () => {
    for (let year = 2026; year < 2032; year += 1) for (let month = 1; month <= 12; month += 1) {
      const first = `${year}-${String(month).padStart(2, "0")}-01`;
      const days = Array.from({ length: 31 }, (_, index) => addDays(first, index)).filter((day) => day.startsWith(first.slice(0, 7)) && isBackwardsDay(day));
      expect(days, first).toHaveLength(1);
    }
  });

  it("gira le zone e il titolo, anche con emoji e accenti", () => {
    expect([0, 1, 2, 3].map((step) => zoneAt(step, true))).toEqual([3, 2, 1, 0]);
    expect(zoneAt(2, false)).toBe(2);
    expect(reverseText("Ciò 🐲!")).toBe("!🐲 òiC");
  });

  it("accende le stelle una per una e l'ultima solo a zona finita", () => {
    expect(starsLit(0, 120, 0, 7)).toBe(0);
    expect(starsLit(15, 120, 0, 7)).toBe(3);
    expect(starsLit(29.9, 120, 0, 7)).toBe(6);
    expect(starsLit(30, 120, 0, 7)).toBe(7);
    expect(starsLit(30, 120, 1, 5)).toBe(0);
    expect(starsLit(120, 120, 3, 7)).toBe(7);
    for (const { stars, lines } of CONSTELLATIONS) {
      for (const point of lines.flat()) expect(stars[point]).toBeDefined();
      for (const [x, y] of stars) expect(Math.min(x, y, 100 - x, 100 - y)).toBeGreaterThanOrEqual(4);
    }
  });

  it("capisce che il telefono è a faccia in giù, su Android e su iPhone, solo se resta fermo", () => {
    expect(isFaceDown(-0.98, "android")).toBe(true);
    expect(isFaceDown(0.98, "android")).toBe(false);
    expect(isFaceDown(0.98, "ios")).toBe(true);
    expect(isFaceDown(-0.98, "ios")).toBe(false);
    expect(isFaceDown(-0.5, "android")).toBe(false);
    const since = faceDownSince(faceDownSince(null, true, 1_000), true, 1_800);
    expect(since).toBe(1_000);
    expect(faceDownLongEnough(since, 1_800)).toBe(false);
    expect(faceDownLongEnough(since, 1_900)).toBe(true);
    expect(faceDownSince(since, false, 2_000)).toBeNull();
    expect(FACE_DOWN_WAIT_MS).toBeGreaterThan(30_000);
    expect(zoneBuzz(2)).toHaveLength(6);
  });

  it("guida senza schermo solo la spazzolata che parte subito dopo, una volta", () => {
    markFaceDown(1_000);
    expect(takeFaceDown(5_000)).toBe(true);
    expect(takeFaceDown(5_100)).toBe(false);
    markFaceDown(1_000);
    expect(takeFaceDown(20_000)).toBe(false);
  });
});

describe("capricci, peluche e posta", () => {
  it("ogni capriccio ha due risposte che convincono e una no, mai uguali", () => {
    for (const locale of SUPPORTED_LOCALES) for (const id of EXCUSES) {
      const lines = TANTRUM[locale][id];
      expect(new Set([lines.excuse, ...lines.good, lines.weak, lines.thanks]).size, `${locale} ${id}`).toBe(5);
    }
    const rounds = tantrumRounds(() => 0.5);
    expect(new Set(rounds.map((round) => round.id)).size).toBe(3);
    for (const round of rounds) expect([...round.replies].sort()).toEqual(["good0", "good1", "weak"]);
    expect(replyText(TANTRUM.it.tired, "weak")).toBe(TANTRUM.it.tired.weak);
    expect(replyText(TANTRUM.it.tired, "good1")).toBe(TANTRUM.it.tired.good[1]);
  });

  it("il referto del peluche porta quello che ha scritto il bambino, senza codice", () => {
    const [visit] = normalizePlushVisits([
      { id: "a", day: "2026-12-28", name: " Teo <script> ", kind: "drago", teeth: 400, findings: ["honey", "x"], advice: ["hug", "hug"] }, { id: "b", day: "2026-12-28", name: "", kind: "bear" },
    ]);
    expect(visit).toMatchObject({ kind: "other", teeth: 40, findings: ["honey"], advice: ["hug"] });
    const html = plushReportHtml(visit, "Emma", "28 dicembre", it_);
    expect(html).toContain("Teo &lt;script&gt;");
    expect(html).toContain("Tracce di miele");
    expect(html).toContain("Emma");
    expect(html).not.toContain("<script>");
    // Nothing seen: no empty title.
    expect(plushReportHtml({ ...visit, findings: [] }, "", "28", it_)).not.toContain(it_("plush.findings"));
  });

  it("la lettera ha chi raccoglie i dentini in quel paese, e sta tutta nel foglio", () => {
    expect(collectorEmoji("it")).toBe("🐭");
    expect(collectorEmoji("en")).toBe("🧚");
    for (const locale of SUPPORTED_LOCALES) {
      const say = (key: TranslationKey, params?: TranslationParams) => text(locale, key, params);
      const html = mousePostHtml({ hello: say("mousePost.hello", { name: "<Emma>" }), body: say("mousePost.body"), sign: say("mousePost.sign"), tooth: "Incisivo · 3 maggio", box: say("mousePost.box"), fold: say("mousePost.fold") }, collectorEmoji(locale), say("print.direction"), "pt");
      expect(html).toContain("&lt;Emma&gt;");
      expect(html).toContain(locale === "ar" ? 'dir="rtl"' : 'dir="ltr"');
      // Large enough for a child to read.
      const sizes = [...html.matchAll(/font-size:calc\(var\(--u\)\*([\d.]+)\)/g)].map((match) => Number(match[1]));
      expect(sizes[2], locale).toBeGreaterThanOrEqual(13);
      expect(html).not.toContain("undefined");
    }
  });
});

describe("la capsula del tempo", () => {
  const capsule: Capsule = { id: "a", sealedAt: at("2026-12-28"), opens: "tooth", teeth: ["t1"], text: "Ciao", audio: null, openedOn: null };

  it("si apre al prossimo dente, non a uno caduto prima e scritto dopo", () => {
    expect(isCapsuleReady(capsule, [{ id: "t1", day: "2026-12-28" }], null, "2026-12-29")).toBe(false);
    expect(isCapsuleReady(capsule, [{ id: "t2", day: "2026-12-20" }], null, "2026-12-29")).toBe(false);
    expect(isCapsuleReady(capsule, [{ id: "t2", day: "2026-12-28" }], null, "2026-12-28")).toBe(true);
    expect(waitingCapsule([{ ...capsule, openedOn: "2026-12-29" }], [], null, "2026-12-30")).toBeNull();
  });

  it("o al prossimo compleanno, anche se quel giorno l'app resta chiusa", () => {
    const later = { ...capsule, opens: "birthday" as const };
    expect(isCapsuleReady(later, [], "12-28", "2026-12-28")).toBe(false);
    expect(isCapsuleReady(later, [], "12-28", "2027-12-27")).toBe(false);
    expect(isCapsuleReady(later, [], "12-28", "2027-12-28")).toBe(true);
    expect(isCapsuleReady(later, [], "03-10", "2027-04-02")).toBe(true);
    expect(isCapsuleReady(later, [], null, "2030-01-01")).toBe(false);
  });

  it("toglie ciò che non è un messaggio e tiene per prime quelle chiuse", () => {
    const audio = { audio: "AAAA", mimeType: "audio/mp4", seconds: 99 };
    const kept = normalizeCapsules([{ ...capsule, text: "riga\nseconda\u0007" }, { ...capsule, id: "b", text: "", audio }, { ...capsule, id: "c", text: " " }, { ...capsule, id: "d", text: "", audio: { ...audio, audio: "<svg>" } }]);
    expect(kept.map((item) => item.id)).toEqual(["a", "b"]);
    expect(kept[0].text).toBe("riga\nseconda");
    expect(kept[1].audio!.seconds).toBe(15);
    const many = Array.from({ length: 8 }, (_, index) => ({ ...capsule, id: `n${index}`, sealedAt: capsule.sealedAt + index, openedOn: index > 4 ? "2026-12-30" : null }));
    expect(normalizeCapsules(many).map((item) => item.id)).toEqual(["n0", "n1", "n2", "n3", "n4", "n7"]);
  });

  it("aperta su un telefono è aperta", () => {
    expect(mergeCapsules([capsule], [{ ...capsule, openedOn: "2026-12-30" }, { ...capsule, id: "b" }]).map((item) => item.openedOn)).toEqual(["2026-12-30", null]);
  });
});

describe("il mostro disegnato", () => {
  const monster = { image: "/9j/4AAQSkZJRg==", name: " Placcone\n ", day: "2026-12-28" };
  it("accetta solo una foto JPEG piccola", () => {
    expect(normalizeMonster(monster)).toEqual({ ...monster, name: "Placcone" });
    expect(monsterUri(normalizeMonster(monster)!)).toMatch(/^data:image\/jpeg;base64,\/9j\//);
    for (const image of ["", "PHN2Zz4=", `/9j/${"A".repeat(MAX_MONSTER_BASE64)}`, '/9j/"onerror=']) expect(normalizeMonster({ ...monster, image })).toBeNull();
    expect(normalizeMonster(null)).toBeNull();
  });
});

describe("i dati nuovi nel backup e su due telefoni", () => {
  const full: Partial<Extras> = {
    cures: [{ id: "c", what: "Gel", times: ["20:30"], start: "2026-12-28", days: 3, done: ["2026-12-28 20:30"] }],
    healthCard: { ...EMPTY_HEALTH_CARD, allergies: "lattice", inFirstAid: false },
    plaqueTests: [{ id: "p", day: "2026-12-10", teeth: [11] }],
    snackDiary: { start: "2026-12-10", snacks: [{ id: "s", day: "2026-12-10", moment: "night", kind: "water" }] },
    licence: { paste: "2026-12-10" },
    plushVisits: [{ id: "v", day: "2026-12-10", name: "Teo", kind: "bear", teeth: 4, findings: ["honey"], advice: ["hug"] }],
    commentator: "pirate", nightSky: true, backwardsOff: true, backwardsDays: ["2026-12-10"],
    capsules: [{ id: "k", sealedAt: 1_766_000_000_000, opens: "tooth", teeth: [], text: "Ciao", audio: { audio: "AAAA", mimeType: "audio/mp4", seconds: 3 }, openedOn: null }],
    monster: { image: "/9j/AAAA", name: "Placcone", day: "2026-12-10" },
  };
  it("tornano uguali dopo il salvataggio, e i dati di prima si aprono senza", () => {
    const saved = extras(full);
    for (const key of Object.keys(full) as (keyof Extras)[]) expect(saved[key], key).toEqual(full[key]);
    expect(normalizeExtras(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
    const { cures, healthCard, capsules, monster, ...before } = DEFAULT_EXTRAS;
    expect(normalizeExtras(before)).toMatchObject({ cures, healthCard, capsules, monster });
  });

  it("si uniscono senza perdere niente di chi arriva", () => {
    const merged = mergeExtras(DEFAULT_EXTRAS, extras(full));
    for (const key of ["cures", "plaqueTests", "snackDiary", "licence", "plushVisits", "backwardsDays", "capsules", "monster"] as const) expect(merged[key], key).toEqual(full[key]);
    expect(merged.healthCard.allergies).toBe("lattice");
    // The choices of this phone stay.
    expect(merged).toMatchObject({ commentator: null, nightSky: false, backwardsOff: false });
  });
});
