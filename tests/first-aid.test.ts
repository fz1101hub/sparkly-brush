import { describe, expect, it } from "vitest";

import { EMERGENCY_SIGNS, emergencyNumber, FIRST_AID_CARDS, phoneLink } from "@/lib/first-aid";
import { translate } from "@/lib/i18n";
import { SUPPORTED_LOCALES } from "@/lib/locale-types";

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

  it("il numero di emergenza c'è solo dove è certo", () => {
    expect(emergencyNumber("IT")).toBe("112");
    expect(emergencyNumber("GB")).toBe("112");
    expect(emergencyNumber("US")).toBe("911");
    for (const region of ["UA", "EG", "BR", "XX", "", null, undefined]) expect(emergencyNumber(region)).toBeNull();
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
