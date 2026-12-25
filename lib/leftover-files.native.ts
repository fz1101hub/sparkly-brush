import { Directory, File, Paths } from "expo-file-system";

/** Files the app writes in the cache on its way to a share sheet, a restore or the player. */
const PREFIXES = ["sparkly-import-", "sparkly-share-", "sparkly-family-", "sparkly-voice-"];
/** Folders where the pickers, the recorder and the printer leave their own copies. */
const FOLDERS = ["DocumentPicker", "Audio", "Print"];

let cleared = false;

const isLeftover = (name: string) =>
  PREFIXES.some((prefix) => name.startsWith(prefix)) || (name.startsWith("sparkly-brush-") && name.endsWith(".brushlings"));

/**
 * Removes the children's data left in the cache by a share or by an interruption. Once per start:
 * later the receiving app may still be reading a shared file, or a restore may be using a copy.
 * `now`: also mid-run, when the family deletes everything. Best effort, it never blocks the data.
 */
export function clearLeftoverFiles(now = false): void {
  if (cleared && !now) return;
  cleared = true;
  try {
    const cache = new Directory(Paths.cache);
    if (!cache.exists) return;
    for (const entry of cache.list()) {
      const name = decodeURIComponent(entry.uri).replace(/\/+$/, "").split("/").pop() ?? "";
      if (entry instanceof File ? isLeftover(name) : FOLDERS.includes(name)) entry.delete();
    }
  } catch {
    // The system empties the cache too when it needs the space.
  }
}
