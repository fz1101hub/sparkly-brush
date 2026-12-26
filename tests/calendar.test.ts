import { describe, expect, it } from "vitest";

import { addMonths, dayAllowed, minuteChoices, monthAllowed, monthOf, monthWeeks } from "@/lib/calendar";

describe("calendario da toccare", () => {
  it("dispone i giorni del mese nelle settimane, dal primo giorno del telefono", () => {
    const monday = monthWeeks({ year: 2026, month: 11 }, 1);
    expect(monday[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(monday.at(-1)).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", null, null, null]);
    expect(monthWeeks({ year: 2026, month: 11 }, 0)[0].slice(0, 3)).toEqual([null, null, "2026-12-01"]);
    // February of a leap year, and a month whose first day opens the week.
    expect(monthWeeks({ year: 2028, month: 1 }, 1).flat().filter(Boolean)).toHaveLength(29);
    expect(monthWeeks({ year: 2027, month: 1 }, 1)).toHaveLength(4);
  });

  it("passa da un anno all'altro", () => {
    expect(addMonths({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(addMonths({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
    expect(addMonths({ year: 2026, month: 5 }, -12)).toEqual({ year: 2025, month: 5 });
    expect(monthOf("2026-10-27")).toEqual({ year: 2026, month: 9 });
  });

  it("ferma i giorni e i mesi fuori dai limiti", () => {
    const past = { max: "2026-12-26" };
    expect(dayAllowed("2026-12-26", past)).toBe(true);
    expect(dayAllowed("2026-12-27", past)).toBe(false);
    expect(monthAllowed({ year: 2026, month: 11 }, past)).toBe(true);
    expect(monthAllowed({ year: 2027, month: 0 }, past)).toBe(false);
    expect(monthAllowed({ year: 2026, month: 10 }, { min: "2026-12-26" })).toBe(false);
  });

  it("propone i minuti di cinque in cinque senza perdere quello salvato", () => {
    expect(minuteChoices(30)).toHaveLength(12);
    expect(minuteChoices(7)).toEqual([0, 5, 7, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  });
});
