import { fromByteArray, toByteArray } from "base64-js";

/**
 * Short data that travels inside a message or on paper: base64 with a checksum against typing
 * errors and cut messages. Not a secret: whoever has the code can read it.
 */
function checksum(text: string): string {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)!) % 1_679_616;
  return hash.toString(36).padStart(4, "0");
}

/** `text`: ASCII only, as percent-encoding makes it, so no TextEncoder is needed on older engines. */
export function encodeCode(prefix: string, text: string): string {
  const body = fromByteArray(Uint8Array.from(text, (char) => char.charCodeAt(0))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${prefix}${body}.${checksum(body)}`;
}

export function decodeCode(prefix: string, code: string): string | null {
  if (!code.startsWith(prefix)) return null;
  const [body, sum] = code.slice(prefix.length).split(".");
  if (!body || !sum || checksum(body) !== sum) return null;
  try {
    const padded = body.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (body.length % 4)) % 4);
    return String.fromCharCode(...toByteArray(padded));
  } catch {
    return null;
  }
}
