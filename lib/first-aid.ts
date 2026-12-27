import type { IconName } from "@/components/app-icon";

/**
 * «Pronto soccorso dei denti»: what to do in the first minutes after a knock, readable without
 * internet and without the parent gate. The steps follow the guidelines of the International
 * Association of Dental Traumatology (2020), the NHS, the Sydney Children's Hospitals and the
 * American Academy of Pediatrics; they are listed with their sources, for the dentist's review, in
 * docs/contenuti-da-validare-2026-10-27.md.
 */
export const FIRST_AID_CARDS = [
  { id: "permanentOut", icon: "priority-high", steps: 5 },
  { id: "babyOut", icon: "child-care", steps: 3 },
  { id: "broken", icon: "broken-image", steps: 4 },
  { id: "moved", icon: "swap-horiz", steps: 3 },
  { id: "lip", icon: "healing", steps: 3 },
] as const satisfies readonly { id: string; icon: IconName; steps: number }[];
export type FirstAidCard = (typeof FIRST_AID_CARDS)[number]["id"];

/** Signs to call the emergency number for, before looking at the teeth. */
export const EMERGENCY_SIGNS = ["asleep", "breath", "blood", "jaw", "neck"] as const;

export const MAX_PHONE_LENGTH = 40;

const NUMBER_112 = new Set("AT BE BG CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK".split(" "));

/** Only where it is certain; elsewhere the card says «the emergency number» and offers no button. */
export function emergencyNumber(region: string | null | undefined): string | null {
  if (!region) return null;
  if (NUMBER_112.has(region)) return "112";
  return region === "US" || region === "CA" ? "911" : null;
}

/** What the phone dials, from a number as people write it; null when there is nothing to dial. */
export function phoneLink(text: string): string | null {
  const number = latinDigits(text).replace(/(?!^\+)[^\d*#]/g, "");
  return number.replace(/\D/g, "").length >= 3 ? `tel:${number.replace(/#/g, "%23")}` : null;
}

/** Arabic keyboards write the digits in their own signs. */
export const latinDigits = (text: string): string => text
  .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
  .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
  .trim();
