import { describe, expect, it } from "vitest";

import { cleanLine, MAX_QUESTIONS, normalizeDiscomforts, normalizeQuestions, openQuestions } from "@/lib/dental-notes";
import { normalizeExtras } from "@/lib/extras";
import { translate } from "@/lib/i18n";
import { dentistReport, dentistReportHtml } from "@/lib/reports";

describe("fastidi, domande e spazzolino manuale", () => {
  it("tiene solo le note valide, in ordine di giorno", () => {
    expect(normalizeDiscomforts([
      { id: "b", kind: "ulcer", day: "2026-12-20", note: "  labbro\n sotto " },
      { id: "a", kind: "toothache", day: "2026-12-01", note: 3 },
      { id: "c", kind: "cancer", day: "2026-12-01" },
      { id: "d", kind: "gums", day: "2026-02-30" },
      { kind: "gums", day: "2026-12-01" },
      null,
    ])).toEqual([
      { id: "a", kind: "toothache", day: "2026-12-01", note: "" },
      { id: "b", kind: "ulcer", day: "2026-12-20", note: "labbro sotto" },
    ]);
    expect(normalizeDiscomforts("x")).toEqual([]);
  });

  it("tiene le domande scritte, una volta ciascuna e fino al limite", () => {
    const many = Array.from({ length: MAX_QUESTIONS + 5 }, (_, index) => ({ id: `q${index}`, text: `Domanda ${index}` }));
    expect(normalizeQuestions(many)).toHaveLength(MAX_QUESTIONS);
    const two = normalizeQuestions([{ id: "1", text: "Sigillature?", asked: true }, { id: "2", text: "Fluoro?" }, { id: "3", text: "   " }]);
    expect(two).toHaveLength(2);
    expect(openQuestions(two).map((question) => question.text)).toEqual(["Fluoro?"]);
    expect(cleanLine("a\u0000b\tc", 10)).toBe("a b c");
  });

  it("resta nei dati del bambino e quindi nel backup", () => {
    const saved = normalizeExtras({ manualBrushOn: "2026-10-01", discomforts: [{ id: "a", kind: "gums", day: "2026-12-01", note: "" }], dentistQuestions: [{ id: "1", text: "Fluoro?", asked: false }] });
    expect(saved.manualBrushOn).toBe("2026-10-01");
    expect(normalizeExtras(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
    expect(normalizeExtras({}).manualBrushOn).toBeNull();
  });

  it("entra nel rapporto senza diventare codice e senza diagnosi", () => {
    const t = (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) => (translate as (l: string, k: string, p?: object) => string)("it", key, params);
    const now = new Date(2026, 11, 26, 12).getTime();
    const options = { childName: "Mia", clinic: { name: "", address: "", phone: "" }, months: [], records: [], t, formatDate: (at: number) => new Date(at).toLocaleDateString("it-IT"), formatMonth: (month: string) => month };
    const html = dentistReportHtml(dentistReport([], now, 30), {
      ...options,
      discomforts: [{ id: "a", kind: "toothache", day: "2026-12-01", note: "<b>destra</b>" }],
      questions: [{ id: "1", text: "Sigillature & fluoro?", asked: false }],
    });
    expect(html).toContain("Mal di denti");
    expect(html).toContain("&lt;b&gt;destra&lt;/b&gt;");
    expect(html).toContain("<li>Sigillature &amp; fluoro?</li>");
    expect(html).toContain("senza valore di diagnosi");
    expect(dentistReportHtml(dentistReport([], now, 30), options)).not.toContain("Diario dei fastidi");
  });
});
