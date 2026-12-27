import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ platform: { OS: "ios" }, create: vi.fn(async (_event: Record<string, unknown>) => ({ action: "done" })) }));
vi.mock("react-native", () => ({ Platform: mocks.platform }));
vi.mock("expo-calendar/legacy", () => ({ createEventInCalendarAsync: mocks.create }));

import { openInCalendar } from "@/lib/phone-calendar.native";
import { visitEvent } from "@/lib/visit-event";

const clinic = { name: "", address: "", phone: "" };
const visit = (time?: string) => visitEvent({ day: "2027-01-10", noticeDays: 3, ...(time ? { time } : {}) }, clinic, "Dentista: Emma");

describe("la visita nel calendario del telefono", () => {
  beforeEach(() => mocks.create.mockClear());

  it("tutto il giorno: su Android in tempo universale, su iPhone nell'ora di qui", async () => {
    mocks.platform.OS = "android";
    expect(await openInCalendar(visit())).toBe(true);
    expect(mocks.create.mock.calls[0][0]).toMatchObject({ allDay: true, startDate: new Date("2027-01-10T12:00:00Z"), endDate: new Date("2027-01-10T13:00:00Z") });
    mocks.platform.OS = "ios";
    await openInCalendar(visit());
    expect(mocks.create.mock.calls[1][0]).toMatchObject({ allDay: true, startDate: new Date(2027, 0, 10, 12) });
  });

  it("con l'orario è la stessa ora su tutti e due", async () => {
    for (const OS of ["android", "ios"]) {
      mocks.platform.OS = OS;
      await openInCalendar(visit("16:30"));
      expect(mocks.create.mock.lastCall![0]).toMatchObject({ allDay: false, startDate: new Date(2027, 0, 10, 16, 30), endDate: new Date(2027, 0, 10, 17, 30) });
    }
  });

  it("dice quando il modulo non si apre", async () => {
    mocks.create.mockRejectedValueOnce(new Error("no calendar"));
    expect(await openInCalendar(visit())).toBe(false);
  });
});
