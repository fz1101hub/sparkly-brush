import { describe, expect, it } from "vitest";

import { addMonthsToDay, checkupSoon, expensesCsv, MAX_EXPENSES, nextCheckup, normalizeExpenses, parseAmount, visitToConfirm, yearTotals, type DentalExpense } from "@/lib/dental-plan";
import type { DentalRecord } from "@/lib/reports";

const visit = (day: string): DentalRecord => ({ id: `v-${day}`, kind: "visit", day, note: "" });
const expense = (id: string, day: string, cents: number, currency = "EUR"): DentalExpense => ({ id, day, cents, currency, note: "" });

describe("prossimo controllo", () => {
  it("aggiunge i mesi senza saltare alla fine del mese", () => {
    expect(addMonthsToDay("2026-12-27", 6)).toBe("2027-06-27");
    expect(addMonthsToDay("2026-08-31", 6)).toBe("2027-02-28");
    expect(addMonthsToDay("2027-08-31", 6)).toBe("2028-02-29");
    expect(addMonthsToDay("2026-10-31", 4)).toBe("2027-02-28");
    expect(addMonthsToDay("2026-01-15", 12)).toBe("2027-01-15");
  });

  it("si conta dall'ultima visita, solo se non ce n'è già una in programma", () => {
    const base = { checkupMonths: 6 as const, dentalRecords: [visit("2026-06-10"), visit("2026-01-10"), { ...visit("2026-11-01"), kind: "sealant" as DentalRecord["kind"] }], dentistVisit: null };
    expect(nextCheckup(base, "2026-12-27")).toBe("2026-12-10");
    expect(nextCheckup({ ...base, dentistVisit: { day: "2027-01-04" } }, "2026-12-27")).toBeNull();
    expect(nextCheckup({ ...base, checkupMonths: null }, "2026-12-27")).toBeNull();
    expect(nextCheckup({ ...base, dentalRecords: [] }, "2026-12-27")).toBeNull();
    // A visit written with a day to come has not taken place.
    expect(nextCheckup({ ...base, dentalRecords: [visit("2027-03-01")] }, "2026-12-27")).toBeNull();
  });

  it("avvisa un mese prima e chiede conferma il giorno dopo", () => {
    expect(checkupSoon("2027-01-26", "2026-12-27")).toBe(true);
    expect(checkupSoon("2027-01-27", "2026-12-27")).toBe(false);
    expect(checkupSoon("2026-10-01", "2026-12-27")).toBe(true);
    expect(checkupSoon(null, "2026-12-27")).toBe(false);
    expect(visitToConfirm({ day: "2026-12-27" }, "2026-12-27")).toBe(false);
    expect(visitToConfirm({ day: "2026-12-26" }, "2026-12-27")).toBe(true);
    expect(visitToConfirm(null, "2026-12-27")).toBe(false);
  });
});

describe("spese del dentista", () => {
  it("capisce gli importi come si scrivono nei diversi Paesi", () => {
    const amounts: [string, number][] = [
      ["45", 4500], ["45,5", 4550], ["45,50", 4550], ["45.50", 4550], [" € 45 ", 4500], ["45,50€", 4550], ["45 zł", 4500], ["120 lei", 12000],
      ["1.234,50", 123450], ["1,234.50", 123450], ["1 234,50", 123450], ["1’234.50", 123450], ["1.234", 123400], ["45,505", 4550500], ["1234", 123400], ["٤٥٫٥٠", 4550], ["0,99", 99],
    ];
    for (const [text, cents] of amounts) expect(parseAmount(text, "EUR"), text).toBe(cents);
    for (const wrong of ["", "abc", "0", "0,00", "-5", "45,5055", "4 5 a 6", "1.234.50", "12.34,5", "9999999999"]) expect(parseAmount(wrong, "EUR"), wrong).toBeNull();
    // A visit can cost millions, and where the currency has three decimals «12.500» is twelve and a half.
    expect(parseAmount("150000", "HUF")).toBe(15_000_000);
    expect(parseAmount("25.000.000", "LBP")).toBe(2_500_000_000);
    for (const [text, cents] of [["12.500", 1250], ["12,5", 1250], ["1,234.500", 123_450], ["1.234.500", 123_450_000], ["0.255", 26], ["40", 4000]] as const) expect(parseAmount(text, "KWD"), text).toBe(cents);
  });

  it("somma per anno di pagamento e valuta, senza errori di arrotondamento", () => {
    const list = [expense("a", "2025-12-31", 10), expense("b", "2026-01-01", 20), expense("c", "2026-05-01", 4550), expense("d", "2026-05-02", 1000, "PLN")];
    expect(yearTotals(list)).toEqual([
      { year: "2026", currency: "EUR", cents: 4570 },
      { year: "2026", currency: "PLN", cents: 1000 },
      { year: "2025", currency: "EUR", cents: 10 },
    ]);
    expect(yearTotals([])).toEqual([]);
  });

  it("scarta le spese inventate e tiene il massimo", () => {
    expect(normalizeExpenses("x")).toEqual([]);
    expect(normalizeExpenses([null, { id: "a", day: "2026-02-30", cents: 1, currency: "EUR" }, { ...expense("b", "2026-02-01", 1.5) }, expense("c", "2026-02-01", 100, "euro"), expense("d", "2026-02-01", -1)])).toEqual([]);
    expect(normalizeExpenses(Array.from({ length: 300 }, (_, index) => expense(`e${index}`, "2026-02-01", 100)))).toHaveLength(MAX_EXPENSES);
    const [clean] = normalizeExpenses([{ ...expense("f", "2026-02-01", 100), note: "  visita\n e  igiene " }]);
    expect(clean.note).toBe("visita e igiene");
  });

  it("il foglio di calcolo ha una riga per spesa e nessuna formula", () => {
    const csv = expensesCsv([{ ...expense("b", "2026-05-01", 4550), child: "Luca", note: "=HYPERLINK(1)" }, { ...expense("a", "2026-01-01", 1000), child: "Emma" }], ["Giorno", "Bambino", "Importo", "Valuta", "Nota"]);
    const lines = csv.replace("\ufeff", "").trim().split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain("2026-01-01");
    expect(lines[2]).toContain("45.50");
    expect(lines[2]).not.toMatch(/,"?=HYPERLINK/);
  });
});
