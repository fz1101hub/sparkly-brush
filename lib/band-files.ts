import { fromByteArray } from "base64-js";

/** In the browser the sound travels inside its own address. */
export const bandFileUri = (_name: string, wav: Uint8Array): string => `data:audio/wav;base64,${fromByteArray(wav)}`;
