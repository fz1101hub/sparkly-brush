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

export function stopSpeaking(): void {
  try {
    Speech.stop();
  } catch {
    // Nothing was being read.
  }
}
