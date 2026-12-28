import { fromByteArray } from "base64-js";
import { File, Paths } from "expo-file-system";

/**
 * On the phone the band plays from a few files, always the same ones, in the cache: given as text,
 * on iPhone every new music would leave one more temporary file behind.
 */
export function bandFileUri(name: string, wav: Uint8Array): string {
  try {
    const file = new File(Paths.cache, `${name}.wav`);
    if (file.exists) file.delete();
    file.create();
    file.write(wav);
    return file.uri;
  } catch {
    // No space left: the music arrives as text.
    return `data:audio/wav;base64,${fromByteArray(wav)}`;
  }
}
