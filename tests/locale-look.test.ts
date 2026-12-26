import { describe, expect, it } from "vitest";

import { recoverySheetHtml } from "@/lib/backup-lock-sheet";
import { formatDate, formatNumber, translate, translateDynamic, type TranslationKey } from "@/lib/i18n";
import { fontFor, readingDirection, titleSize } from "@/lib/locale-look";
import { normalizeLocale, SUPPORTED_LOCALES } from "@/lib/locale-types";
import { certificateHtml } from "@/lib/reports";
import { foldText, searchSettings } from "@/lib/settings-search";

describe("aspetto delle lingue", () => {
  it("l’arabo si legge da destra a sinistra, le altre lingue no", () => {
    expect(SUPPORTED_LOCALES.filter((locale) => readingDirection(locale) === "rtl")).toEqual(["ar"]);
    expect(SUPPORTED_LOCALES.filter((locale) => translate(locale, "print.direction") === "rtl")).toEqual(["ar"]);
  });

  it("usa solo caratteri che hanno le lettere della lingua", () => {
    expect(fontFor("it", "display", false)).toBe("BrushlingsDisplay");
    for (const locale of ["pl", "ro", "uk"] as const) expect(fontFor(locale, "display", false)).toBe("BrushlingsBlack");
    expect(fontFor("ro", "body", true)).toBe("BrushlingsLegible");
    expect(fontFor("uk", "body", true)).toBe("BrushlingsBody");
    expect(fontFor("ar", "display", true)).toBeNull();
  });

  it("rimpicciolisce solo i titoli con una parola più larga dello schermo", () => {
    expect(titleSize("Il tuo mondo", 155)).toBe(30);
    expect(titleSize("Налаштування", 155)).toBe(20);
    expect(titleSize("Налаштування", 235)).toBe(30);
    expect(titleSize("Zahnputzgeschichten", 155)).toBe(19);
  });

  it("riconosce la lingua del telefono", () => {
    expect(["ro-MD", "uk_UA", "ar-EG", "ar"].map(normalizeLocale)).toEqual(["ro", "uk", "ar", "ar"]);
  });

  it("in arabo scrive le cifre del manico e le date gregoriane", () => {
    expect(formatNumber("ar", 1234)).toMatch(/^1\D?234$/);
    const day = formatDate("ar", new Date(2026, 11, 26, 12), { day: "numeric", month: "long", year: "numeric" });
    expect(day).toContain("26");
    expect(day).toContain("2026");
    expect(day).toContain("ديسمبر");
  });

  it("stampa i fogli nel verso della lingua e il codice sempre da sinistra", () => {
    const t = (key: TranslationKey, params?: Record<string, string | number>) => translateDynamic("ar", key, params);
    expect(certificateHtml("days30", "Lea", "🫧", "26", t)).toContain('<html dir="rtl">');
    expect(recoverySheetHtml("0".repeat(24), "26", t)).toMatch(/<html dir="rtl">[\s\S]*<p dir="ltr"/);
    expect(certificateHtml("days30", "Lea", "🫧", "26", (key, params) => translateDynamic("it", key, params))).toContain('<html dir="ltr">');
  });

  it("cerca in arabo anche senza articolo e con le lettere scritte in un altro modo", () => {
    expect(foldText("إعداداتى")).toBe(foldText("اعداداتي"));
    const t = (key: TranslationKey) => (key === "holiday.title" ? "العطلة" : "x");
    expect(searchSettings("عطله", t, [{ id: "holiday", title: "holiday.title" } as never])).toHaveLength(1);
  });
});
