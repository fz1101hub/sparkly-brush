import type { HomeReading, HomeVoices, SavedReading, VoicePage } from "@/lib/home-voices";

/** Stories are recorded and heard in the app on the phone: a browser has no place for the audio. */
export const homeVoicesAvailable = false;

const unavailable = "Le storie registrate sono disponibili nell'app iOS e Android";

export function homeVoiceUri(_page: VoicePage): string {
  throw new Error(unavailable);
}

export async function saveHomeVoicePage(_reading: Omit<HomeReading, "pages">, _index: number, _audio: string, _seconds: number): Promise<HomeVoices> {
  throw new Error(unavailable);
}

export async function removeHomeReading(_id: string): Promise<HomeVoices> {
  throw new Error(unavailable);
}

export async function saveReadings(): Promise<SavedReading[]> {
  return [];
}

export async function addReadings(_saved: readonly SavedReading[]): Promise<void> {}

export function deleteHomeVoiceFiles(): void {}
