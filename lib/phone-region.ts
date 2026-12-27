import { getCalendars, getLocales } from "expo-localization";

/**
 * Where the phone is, from its time zone. Its region is not used: on Android it is the one of the
 * language, so a phone in Italy set to «English (United States)» says US.
 */
const ZONES = {
  EUR: "Europe/Amsterdam Europe/Athens Europe/Berlin Europe/Bratislava Europe/Brussels Europe/Busingen Europe/Dublin Europe/Helsinki Europe/Lisbon Europe/Ljubljana Europe/Luxembourg Europe/Madrid Europe/Malta Europe/Mariehamn Europe/Paris Europe/Riga Europe/Rome Europe/Sofia Europe/Tallinn Europe/Vienna Europe/Vilnius Europe/Zagreb Atlantic/Azores Atlantic/Canary Atlantic/Madeira Africa/Ceuta Asia/Nicosia",
  GBP: "Europe/London Europe/Belfast",
  CHF: "Europe/Zurich Europe/Vaduz",
  CZK: "Europe/Prague",
  DKK: "Europe/Copenhagen",
  HUF: "Europe/Budapest",
  ISK: "Atlantic/Reykjavik",
  NOK: "Europe/Oslo",
  PLN: "Europe/Warsaw",
  RON: "Europe/Bucharest",
  SEK: "Europe/Stockholm",
  USD: "America/New_York America/Detroit America/Louisville America/Kentucky/Louisville America/Kentucky/Monticello America/Indianapolis America/Indiana/Indianapolis America/Indiana/Knox America/Indiana/Marengo America/Indiana/Petersburg America/Indiana/Tell_City America/Indiana/Vevay America/Indiana/Vincennes America/Indiana/Winamac America/Chicago America/Menominee America/North_Dakota/Beulah America/North_Dakota/Center America/North_Dakota/New_Salem America/Denver America/Boise America/Phoenix America/Los_Angeles America/Anchorage America/Juneau America/Sitka America/Metlakatla America/Yakutat America/Nome America/Adak America/Puerto_Rico Pacific/Honolulu",
  CAD: "America/Toronto America/Montreal America/Thunder_Bay America/Nipigon America/St_Johns America/Halifax America/Glace_Bay America/Moncton America/Goose_Bay America/Winnipeg America/Rainy_River America/Regina America/Swift_Current America/Edmonton America/Vancouver America/Creston America/Dawson_Creek America/Fort_Nelson",
} as const;
type ZoneCurrency = keyof typeof ZONES;
const CURRENCY_OF = new Map(Object.entries(ZONES).flatMap(([currency, zones]) => zones.split(" ").map((zone) => [zone, currency as ZoneCurrency])));

/** Only where it is certain; elsewhere the card says «the emergency number» and offers no button. */
export function emergencyNumber(zone: string | null | undefined): "112" | "911" | null {
  const currency = CURRENCY_OF.get(zone ?? "");
  if (!currency) return null;
  return currency === "USD" || currency === "CAD" ? "911" : "112";
}

const phoneZone = () => getCalendars()[0]?.timeZone;
export const phoneEmergencyNumber = () => emergencyNumber(phoneZone());

/** The proposal for a new expense; the parent can write another one. */
export function phoneCurrency(): string {
  const code = CURRENCY_OF.get(phoneZone() ?? "") ?? getLocales()[0]?.currencyCode ?? "";
  return /^[A-Z]{3}$/.test(code) ? code : "EUR";
}
