import { isCalendarDay } from "@/lib/day-progress";
import { cleanLine } from "@/lib/dental-notes";
import { BASE64_TEXT } from "@/lib/voice-message";

/**
 * «Il mostro disegnato da te»: a small picture of the child's own drawing, that takes the place of
 * the germ to beat. Taken by the app, made small and kept in the child's record; never sent.
 */
export type DrawnMonster = { image: string; name: string; day: string };
/** The picture is 480 points wide: about 40 kB. */
export const MONSTER_WIDTH = 480;
export const MAX_MONSTER_BASE64 = 160_000;
export const MAX_MONSTER_NAME = 20;

export function normalizeMonster(value: unknown): DrawnMonster | null {
  const raw = value as Partial<DrawnMonster> | null;
  if (!raw || typeof raw !== "object" || typeof raw.image !== "string" || !raw.image || raw.image.length > MAX_MONSTER_BASE64) return null;
  // A JPEG, always: its first bytes are these.
  if (!raw.image.startsWith("/9j/") || !BASE64_TEXT.test(raw.image) || typeof raw.day !== "string" || !isCalendarDay(raw.day)) return null;
  return { image: raw.image, name: cleanLine(raw.name, MAX_MONSTER_NAME), day: raw.day };
}

export const monsterUri = (monster: DrawnMonster) => `data:image/jpeg;base64,${monster.image}`;
