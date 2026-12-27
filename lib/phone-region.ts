import { getLocales } from "expo-localization";

/** The country set on this phone, for the emergency number and the currency. */
export const phoneRegion = (): string | null => getLocales()[0]?.regionCode ?? null;
export const phoneCurrency = (): string => {
  const code = getLocales()[0]?.currencyCode ?? "";
  return /^[A-Z]{3}$/.test(code) ? code : "EUR";
};
