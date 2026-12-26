import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { SESSION_SECONDS_OPTIONS, type Extras, type SessionSeconds } from "@/lib/extras";

/**
 * The session length that grows by itself (from 60 to 90 to 120 seconds): after two regular weeks
 * with the current length the app proposes the next one to the parent, who decides. It never
 * changes on its own and the child never sees the proposal.
 */
export const GROWTH_WINDOW_DAYS = 14;
/** «Regular» leaves room for four missed days in two weeks. */
export const GROWTH_REGULAR_DAYS = 10;

export function nextSessionLength(current: SessionSeconds): SessionSeconds | null {
  return SESSION_SECONDS_OPTIONS[SESSION_SECONDS_OPTIONS.indexOf(current) + 1] ?? null;
}

function daysBefore(dayKey: string, days: number): string {
  const date = parseLocalDateKey(dayKey);
  return localDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - days, 12).getTime());
}

export type GrowthProposal = { from: SessionSeconds; to: SessionSeconds; days: number };

/** The proposal to show the parent today, or null. */
export function growthProposal(
  extras: Pick<Extras, "sessionSeconds" | "sessionSecondsSince" | "growthProposals" | "growthWaitUntil" | "brushedDays" | "vacationUntil">,
  now: number,
): GrowthProposal | null {
  const to = nextSessionLength(extras.sessionSeconds);
  if (!to || !extras.growthProposals) return null;
  const today = localDateKey(now);
  if (extras.growthWaitUntil && today < extras.growthWaitUntil) return null;
  // The two weeks end yesterday: today's brushings are still to come.
  const first = daysBefore(today, GROWTH_WINDOW_DAYS);
  if (extras.sessionSecondsSince && extras.sessionSecondsSince > first) return null;
  const days = extras.brushedDays.filter((day) => day >= first && day < today).length;
  return days >= GROWTH_REGULAR_DAYS ? { from: extras.sessionSeconds, to, days } : null;
}

/** The day from which the proposal can come back after «Più avanti». */
export function growthWaitDay(now: number): string {
  const date = new Date(now);
  return localDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + GROWTH_WINDOW_DAYS, 12).getTime());
}
