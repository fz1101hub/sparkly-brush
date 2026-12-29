import { describe, expect, it } from "vitest";

import { SUPPORTED_LOCALES } from "@/lib/locale-types";
import { foldText, searchSettings, SETTINGS_INDEX } from "@/lib/settings-search";
import { translate, type TranslationKey } from "@/lib/i18n";

const titleOf = (locale: (typeof SUPPORTED_LOCALES)[number], key: TranslationKey) => (translate as (locale: string, key: string) => string)(locale, key);
const found = (query: string, locale: (typeof SUPPORTED_LOCALES)[number] = "it") =>
  searchSettings(query, (key) => titleOf(locale, key)).map((entry) => entry.id);

describe("cerca nelle impostazioni", () => {
  it("trova il posto con una parola qualunque, anche a metà o senza accento", () => {
    expect(found("vacanza")[0]).toBe("holiday");
    expect(found("PIN")[0]).toBe("parentLock");
    expect(found("papa")).toContain("grownUps");
    expect(found("notif")).toEqual(["reminders"]);
    expect(found("tre mesi")).toContain("manualBrush");
    expect(found("sangue")).toEqual(["discomfort", "firstAid"]);
    expect(found("ciuccio")[0]).toBe("habit");
    expect(found("fattura")).toEqual(["expenses"]);
    expect(found("collutorio")).toContain("cure");
    expect(found("allergia")[0]).toBe("health");
    expect(found("whatsapp")).toEqual(["dayShare"]);
    expect(found("pirata")).toEqual(["modes"]);
    expect(found("peluche")).toEqual(["plush"]);
    expect(found("indizi")).toEqual(["hunt"]);
    expect(found("indovinello")).toEqual(["riddle"]);
    expect([...found("cugino")].sort()).toEqual(["guest", "visits"]);
    expect(found("marionette")).toEqual(["theatre"]);
    expect(found("  ")).toEqual([]);
    expect(found("astronave")).toEqual([]);
  });

  it("mette prima i titoli", () => {
    // «spazzolino» is the title of the toothbrush page and a word of others.
    expect(found("spazzolino").slice(0, 2)).toEqual(expect.arrayContaining(["device", "manualBrush"]));
  });

  it("trova ogni voce con il suo titolo in ogni lingua", () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const entry of SETTINGS_INDEX) expect(found(titleOf(locale, entry.title), locale), `${locale} ${entry.id}`).toContain(entry.id);
    }
    expect(found("Urlaub", "de")[0]).toBe("holiday");
    expect(found("wakacje", "pl")).toContain("holiday");
  });

  it("non distingue maiuscole, accenti e lettere speciali", () => {
    expect(foldText("PAPÀ")).toBe("papa");
    expect(foldText("Łóżko")).toBe("lozko");
    expect(foldText("Sœur")).toBe("soeur");
  });
});
