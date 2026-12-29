import * as Speech from "expo-speech";

import { isSupportedLocale, LOCALE_TAGS } from "@/lib/locale-types";

/**
 * Reads a word or a question aloud with the phone's own voice, offline when the voice is
 * installed. Speech is a help, never required: any failure is silent and the text stays on screen.
 */
export function speak(text: string, language: string, voice: { pitch?: number; rate?: number } = {}): void {
  try {
    Speech.stop();
    // The regional voice where it matters: «pt» alone may be read with a European accent.
    Speech.speak(text, { language: isSupportedLocale(language) ? LOCALE_TAGS[language] : language, rate: 0.9, ...voice });
  } catch {
    // No voice for this language: the written word is enough.
  }
}

/** The languages this phone has a voice for, as it calls them. */
export async function voiceLanguages(): Promise<string[]> {
  try {
    return [...new Set((await Speech.getAvailableVoicesAsync()).map((voice) => voice.language))];
  } catch {
    return [];
  }
}

const primary = (tag: string) => tag.toLowerCase().split(/[-_]/)[0];
/** Two names of the same language. */
const SAME: Record<string, string> = { no: "nb", tl: "fil" };
/** The phone's own name for that voice: the same country first, then the same language; null without one. */
export function findVoice(available: readonly string[], wanted: string): string | null {
  const language = (tag: string) => SAME[primary(tag)] ?? primary(tag);
  return available.find((tag) => tag.toLowerCase().replace("_", "-") === wanted.toLowerCase())
    ?? available.find((tag) => language(tag) === language(wanted)) ?? null;
}

/** Several lines one after the other, each with its own voice. */
export function speakLines(lines: readonly { text: string; voice: { pitch: number; rate: number } }[], language: string): void {
  try {
    Speech.stop();
    for (const { text, voice } of lines) Speech.speak(text, { language: isSupportedLocale(language) ? LOCALE_TAGS[language] : language, ...voice });
  } catch {
    // As above.
  }
}

export function stopSpeaking(): void {
  try {
    Speech.stop();
  } catch {
    // Nothing was being read.
  }
}
