import { BASE64_TEXT, VOICE_MIME_TYPES, type VoiceMessage, type VoiceMimeType } from "@/lib/voice-message";
import { isBirthday } from "@/lib/birthday";
import { addDays, isCalendarDay, localDateKey } from "@/lib/day-progress";

/**
 * «La capsula del tempo»: a message the child leaves for later, that opens when the next baby
 * tooth falls out or on the next birthday. The voice is kept in the child's record, so it is part
 * of the backups; before its day the app says that there is one, not what it says.
 */
export const CAPSULE_MAX_SECONDS = 15;
/** 15 s of mono AAC at 32 kbit/s are about 80 000 characters: twice that is the cap. */
export const MAX_CAPSULE_BASE64 = 160_000;
export const MAX_CAPSULE_TEXT = 300;
/** Closed at the same time on this phone; joining two phones keeps those of both. */
export const MAX_CAPSULES = 3;
const KEPT_CAPSULES = 6;
export type CapsuleOpens = "tooth" | "birthday";
export type Capsule = {
  id: string;
  sealedAt: number;
  opens: CapsuleOpens;
  /** The baby teeth already recorded as fallen when it was closed. */
  teeth: string[];
  text: string;
  audio: Pick<VoiceMessage, "audio" | "mimeType" | "seconds"> | null;
  /** The day it was first listened to; null while it is closed. */
  openedOn: string | null;
};

const cleanText = (value: unknown) => (typeof value === "string" ? value.replace(/[^\P{Cc}\n]/gu, " ").trim().slice(0, MAX_CAPSULE_TEXT) : "");

export function normalizeCapsules(value: unknown): Capsule[] {
  if (!Array.isArray(value)) return [];
  const capsules = (value as (Partial<Capsule> | null)[]).flatMap((item): Capsule[] => {
    if (!item || typeof item.id !== "string" || !item.id || item.id.length > 40 || typeof item.sealedAt !== "number" || !Number.isFinite(item.sealedAt)) return [];
    const { audio: raw } = item;
    const audio = raw && typeof raw.audio === "string" && raw.audio.length <= MAX_CAPSULE_BASE64 && BASE64_TEXT.test(raw.audio) && VOICE_MIME_TYPES.includes(raw.mimeType as VoiceMimeType)
      ? { audio: raw.audio, mimeType: raw.mimeType, seconds: Math.min(CAPSULE_MAX_SECONDS, Math.max(0, Math.round(Number(raw.seconds) || 0))) }
      : null;
    const text = cleanText(item.text);
    if (!audio && !text) return [];
    return [{
      id: item.id,
      sealedAt: item.sealedAt,
      opens: item.opens === "birthday" ? "birthday" : "tooth",
      teeth: Array.isArray(item.teeth) ? item.teeth.filter((tooth): tooth is string => typeof tooth === "string" && tooth.length <= 40).slice(0, 20) : [],
      text,
      audio,
      openedOn: typeof item.openedOn === "string" && isCalendarDay(item.openedOn) ? item.openedOn : null,
    }];
  });
  // Beyond the limit the ones already opened go first, then the oldest.
  return [...new Map(capsules.map((capsule) => [capsule.id, capsule])).values()]
    .sort((first, second) => Number(first.openedOn === null) - Number(second.openedOn === null) || first.sealedAt - second.sealedAt)
    .slice(-KEPT_CAPSULES)
    .sort((first, second) => first.sealedAt - second.sealedAt);
}

type LostTooth = { id: string; day: string };

/** A tooth written down later, but fallen before the capsule was closed, does not open it. */
export function isCapsuleReady(capsule: Capsule, lostTeeth: readonly LostTooth[], birthday: string | null, today: string): boolean {
  if (capsule.openedOn) return true;
  const sealedOn = localDateKey(capsule.sealedAt);
  if (capsule.opens === "tooth") return lostTeeth.some((tooth) => tooth.day >= sealedOn && !capsule.teeth.includes(tooth.id));
  if (!birthday) return false;
  // From the day after: closed on the birthday, it waits for a year.
  for (let day = addDays(sealedOn, 1), left = 366; day <= today && left > 0; day = addDays(day, 1), left -= 1) if (isBirthday(birthday, day)) return true;
  return false;
}

/** Ready and never listened to: the one to say on Today. */
export const waitingCapsule = (capsules: readonly Capsule[], lostTeeth: readonly LostTooth[], birthday: string | null, today: string) =>
  capsules.find((capsule) => !capsule.openedOn && isCapsuleReady(capsule, lostTeeth, birthday, today)) ?? null;

export function mergeCapsules(mine: readonly Capsule[], theirs: readonly Capsule[]): Capsule[] {
  return [
    ...mine.map((capsule) => ({ ...capsule, openedOn: capsule.openedOn ?? theirs.find((other) => other.id === capsule.id)?.openedOn ?? null })),
    ...theirs.filter((capsule) => !mine.some((known) => known.id === capsule.id)),
  ];
}
