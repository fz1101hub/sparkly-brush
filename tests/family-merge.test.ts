import { describe, expect, it } from "vitest";

import { DEFAULT_EXTRAS, type Extras } from "@/lib/extras";
import type { FamilyBackupFile } from "@/lib/family-backup-format";
import { changeMergePlan, familyRoom, joinGrownUps, mergeExtras, mergePlanProblem, mergeVillage, suggestMergePlan } from "@/lib/family-merge";
import { historyOf, normalizeGrownUps, withBrushing, withGrownUp } from "@/lib/grown-ups";
import { DEFAULT_VILLAGE } from "@/lib/village";

const child = (id: string, name: string) => ({ id, name, createdAt: 1 });
const file = (...children: [string, string][]): FamilyBackupFile => ({
  format: "brushlings-family", version: 1, createdAt: 0,
  profiles: children.map(([id, name]) => child(id, name)),
  children: children.map(([profileId, name]) => ({ profileId, name, sessionCount: 1, database: "AAAA" })),
});

describe("chi è chi nei due telefoni", () => {
  it("il nome conta più del posto: il primo bambino di ogni telefono si chiama «primary»", () => {
    const plan = suggestMergePlan([child("primary", "Emma"), child("child-a", "Luca")], file(["primary", "luca "], ["child-b", "Emma"]));
    expect(plan).toEqual({ primary: { kind: "merge", into: "child-a" }, "child-b": { kind: "merge", into: "primary" } });
  });

  it("riconosce lo stesso bambino rinominato e due figli unici; gli altri sono nuovi", () => {
    expect(suggestMergePlan([child("primary", "Emma"), child("child-a", "Luca")], file(["child-a", "Lucone"]))).toEqual({ "child-a": { kind: "merge", into: "child-a" } });
    expect(suggestMergePlan([child("primary", "Bimbo")], file(["primary", "Emma"]))).toEqual({ primary: { kind: "merge", into: "primary" } });
    expect(suggestMergePlan([child("primary", "Emma")], file(["primary", "Emma"], ["child-z", "Zoe"]))["child-z"]).toEqual({ kind: "add" });
  });

  it("scegliere lo stesso bambino per un altro libera il primo", () => {
    const plan = suggestMergePlan([child("primary", "Emma")], file(["primary", "Emma"], ["child-z", "Zoe"]));
    expect(changeMergePlan(plan, "child-z", { kind: "merge", into: "primary" })).toEqual({ primary: { kind: "skip" }, "child-z": { kind: "merge", into: "primary" } });
  });

  it("dice che cosa impedisce l'unione", () => {
    const eight = Array.from({ length: 8 }, (_, index) => child(`child-${index}`, `Bimbo ${index}`));
    const one = file(["child-z", "Zoe"]);
    expect(suggestMergePlan(eight, one)).toEqual({ "child-z": { kind: "skip" } });
    expect(mergePlanProblem({ "child-z": { kind: "add" } }, eight, one)).toBe("full");
    expect(mergePlanProblem({ "child-z": { kind: "skip" } }, eight, one)).toBe("empty");
    expect(mergePlanProblem({ "child-z": { kind: "add" } }, [child("primary", "ZOE")], one)).toBe("name");
    expect(mergePlanProblem({ "child-z": { kind: "add" } }, [child("primary", "Emma")], one)).toBeNull();
  });
});

describe("che cosa si unisce", () => {
  it("si aggiungono giorni, note e denti; le scelte di questo telefono restano", () => {
    const mine: Extras = { ...DEFAULT_EXTRAS, sessionSeconds: 90, brushedDays: ["2026-12-01", "2026-12-02"], creatureNames: { bloopi: "Blu" }, headChangedOn: "2026-10-01", dentistVisit: { day: "2026-12-20", noticeDays: 1 } };
    const theirs: Extras = { ...DEFAULT_EXTRAS, sessionSeconds: 60, brushedDays: ["2026-12-02", "2026-12-03"], creatureNames: { bloopi: "Verde", fluffo: "Nuvola" } as Extras["creatureNames"], headChangedOn: "2026-12-10", babysitterNote: "allergia", dentistVisit: null };
    const merged = mergeExtras(mine, theirs);
    expect(merged.sessionSeconds).toBe(90);
    expect(merged.brushedDays).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"]);
    expect(merged.creatureNames).toEqual({ bloopi: "Blu", fluffo: "Nuvola" });
    expect(merged.headChangedOn).toBe("2026-12-10");
    expect(merged.babysitterNote).toBe("allergia");
    expect(merged.dentistVisit?.day).toBe("2026-12-20");
    expect(mergeExtras(merged, theirs)).toEqual(merged);
  });

  it("spese, numeri, controllo, calendario e compleanno: niente va perso e niente raddoppia", () => {
    const spent = (id: string, cents: number) => ({ id, day: "2026-05-01", cents, currency: "EUR", note: "" });
    const mine: Extras = { ...DEFAULT_EXTRAS, dentalExpenses: [spent("a", 4500)], doctorPhone: "", checkupMonths: 6, album: { ...DEFAULT_EXTRAS.album, birthdays: ["2025"] } };
    const theirs: Extras = {
      ...DEFAULT_EXTRAS, dentalExpenses: [spent("a", 4500), spent("b", 9000)], doctorPhone: "116117", checkupMonths: 12, birthday: "12-27",
      habit: { kind: "thumb", stage: "night", startedOn: "2026-12-01", days: [], doneOn: null }, album: { ...DEFAULT_EXTRAS.album, birthdays: ["2025", "2026"] },
    };
    const merged = mergeExtras(mine, theirs);
    expect(merged.dentalExpenses.map((item) => item.id)).toEqual(["a", "b"]);
    expect(merged.doctorPhone).toBe("116117");
    expect(merged.checkupMonths).toBe(6);
    expect(merged.birthday).toBe("12-27");
    expect(merged.habit?.stage).toBe("night");
    expect(merged.album.birthdays).toEqual(["2025", "2026"]);
    expect(mergeExtras(merged, theirs)).toEqual(merged);
  });

  it("il telefono del dentista resta anche senza il nome dello studio, e due studi diversi non si mescolano", () => {
    const clinic = (name: string, phone: string, address = "") => ({ name, address, phone });
    const join = (mine: Extras["clinic"], theirs: Extras["clinic"]) => mergeExtras({ ...DEFAULT_EXTRAS, clinic: mine }, { ...DEFAULT_EXTRAS, clinic: theirs }).clinic;
    expect(join(clinic("", "02 123456"), clinic("", ""))).toEqual(clinic("", "02 123456"));
    expect(join(clinic("", "02 123456"), clinic("Studio Rossi", "", "Via Roma 1"))).toEqual(clinic("Studio Rossi", "02 123456", "Via Roma 1"));
    expect(join(clinic("Studio Rossi", ""), clinic("studio rossi", "02 123456"))).toEqual(clinic("Studio Rossi", "02 123456"));
    expect(join(clinic("Studio Rossi", ""), clinic("Studio Verdi", "333 123456"))).toEqual(clinic("Studio Rossi", ""));
  });

  it("l'orario scritto solo sull'altro telefono arriva alla stessa visita, con il preavviso di qui", () => {
    const visit = (day: string, noticeDays: 1 | 3, time?: string) => ({ ...DEFAULT_EXTRAS, dentistVisit: { day, noticeDays, ...(time ? { time } : {}) } });
    expect(mergeExtras(visit("2027-01-10", 1), visit("2027-01-10", 3, "16:30")).dentistVisit).toEqual({ day: "2027-01-10", noticeDays: 1, time: "16:30" });
    expect(mergeExtras(visit("2027-01-10", 1, "09:00"), visit("2027-01-10", 3, "16:30")).dentistVisit).toEqual({ day: "2027-01-10", noticeDays: 1, time: "09:00" });
    expect(mergeExtras(visit("2027-01-10", 1), visit("2027-01-09", 3, "16:30")).dentistVisit).toEqual({ day: "2027-01-10", noticeDays: 1 });
  });

  it("la visita già confermata non torna da confermare e nel libretto resta una sola", () => {
    const visit = (id: string, note = "", day = "2026-01-10") => ({ id, kind: "visit" as const, day, note });
    const planned = { day: "2026-01-10", noticeDays: 1 } as Extras["dentistVisit"];
    const confirmed: Extras = { ...DEFAULT_EXTRAS, dentalRecords: [visit("mamma")], dentistVisit: null };
    for (const [mine, theirs] of [[confirmed, { ...DEFAULT_EXTRAS, dentistVisit: planned }], [{ ...DEFAULT_EXTRAS, dentistVisit: planned }, confirmed]] as const) {
      const merged = mergeExtras(mine, theirs);
      expect(merged.dentistVisit).toBeNull();
      expect(merged.dentalRecords).toEqual([visit("mamma")]);
    }
    const both = mergeExtras(confirmed, { ...DEFAULT_EXTRAS, dentalRecords: [visit("papà", "tutto bene"), visit("vecchia", "", "2025-06-01")] });
    expect(both.dentalRecords).toEqual([visit("mamma", "tutto bene"), visit("vecchia", "", "2025-06-01")]);
    // Two different notes are both kept, once.
    const other = { ...DEFAULT_EXTRAS, dentalRecords: [visit("nonna", "una carie")] };
    expect(mergeExtras(mergeExtras(both, other), other).dentalRecords.map((record) => record.id)).toEqual(["mamma", "vecchia", "nonna"]);
  });

  it("dice prima che cosa non ci sta, contando solo quello che qui manca", () => {
    const story = (id: string) => ({ id, title: id, hero: "bloopi" as const, locale: "it" as const, pages: ["testo"] });
    const list = (from: number, count: number) => ({ version: 1 as const, stories: Array.from({ length: count }, (_, index) => story(`s${from + index}`)) });
    const mine = { quiz: { version: 1 as const, questions: [] }, stories: list(0, 15), voices: { version: 1 as const, readings: [] } };
    expect(familyRoom(mine, { familyStories: list(14, 11) })).toEqual({ quiz: null, stories: { count: 10, room: 5 }, voices: null });
    expect(familyRoom(mine, { familyStories: list(10, 10) }).stories).toBeNull();
    expect(familyRoom(mine, {})).toEqual({ quiz: null, stories: null, voices: null });
  });

  it("la domanda già fatta al dentista su un telefono è fatta anche sull'altro", () => {
    const question = { id: "q1", text: "Quando il primo controllo?", createdAt: 1, asked: false } as unknown as Extras["dentistQuestions"][number];
    const merged = mergeExtras({ ...DEFAULT_EXTRAS, dentistQuestions: [question] }, { ...DEFAULT_EXTRAS, dentistQuestions: [{ ...question, asked: true }] });
    expect(merged.dentistQuestions).toEqual([{ ...question, asked: true }]);
  });

  it("il villaggio somma le scoperte e non l'energia", () => {
    const merged = mergeVillage({ ...DEFAULT_VILLAGE, bestFind: 3, bubbles: ["2026-12-01"] }, { ...DEFAULT_VILLAGE, bestFind: 5, bubbles: ["2026-12-01", "2026-12-02"], visits: 9 });
    expect(merged.bestFind).toBe(5);
    expect(merged.bubbles).toEqual(["2026-12-01", "2026-12-02"]);
    expect(merged.visits).toBe(9);
  });

  it("la stessa mamma aggiunta sui due telefoni è una persona sola", () => {
    const at = new Date(2026, 11, 20, 8).getTime();
    const mum = (startedAt: number) => {
      const next = withGrownUp(normalizeGrownUps(null), "Mamma", startedAt)!;
      return withBrushing(next, next.people[0].id, startedAt, 120);
    };
    const mine = mum(at);
    const theirs = mum(at + 12 * 3_600_000);
    const joined = joinGrownUps(mine, theirs);
    expect(joined.people.map((person) => person.name)).toEqual(["Mamma"]);
    expect(historyOf(joined, mine.people[0].id)).toHaveLength(2);
    expect(joinGrownUps(joined, theirs).sessions).toHaveLength(2);
  });
});
