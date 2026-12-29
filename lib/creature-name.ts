export const MAX_NAME_LENGTH = 16;

/** Letters, digits, spaces and a few signs; trimmed and cut to MAX_NAME_LENGTH. */
export function cleanCreatureName(value: string): string {
  return value
    .replace(/[^\p{L}\p{N}\p{M} '’.-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_NAME_LENGTH);
}
