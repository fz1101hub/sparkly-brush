import { createAudioPlayer } from "expo-audio";
import * as DocumentPicker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";

import { newNoteId } from "@/lib/dental-notes";
import { LocalizedError } from "@/lib/localized-error";
import { MAX_SONG_BYTES, songExtension, songFilePrefix, songTitle, type OwnSong } from "@/lib/own-song";

/** The family chose it, so it lives in the documents: the system may empty the cache. */
const FOLDER = "canzoni";
export const ownSongAvailable = true;

const folder = () => new Directory(Paths.document, FOLDER);

/** null: no song, or its audio is not on this phone (a restored backup, another phone). */
export function ownSongUri(song: OwnSong | null): string | null {
  if (!song) return null;
  const file = new File(folder(), song.file);
  return file.exists ? file.uri : null;
}

const LOAD_MS = 8_000;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A protected file or a kind this phone does not play never says how long it is. */
async function playable(uri: string): Promise<boolean> {
  const player = createAudioPlayer(uri);
  try {
    for (let waited = 0; waited < LOAD_MS; waited += 200) {
      if (player.isLoaded && Number.isFinite(player.duration) && player.duration > 0) return true;
      await wait(200);
    }
    return false;
  } finally {
    player.remove();
  }
}

/** null: the parent closed the list without choosing. The copy is kept only when it plays. */
export async function pickOwnSong(profileId: string): Promise<OwnSong | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: "audio/*", copyToCacheDirectory: true });
  const asset = result.canceled ? null : result.assets?.[0];
  if (!asset) return null;
  const picked = new File(asset.uri);
  try {
    if ((asset.size ?? picked.size ?? 0) > MAX_SONG_BYTES) throw new LocalizedError("ownSong.error.tooBig");
    if (!(await playable(picked.uri))) throw new LocalizedError("ownSong.error.unreadable");
    if (!folder().exists) folder().create({ intermediates: true });
    const song = { file: `${songFilePrefix(profileId)}${newNoteId()}.${songExtension(asset.name)}`, title: songTitle(asset.name) };
    await picked.copy(new File(folder(), song.file));
    return song;
  } finally {
    if (picked.exists) picked.delete();
  }
}

/** After the choice is saved: this child's other audio goes, also that of an interrupted change. */
export function keepOwnSong(profileId: string, song: OwnSong | null): void {
  try {
    if (!folder().exists) return;
    for (const entry of folder().list()) {
      if (entry instanceof File && entry.name.startsWith(songFilePrefix(profileId)) && entry.name !== song?.file) entry.delete();
    }
  } catch {
    // The next change tries again.
  }
}

export function deleteOwnSongs(): void {
  if (folder().exists) folder().delete();
}
