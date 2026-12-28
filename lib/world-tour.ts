import { brushingMoments } from "@/lib/brushing-moments";
import type { BrushSession } from "@/lib/brush-types";
import { isCalendarDay } from "@/lib/day-progress";
import type { Extras } from "@/lib/extras";
import { contentText } from "@/lib/learning/content";

/**
 * «Il giro del mondo in 80 spazzolate»: every brushing takes the creature to another city, once
 * for each moment of the day. In each one there is a hello in a language spoken there and, in some,
 * what happens to a baby tooth. It ends in London, like the book.
 */
type Stop = {
  id: string;
  /** ISO codes: the names of countries and languages come from `world-tour-names.ts`. */
  country: string;
  language: string;
  hello: string;
  /** How it is read, for the alphabets that are not the Latin one. */
  read?: string;
  /** The phone voice that can say it, for the languages phones usually have. */
  voice?: string;
};

export const TOUR_STOPS = [
  { id: "dublin", country: "IE", language: "ga", hello: "Dia duit" },
  { id: "reykjavik", country: "IS", language: "is", hello: "Halló", voice: "is-IS" },
  { id: "copenhagen", country: "DK", language: "da", hello: "Hej", voice: "da-DK" },
  { id: "oslo", country: "NO", language: "no", hello: "Hei", voice: "nb-NO" },
  { id: "stockholm", country: "SE", language: "sv", hello: "Hej", voice: "sv-SE" },
  { id: "helsinki", country: "FI", language: "fi", hello: "Moi", voice: "fi-FI" },
  { id: "tallinn", country: "EE", language: "et", hello: "Tere", voice: "et-EE" },
  { id: "riga", country: "LV", language: "lv", hello: "Sveiki", voice: "lv-LV" },
  { id: "vilnius", country: "LT", language: "lt", hello: "Labas", voice: "lt-LT" },
  { id: "warsaw", country: "PL", language: "pl", hello: "Cześć", voice: "pl-PL" },
  { id: "berlin", country: "DE", language: "de", hello: "Hallo", voice: "de-DE" },
  { id: "amsterdam", country: "NL", language: "nl", hello: "Hoi", voice: "nl-NL" },
  { id: "luxembourg", country: "LU", language: "lb", hello: "Moien" },
  { id: "paris", country: "FR", language: "fr", hello: "Salut", voice: "fr-FR" },
  { id: "zurich", country: "CH", language: "gsw", hello: "Grüezi" },
  { id: "vienna", country: "AT", language: "de", hello: "Servus", voice: "de-DE" },
  { id: "prague", country: "CZ", language: "cs", hello: "Ahoj", voice: "cs-CZ" },
  { id: "budapest", country: "HU", language: "hu", hello: "Szia", voice: "hu-HU" },
  { id: "ljubljana", country: "SI", language: "sl", hello: "Živjo", voice: "sl-SI" },
  { id: "zagreb", country: "HR", language: "hr", hello: "Bok", voice: "hr-HR" },
  { id: "rome", country: "IT", language: "it", hello: "Ciao", voice: "it-IT" },
  { id: "valletta", country: "MT", language: "mt", hello: "Merħba" },
  { id: "madrid", country: "ES", language: "es", hello: "¡Hola!", voice: "es-ES" },
  { id: "lisbon", country: "PT", language: "pt", hello: "Olá", voice: "pt-PT" },
  { id: "rabat", country: "MA", language: "ar", hello: "سلام", read: "Salam", voice: "ar-SA" },
  { id: "dakar", country: "SN", language: "wo", hello: "Na nga def" },
  { id: "bamako", country: "ML", language: "bm", hello: "I ni ce" },
  { id: "accra", country: "GH", language: "ak", hello: "Akwaaba" },
  { id: "lagos", country: "NG", language: "yo", hello: "Báwo ni" },
  { id: "yaounde", country: "CM", language: "fr", hello: "Bonjour", voice: "fr-FR" },
  { id: "capeTown", country: "ZA", language: "xh", hello: "Molo" },
  { id: "antananarivo", country: "MG", language: "mg", hello: "Manao ahoana" },
  { id: "nairobi", country: "KE", language: "sw", hello: "Jambo", voice: "sw-KE" },
  { id: "kigali", country: "RW", language: "rw", hello: "Muraho" },
  { id: "addisAbaba", country: "ET", language: "am", hello: "ሰላም", read: "Selam" },
  { id: "cairo", country: "EG", language: "ar", hello: "أهلًا", read: "Ahlan", voice: "ar-SA" },
  { id: "amman", country: "JO", language: "ar", hello: "مرحبًا", read: "Marhaban", voice: "ar-SA" },
  { id: "athens", country: "GR", language: "el", hello: "Γεια σου", read: "Yia sou", voice: "el-GR" },
  { id: "tirana", country: "AL", language: "sq", hello: "Përshëndetje" },
  { id: "sofia", country: "BG", language: "bg", hello: "Здравей", read: "Zdravey", voice: "bg-BG" },
  { id: "belgrade", country: "RS", language: "sr", hello: "Здраво", read: "Zdravo", voice: "sr-RS" },
  { id: "bucharest", country: "RO", language: "ro", hello: "Bună", voice: "ro-RO" },
  { id: "kyiv", country: "UA", language: "uk", hello: "Привіт", read: "Pryvit", voice: "uk-UA" },
  { id: "istanbul", country: "TR", language: "tr", hello: "Merhaba", voice: "tr-TR" },
  { id: "tbilisi", country: "GE", language: "ka", hello: "გამარჯობა", read: "Gamarjoba" },
  { id: "yerevan", country: "AM", language: "hy", hello: "Բարև", read: "Barev" },
  { id: "baku", country: "AZ", language: "az", hello: "Salam" },
  { id: "tashkent", country: "UZ", language: "uz", hello: "Salom" },
  { id: "bishkek", country: "KG", language: "ky", hello: "Салам", read: "Salam" },
  { id: "almaty", country: "KZ", language: "kk", hello: "Сәлем", read: "Salem" },
  { id: "ulaanbaatar", country: "MN", language: "mn", hello: "Сайн уу", read: "Sain uu" },
  { id: "beijing", country: "CN", language: "zh", hello: "你好", read: "Nǐ hǎo", voice: "zh-CN" },
  { id: "seoul", country: "KR", language: "ko", hello: "안녕", read: "Annyeong", voice: "ko-KR" },
  { id: "tokyo", country: "JP", language: "ja", hello: "こんにちは", read: "Konnichiwa", voice: "ja-JP" },
  { id: "manila", country: "PH", language: "fil", hello: "Kumusta", voice: "fil-PH" },
  { id: "hanoi", country: "VN", language: "vi", hello: "Xin chào", voice: "vi-VN" },
  { id: "phnomPenh", country: "KH", language: "km", hello: "សួស្តី", read: "Suosdey" },
  { id: "bangkok", country: "TH", language: "th", hello: "สวัสดี", read: "Sawatdi", voice: "th-TH" },
  { id: "thimphu", country: "BT", language: "dz", hello: "Kuzuzangpo la" },
  { id: "delhi", country: "IN", language: "hi", hello: "नमस्ते", read: "Namaste", voice: "hi-IN" },
  { id: "colombo", country: "LK", language: "si", hello: "ආයුබෝවන්", read: "Ayubowan" },
  { id: "kualaLumpur", country: "MY", language: "ms", hello: "Hai", voice: "ms-MY" },
  { id: "jakarta", country: "ID", language: "id", hello: "Halo", voice: "id-ID" },
  { id: "sydney", country: "AU", language: "en", hello: "G’day", voice: "en-AU" },
  { id: "auckland", country: "NZ", language: "mi", hello: "Kia ora" },
  { id: "suva", country: "FJ", language: "fj", hello: "Bula" },
  { id: "nukualofa", country: "TO", language: "to", hello: "Mālō e lelei" },
  { id: "apia", country: "WS", language: "sm", hello: "Talofa" },
  { id: "honolulu", country: "US", language: "haw", hello: "Aloha" },
  { id: "santiago", country: "CL", language: "arn", hello: "Mari mari" },
  { id: "buenosAires", country: "AR", language: "es", hello: "¡Hola!", voice: "es-ES" },
  { id: "asuncion", country: "PY", language: "gn", hello: "Mba’éichapa" },
  { id: "rio", country: "BR", language: "pt", hello: "Oi!", voice: "pt-BR" },
  { id: "laPaz", country: "BO", language: "ay", hello: "Kamisaraki" },
  { id: "cusco", country: "PE", language: "qu", hello: "Allillanchu" },
  { id: "mexicoCity", country: "MX", language: "es", hello: "¡Hola!", voice: "es-MX" },
  { id: "newYork", country: "US", language: "en", hello: "Hi!", voice: "en-US" },
  { id: "montreal", country: "CA", language: "fr", hello: "Bonjour", voice: "fr-CA" },
  { id: "nuuk", country: "GL", language: "kl", hello: "Aluu" },
  { id: "london", country: "GB", language: "en", hello: "Hello", voice: "en-GB" },
] as const satisfies readonly Stop[];
export type TourStopId = (typeof TOUR_STOPS)[number]["id"];
export const TOUR_LENGTH = TOUR_STOPS.length;

/** The cities with a custom for baby teeth; the sources are in `docs/contenuti-da-validare`. */
export const TOUR_CUSTOMS = [
  "copenhagen", "stockholm", "vilnius", "paris", "madrid", "bamako", "lagos", "yaounde", "capeTown", "cairo", "amman", "istanbul", "bishkek",
  "almaty", "ulaanbaatar", "beijing", "seoul", "tokyo", "manila", "delhi", "colombo", "sydney", "santiago", "buenosAires", "rio", "mexicoCity", "london",
] as const satisfies readonly TourStopId[];
export type TourCustomId = (typeof TOUR_CUSTOMS)[number];
export const TOUR_CITIES = contentText((pack) => pack.cities);
export const TOUR_CUSTOM_TEXTS = contentText((pack) => pack.customs);
export const customOf = (id: TourStopId): TourCustomId | null => TOUR_CUSTOMS.find((custom) => custom === id) ?? null;
export const stopAt = (index: number): Stop & { id: TourStopId } => TOUR_STOPS[index];

/** «IT» → 🇮🇹 */
export const flagOf = (country: string) => String.fromCodePoint(...[...country].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));

export type WorldTour = {
  /** 1 for the first time around the world. */
  round: number;
  startedOn: string;
  /** The brushings of the first day already done when it left: they are not part of it. */
  before: string[];
  /** The brushings that made it go on, one stop each: they outlast the recent history. */
  moments: string[];
};

const MOMENT = /^\d{4}-\d{2}-\d{2} (?:morning|evening|none|offline)$/;
const MAX_ROUNDS = 999;

/** In order, and a day without the phone counts only when nothing else is known of that day. */
function tidy(moments: readonly string[]): string[] {
  const known = new Set(moments.filter((moment) => !moment.endsWith(" offline")).map((moment) => moment.slice(0, 10)));
  return [...new Set(moments)].filter((moment) => !moment.endsWith(" offline") || !known.has(moment.slice(0, 10))).sort().slice(0, TOUR_LENGTH);
}

const momentKeys = (value: unknown): string[] => (Array.isArray(value) ? value.filter((moment): moment is string => typeof moment === "string" && MOMENT.test(moment)) : []);

export function normalizeTour(value: unknown): WorldTour | null {
  const raw = value as Partial<WorldTour> | null;
  if (!raw || typeof raw !== "object" || typeof raw.startedOn !== "string" || !isCalendarDay(raw.startedOn)) return null;
  return {
    round: Number.isInteger(raw.round) ? Math.min(MAX_ROUNDS, Math.max(1, raw.round!)) : 1,
    startedOn: raw.startedOn,
    before: momentKeys(raw.before).slice(0, 6),
    moments: tidy(momentKeys(raw.moments)),
  };
}

export const tourOver = (tour: WorldTour) => tour.moments.length >= TOUR_LENGTH;

/** The journey with the brushings that arrived; null when nothing changes. */
export function tourAfter(tour: WorldTour | null, history: readonly BrushSession[], recorded: Pick<Extras, "offlineToday" | "protectedDays">): WorldTour | null {
  if (!tour || tourOver(tour)) return null;
  const before = new Set(tour.before);
  const moments = tidy([...tour.moments, ...[...brushingMoments(history, recorded, tour.startedOn)].filter((moment) => !before.has(moment))]);
  return moments.length === tour.moments.length && moments.every((moment, index) => moment === tour.moments[index]) ? null : { ...tour, moments };
}

/** The stops reached from `first` to `last`, both included, with their place in the journey. */
export const stopsBetween = (tour: WorldTour, first: string, last: string) =>
  tour.moments.flatMap((moment, index) => (moment.slice(0, 10) >= first && moment.slice(0, 10) <= last ? [{ ...stopAt(index), index }] : []));

/** The same journey on two phones: together. A later one goes before. */
export function mergeTours(mine: WorldTour | null, theirs: WorldTour | null): WorldTour | null {
  if (!mine || !theirs) return mine ?? theirs;
  if (mine.round !== theirs.round) return mine.round > theirs.round ? mine : theirs;
  return {
    ...mine,
    startedOn: mine.startedOn < theirs.startedOn ? mine.startedOn : theirs.startedOn,
    before: [...new Set([...mine.before, ...theirs.before])].slice(0, 6),
    moments: tidy([...mine.moments, ...theirs.moments]),
  };
}
