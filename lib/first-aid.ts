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

/** With fewer digits than these a bar or a spaced dash is inside a number: «030/123456». */
const WHOLE_NUMBER = { plus: 8, zeros: 10, zero: 7, other: 6 };
/** The longest number there is has 15 digits (17 with «00»): more are two numbers in a row. */
const MAX_DIGITS = 15;
const digitsIn = (text: string) => text.replace(/\D/g, "").length;

/**
 * The number to call in a text as people write it: the first one, without what comes before
 * («Tel. +39…»), a second number or an extension. `shown`: as written; `dial`: for the phone.
 * null: there is none, or it is not clear where it ends.
 */
export function phoneNumber(text: string): { shown: string; dial: string } | null {
  // Pasted numbers often carry invisible direction marks.
  const clean = latinDigits(text.replace(/\p{Cf}/gu, "").replace(/\uff0b/g, "+"));
  const run = clean.match(/[(+*#\d][\d\s()+.\-\u2010-\u2015/*#]*/g)?.find((item) => digitsIn(item) >= 3);
  if (!run) return null;
  const prefix = /^\(?\s*(\+|00|0)?/.exec(run)![1];
  const whole = WHOLE_NUMBER[prefix === "+" ? "plus" : prefix === "00" ? "zeros" : prefix === "0" ? "zero" : "other"];
  const cut = [...run.matchAll(/[/(+]|\s[-\u2010-\u2015]\s/g)].find(({ index }) => digitsIn(run.slice(0, index)) >= whole)?.index ?? run.length;
  const shown = run.slice(0, cut).replace(/[^\d*#)]+$/, "");
  const abroad = prefix === "+" || prefix === "00";
  // «+44 (0)20»: the zero is only for calls inside the country. Italy keeps it from abroad too.
  const local = abroad && !/^\D*(?:00)?\D*39/.test(shown) ? shown.replace(/\(\s*0\s*\)/, "") : shown;
  const digits = digitsIn(local);
  if (digits < 3 || digits > MAX_DIGITS + (prefix === "00" ? 2 : 0)) return null;
  return { shown, dial: `${prefix === "+" ? "+" : ""}${local.replace(/[^\d*#]/g, "")}` };
}

export function phoneLink(text: string): string | null {
  const number = phoneNumber(text);
  return number && `tel:${number.dial.replace(/#/g, "%23")}`;
}

/** Inside a right-to-left text the groups of a number would change places. */
export const leftToRight = (text: string): string => `\u2066${text}\u2069`;

/** Arabic keyboards write the digits in their own signs. */
export const latinDigits = (text: string): string => text
  .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
  .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
  .trim();
