import { describe, expect, it } from "vitest";

import { ar } from "@/locales/ar";
import { de } from "@/locales/de";
import { en } from "@/locales/en";
import { es } from "@/locales/es";
import { fr } from "@/locales/fr";
import { nl } from "@/locales/nl";
import { pl } from "@/locales/pl";
import { pt } from "@/locales/pt";
import { ro } from "@/locales/ro";
import { uk } from "@/locales/uk";
import { it as itCatalog } from "@/locales/it";
import { PLURAL_FORMS, pluralCategory, translateDynamic } from "@/lib/i18n";
import { SUPPORTED_LOCALES, type SupportedLocale } from "@/lib/locale-types";

const catalogs = { it: itCatalog, en, de, fr, es, pt, nl, pl, ro, uk, ar } as const;
const EVOLUTION_TITLE_KEYS = Object.keys(itCatalog).filter((key) =>
  /^game\.brushling\..+\.evolution\.\d+\.title$/.test(key),
) as (keyof typeof itCatalog)[];

/** Names used by `{name}` and by plural blocks `{name|one|other}`: languages may need a different
 * number of plural blocks (verbs agree in some languages only), so the names are compared as a set. */
function placeholders(value: string): string[] {
  return [...new Set([...value.matchAll(/\{([a-zA-Z0-9_]+)(?:\|[^{}]*)?\}/g)].map((match) => match[1]))]
    .sort();
}

describe("translation catalogs", () => {
  const sourceKeys = Object.keys(itCatalog).sort();

  it("controlla ogni lingua dell’app", () => {
    expect(Object.keys(catalogs)).toEqual([...SUPPORTED_LOCALES]);
  });

  it("preserva almeno le 874 chiavi localizzate del candidato", () => {
    expect(sourceKeys.length).toBeGreaterThanOrEqual(874);
  });

  it.each(Object.entries(catalogs))(
    "%s ha tutte e sole le chiavi italiane",
    (_locale, catalog) => {
      expect(Object.keys(catalog).sort()).toEqual(sourceKeys);
    },
  );

  it.each(Object.entries(catalogs))(
    "%s usa blocchi plurali ben formati, con tutte le forme della lingua",
    (locale, catalog) => {
      const malformed = Object.entries(catalog).filter(([, value]) =>
        [...value.matchAll(/\{[a-zA-Z0-9_]+\|([^{}]*)\}/g)].some((match) => {
          const forms = match[1].split("|");
          return forms.length !== PLURAL_FORMS[locale as SupportedLocale].length || forms.some((form) => form.trim().length === 0);
        }));
      expect(malformed).toEqual([]);
    },
  );

  it.each(Object.entries(catalogs))(
    "%s non contiene caratteri invisibili",
    (_locale, catalog) => {
      expect(
        Object.entries(catalog).filter(([, value]) => /[\u200B-\u200F\u2060\u2066-\u2069\uFEFF]/.test(value)),
      ).toEqual([]);
    },
  );

  it("usa un solo termine tedesco per il manico e cita i pulsanti con il loro nome reale", () => {
    expect(Object.values(de).filter((value) => value.includes("Handstück"))).toEqual([]);
    expect(de["brush.client.resetDetected"]).toContain(`„${de["device.forgetResetLabel"]}“`);
  });

  it.each(Object.entries(catalogs))(
    "%s non contiene traduzioni vuote",
    (_locale, catalog) => {
      expect(
        Object.entries(catalog).filter(
          ([, value]) => value.trim().length === 0,
        ),
      ).toEqual([]);
    },
  );

  for (const [locale, catalog] of Object.entries(catalogs)) {
    it(`${locale} preserva tutti i placeholder`, () => {
      const mismatches = sourceKeys.filter(
        (key) =>
          JSON.stringify(
            placeholders(itCatalog[key as keyof typeof itCatalog]),
          ) !==
          JSON.stringify(
            placeholders(catalog[key as keyof typeof catalog] as string),
          ),
      );
      expect(mismatches).toEqual([]);
    });
  }

  it("scrive ogni lingua con il suo alfabeto e la sua punteggiatura", () => {
    const wrong = (catalog: Record<string, string>, pattern: RegExp) => Object.entries(catalog).filter(([, value]) => pattern.test(value));
    expect(wrong(ro, /[şţŞŢ]/)).toEqual([]);
    expect(wrong(uk, /[ыэъёЫЭЪЁ]/)).toEqual([]);
    expect(wrong(ar, /[,;?]/)).toEqual([]);
    for (const [catalog, script] of [[uk, /\p{Script=Cyrillic}/u], [ar, /\p{Script=Arabic}/u]] as const) {
      // Without the names that stay the same (Philips, PIN, Bloopi…), a text left in Latin letters was forgotten.
      const latin = Object.entries(catalog as Record<string, string>).filter(([key, value]) => !script.test(value) && value.replace(/\{[^{}]*\}/g, "").length > 14 && !key.startsWith("language."));
      expect(latin.map(([key]) => key)).toEqual([]);
    }
  });

  it.each(Object.entries({ en, de, fr, es, ro, uk, ar }))(
    "%s localizza tutti i titoli evolutivi",
    (_locale, catalog) => {
      expect(EVOLUTION_TITLE_KEYS).toHaveLength(11);
      EVOLUTION_TITLE_KEYS.forEach((key) => {
        expect(catalog[key]).not.toBe(itCatalog[key]);
      });
    },
  );
});

describe("plurali", () => {
  it("sceglie singolare e plurale secondo la lingua, anche con numeri già formattati", () => {
    expect(translateDynamic("it", "game.habitat.walletValue", { coins: "1" })).toBe("1 moneta sorriso");
    expect(translateDynamic("it", "game.habitat.walletValue", { coins: "0" })).toBe("0 monete sorriso");
    expect(translateDynamic("it", "game.habitat.needMoreCoins", { coins: 1 })).toBe("Serve 1 moneta sorriso in più.");
    expect(translateDynamic("en", "brush.log.sessionsSynced", { count: 1 })).toBe("1 session synchronized");
    expect(translateDynamic("de", "game.collection.habitatSummary", { items: "1", coins: "1.234" }))
      .toBe("1 Gegenstand · 1.234 Münzen zum Ausgeben");
    // French uses the singular for 0 and 1.
    expect(translateDynamic("fr", "game.explore.sessionCount", { count: 0 })).toBe("0 séance");
    expect(translateDynamic("fr", "game.explore.sessionCount", { count: "2" })).toBe("2 séances");
    expect(translateDynamic("es", "game.explore.sessionsUntilZone", { sessions: 1, zone: "Isla" }))
      .toBe("Falta 1 sesión completa para alcanzar Isla.");
  });

  it("segue le regole di rumeno, ucraino e arabo", () => {
    const categories = (locale: SupportedLocale, counts: number[]) => counts.map((count) => pluralCategory(locale, count));
    expect(categories("ro", [0, 1, 2, 19, 20, 21, 100, 101, 119, 120])).toEqual(["few", "one", "few", "few", "other", "other", "other", "few", "few", "other"]);
    expect(categories("uk", [0, 1, 2, 5, 11, 12, 21, 24, 25, 111, 121])).toEqual(["many", "one", "few", "many", "many", "many", "one", "few", "many", "many", "one"]);
    expect(categories("ar", [0, 1, 2, 3, 10, 11, 99, 100, 102, 103])).toEqual(["other", "one", "two", "few", "few", "other", "other", "other", "other", "few"]);
    expect(pluralCategory("ro", "1.234")).toBe("other");
    expect(pluralCategory("uk", "1 001")).toBe("one");
    expect(translateDynamic("ro", "brush.log.sessionsSynced", { count: 20 })).toContain("20 de ");
  });

  it("mantiene i segnaposto senza valore", () => {
    expect(translateDynamic("it", "game.habitat.walletValue", {})).toBe("{coins} {coins|moneta sorriso|monete sorriso}");
  });
});
