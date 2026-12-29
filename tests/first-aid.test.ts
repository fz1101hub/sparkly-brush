import { beforeEach, describe, expect, it, vi } from "vitest";

const phone = vi.hoisted(() => ({ zone: "Europe/Rome" as string | null, currency: "EUR" as string | null }));
vi.mock("expo-localization", () => ({
  getCalendars: () => [{ timeZone: phone.zone }],
  // An Android phone set to «English (United States)»: this says where the language is from.
  getLocales: () => [{ regionCode: "US", currencyCode: phone.currency }],
}));

import { EMERGENCY_SIGNS, FIRST_AID_CARDS, leftToRight, phoneLink, phoneNumber } from "@/lib/first-aid";
import { translate } from "@/lib/i18n";
import { SUPPORTED_LOCALES } from "@/lib/locale-types";
import { emergencyNumber, phoneCurrency, phoneEmergencyNumber } from "@/lib/phone-region";

const text = translate as (locale: string, key: string) => string;

describe("pronto soccorso dei denti", () => {
  it("compone il numero come lo scrive la gente", () => {
    expect(phoneLink("+39 02 1234-567")).toBe("tel:+39021234567");
    expect(phoneLink("(02) 12.34.56")).toBe("tel:02123456");
    expect(phoneLink("tel. 116 117")).toBe("tel:116117");
    expect(phoneLink("٠١٢٣٤٥")).toBe("tel:012345");
    expect(phoneLink("0212345#3")).toBe("tel:0212345%233");
    expect(phoneLink("0039+02")).toBe("tel:003902");
    for (const none of ["", "  ", "dottor Rossi", "12"]) expect(phoneLink(none), none).toBeNull();
  });

  it("di un testo con altro dentro chiama solo il primo numero", () => {
    const dial = (written: string) => phoneNumber(written)?.dial;
    for (const written of ["Tel. +39 02 1234567", "(+39) 02 1234567", "\u202a+39 02 1234567\u202c", "\u200e+39\u00a002\u00a01234567", "+39 (0)2 1234567", "+39 02 1234567 / 333 1234567", "+39 02 1234567 int. 12"]) {
      expect(dial(written), written).toBe("+39021234567");
    }
    expect(dial("+44 (0)20 7946 0000")).toBe("+442079460000");
    expect(dial("0049 (0)30 123456")).toBe("004930123456");
    for (const written of ["02 123456 / 333 1234567", "02 123456/333 1234567", "02 123456 - 333 1234567", "02 123456 (333 1234567)", "02 123456 +39 333 1234567", "02 123456, 333 1234567", "02 123456 o 333 1234567"]) {
      expect(phoneNumber(written), written).toEqual({ shown: "02 123456", dial: "02123456" });
    }
    // Here the bar and the dash are inside the number.
    expect(dial("030/123456")).toBe("030123456");
    expect(dial("+49 30 / 123456")).toBe("+4930123456");
    expect(dial("0532 - 123456")).toBe("0532123456");
    // Two numbers with nothing in between: better none than a wrong one.
    expect(phoneNumber("02 1234567 333 1234567")).toBeNull();
    for (const written of ["02 123456 / 333 1234567", "+44 (0)20 7946 0000"]) expect(phoneLink(phoneNumber(written)!.shown)).toBe(phoneLink(written));
    expect(leftToRight("116 117")).toBe("\u2066116 117\u2069");
  });

  describe("il Paese", () => {
    beforeEach(() => {
      phone.zone = "Europe/Rome";
      phone.currency = "USD";
    });

    it("conta dove si trova il telefono, non la sua lingua", () => {
      expect(phoneEmergencyNumber()).toBe("112");
      expect(phoneCurrency()).toBe("EUR");
      phone.zone = "America/New_York";
      expect(phoneEmergencyNumber()).toBe("911");
      phone.zone = "Europe/London";
      expect(phoneCurrency()).toBe("GBP");
    });

    it("il numero di emergenza c'è solo dove è certo", () => {
      expect(emergencyNumber("America/Toronto")).toBe("911");
      for (const zone of ["Europe/Kyiv", "Africa/Cairo", "America/Sao_Paulo", "Asia/Tokyo", "UTC", "", null, undefined]) expect(emergencyNumber(zone), String(zone)).toBeNull();
      // Elsewhere the currency is the phone's.
      phone.zone = "Africa/Cairo";
      phone.currency = "EGP";
      expect(phoneCurrency()).toBe("EGP");
      phone.currency = null;
      expect(phoneCurrency()).toBe("EUR");
    });
  });

  it("ogni passo e ogni segnale hanno il loro testo, in ogni lingua", () => {
    for (const locale of SUPPORTED_LOCALES) {
      const keys = [
        ...EMERGENCY_SIGNS.map((sign) => `firstAid.sign.${sign}`),
        ...FIRST_AID_CARDS.flatMap(({ id, steps }) => [`firstAid.card.${id}`, ...Array.from({ length: steps }, (_, index) => `firstAid.${id}.${index + 1}`)]),
      ];
      const texts = keys.map((key) => text(locale, key));
      expect(texts.filter((value, index) => !value || value === keys[index]), locale).toEqual([]);
      expect(new Set(texts).size, locale).toBe(texts.length);
      for (const { id, steps } of FIRST_AID_CARDS) expect(text(locale, `firstAid.${id}.${steps + 1}`), `${locale} ${id}`).toBe(`firstAid.${id}.${steps + 1}`);
    }
  });

  it("un dente da latte non si rimette, uno definitivo sì: le due schede restano diverse", () => {
    expect(text("it", "firstAid.babyOut.1")).toMatch(/^Non rimettere/);
    expect(text("it", "firstAid.permanentOut.3")).toMatch(/rimettilo subito/);
    // The numbers doctors check are the same in every language.
    for (const locale of SUPPORTED_LOCALES) {
      const digits = (key: string) => (text(locale, key).match(/\d+/g) ?? []).join(" ");
      expect(digits("firstAid.lip.1"), locale).toBe("10");
      expect(digits("firstAid.lip.3"), locale).toBe("15 2");
      expect(digits("firstAid.babyOut.2"), locale).toBe("10");
      expect(digits("firstAid.unsure"), locale).toBe("6");
      expect(digits("habit.advice"), locale).toBe("3");
    }
  });
});
