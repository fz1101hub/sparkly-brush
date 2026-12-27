import type { OwnSong } from "@/lib/own-song";

/** The song is chosen and played in the app on the phone: a browser has no place for the audio. */
export const ownSongAvailable = false;

export function ownSongUri(_song: OwnSong | null): string | null {
  return null;
}

export async function pickOwnSong(_profileId: string): Promise<OwnSong | null> {
  throw new Error("La vostra canzone è disponibile nell'app iOS e Android");
}

export function keepOwnSong(_profileId: string, _song: OwnSong | null): void {}

export function deleteOwnSongs(): void {}
