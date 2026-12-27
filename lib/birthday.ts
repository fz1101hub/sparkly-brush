/**
 * The child's birthday as MM-DD: the year is not asked, it is not needed. On that day the creature
 * has a party and a brushing gives a special sticker, one for each year.
 */
const MONTH_DAY = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
/** A leap year, so that 29 February can be chosen on the calendar. */
export const BIRTHDAY_YEAR = 2028;

export function normalizeBirthday(value: unknown): string | null {
  if (typeof value !== "string" || !MONTH_DAY.test(value)) return null;
  const [month, day] = value.split("-").map(Number);
  return day <= new Date(BIRTHDAY_YEAR, month, 0).getDate() ? value : null;
}

/** `day`: a YYYY-MM-DD key. Who was born on 29 February has the party on the 28th in the other years. */
export function isBirthday(birthday: string | null, day: string): boolean {
  if (!birthday) return false;
  if (day.slice(5) === birthday) return true;
  const year = Number(day.slice(0, 4));
  const leap = new Date(year, 2, 0).getDate() === 29;
  return birthday === "02-29" && !leap && day.slice(5) === "02-28";
}
