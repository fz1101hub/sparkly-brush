import type { Extras } from "@/lib/extras";
import type { FamilyBackupFile } from "@/lib/family-backup-format";
import { MAX_FAMILY_PROFILES, type ChildProfile } from "@/lib/family-profiles";
import { mergeHabits } from "@/lib/habit";
import { normalizeGrownUps, type GrownUps } from "@/lib/grown-ups";
import { mergeMonthStatLists } from "@/lib/reports";
import type { VillageState } from "@/lib/village";

/**
 * Two phones of the same family, made one without a server: the other phone's family file adds what
 * is missing here (brushings, days, notes, teeth) and changes nothing the parent chose on this
 * phone: settings, creature, coins spent, rewards. The brushings are in session-merge.ts.
 */
export type ChildPlan =
  /** Into the child who is already here. */
  | { kind: "merge"; into: string }
  /** A child this phone does not have. */
  | { kind: "add" }
  | { kind: "skip" };
/** By the child's id in the file. */
export type MergePlan = Record<string, ChildPlan>;

const sameName = (first: string, second: string) => first.trim().toLocaleLowerCase() === second.trim().toLocaleLowerCase();

/**
 * What the parent finds already chosen: the same name first, since every phone calls its first
 * child «primary»; then an only child with an only child; the others are new, while there is room.
 */
export function suggestMergePlan(profiles: readonly ChildProfile[], backup: FamilyBackupFile): MergePlan {
  const plan: MergePlan = {};
  const taken = new Set<string>();
  const into = (profileId: string, local: ChildProfile | undefined) => {
    if (!local || taken.has(local.id)) return;
    taken.add(local.id);
    plan[profileId] = { kind: "merge", into: local.id };
  };
  for (const child of backup.children) into(child.profileId, profiles.find((profile) => sameName(profile.name, child.name)));
  for (const child of backup.children) {
    // A random id is the same child, renamed on one of the two phones.
    if (!plan[child.profileId] && child.profileId !== "primary") into(child.profileId, profiles.find((profile) => profile.id === child.profileId));
  }
  if (backup.children.length === 1 && profiles.length === 1 && !plan[backup.children[0].profileId]) into(backup.children[0].profileId, profiles[0]);
  let room = MAX_FAMILY_PROFILES - profiles.length;
  for (const child of backup.children) {
    if (plan[child.profileId]) continue;
    plan[child.profileId] = room > 0 ? { kind: "add" } : { kind: "skip" };
    room -= 1;
  }
  return plan;
}

/** A child here receives one child of the file: choosing it for another frees the first. */
export function changeMergePlan(plan: MergePlan, profileId: string, choice: ChildPlan): MergePlan {
  const next: MergePlan = {};
  for (const [id, current] of Object.entries(plan)) {
    next[id] = id === profileId
      ? choice
      : current.kind === "merge" && choice.kind === "merge" && current.into === choice.into ? { kind: "skip" } : current;
  }
  return next;
}

/** The new children fit in the family, their names are free, and there is something to do. */
export function mergePlanProblem(plan: MergePlan, profiles: readonly ChildProfile[], backup: FamilyBackupFile): "full" | "empty" | "name" | null {
  const added = backup.children.filter((child) => plan[child.profileId]?.kind === "add");
  if (profiles.length + added.length > MAX_FAMILY_PROFILES) return "full";
  if (added.some((child) => profiles.some((profile) => sameName(profile.name, child.name)))) return "name";
  return Object.values(plan).every((choice) => choice.kind === "skip") ? "empty" : null;
}

const union = (first: readonly string[], second: readonly string[]) => [...new Set([...first, ...second])];
const later = (first: string | null, second: string | null) => (!first || (second && second > first) ? second : first);

/** Mine first: on the same item (day, tooth, note) this phone's version stays. */
function unionBy<T>(mine: readonly T[], theirs: readonly T[], key: (item: T) => string): T[] {
  const known = new Set(mine.map(key));
  return [...mine, ...theirs.filter((item) => !known.has(key(item)))];
}

export function mergeExtras(mine: Extras, theirs: Extras): Extras {
  const sameDay = mine.offlineToday && theirs.offlineToday && mine.offlineToday.day === theirs.offlineToday.day;
  const asked = new Set(theirs.dentistQuestions.filter((question) => question.asked).map((question) => question.id));
  return {
    ...mine,
    protectedDays: unionBy(mine.protectedDays, theirs.protectedDays, (item) => item.day),
    brushedDays: union(mine.brushedDays, theirs.brushedDays),
    extraStepDays: union(mine.extraStepDays, theirs.extraStepDays),
    challengeWins: union(mine.challengeWins, theirs.challengeWins),
    bossWins: union(mine.bossWins, theirs.bossWins),
    perfectMonths: union(mine.perfectMonths, theirs.perfectMonths),
    monthStats: mergeMonthStatLists(mine.monthStats, theirs.monthStats),
    serialHeard: [...new Set([...mine.serialHeard, ...theirs.serialHeard])],
    album: {
      rare: union(mine.album.rare, theirs.album.rare),
      season: union(mine.album.season, theirs.album.season),
      birthdays: union(mine.album.birthdays, theirs.album.birthdays),
      countedIds: union(theirs.album.countedIds, mine.album.countedIds),
    },
    dentalRecords: unionBy(mine.dentalRecords, theirs.dentalRecords, (item) => item.id),
    discomforts: unionBy(mine.discomforts, theirs.discomforts, (item) => item.id),
    dentistQuestions: unionBy(mine.dentistQuestions, theirs.dentistQuestions, (item) => item.id)
      .map((question) => (asked.has(question.id) ? { ...question, asked: true } : question)),
    checkupMonths: mine.checkupMonths ?? theirs.checkupMonths,
    dentalExpenses: unionBy(mine.dentalExpenses, theirs.dentalExpenses, (item) => item.id),
    doctorPhone: mine.doctorPhone || theirs.doctorPhone,
    habit: mergeHabits(mine.habit, theirs.habit),
    birthday: mine.birthday ?? theirs.birthday,
    creatureNames: { ...theirs.creatureNames, ...mine.creatureNames },
    ageGroup: mine.ageGroup ?? theirs.ageGroup,
    babysitterNote: mine.babysitterNote || theirs.babysitterNote,
    clinic: mine.clinic.name ? mine.clinic : theirs.clinic,
    // The later visit: the earlier one may already have been.
    dentistVisit: !mine.dentistVisit || (theirs.dentistVisit && theirs.dentistVisit.day > mine.dentistVisit.day) ? theirs.dentistVisit : mine.dentistVisit,
    headChangedOn: later(mine.headChangedOn, theirs.headChangedOn),
    manualBrushOn: later(mine.manualBrushOn, theirs.manualBrushOn),
    vacationUntil: later(mine.vacationUntil, theirs.vacationUntil),
    offlineToday: sameDay
      ? { day: mine.offlineToday!.day, morning: mine.offlineToday!.morning || theirs.offlineToday!.morning, evening: mine.offlineToday!.evening || theirs.offlineToday!.evening }
      : mine.offlineToday && theirs.offlineToday
        ? (mine.offlineToday.day > theirs.offlineToday.day ? mine.offlineToday : theirs.offlineToday)
        : mine.offlineToday ?? theirs.offlineToday,
  };
}

/** What the child did in the village; the energy of the day and the parent's choices stay mine. */
export function mergeVillage(mine: VillageState, theirs: VillageState): VillageState {
  return {
    ...mine,
    cards: union(mine.cards, theirs.cards),
    lostTeeth: unionBy(mine.lostTeeth, theirs.lostTeeth, (tooth) => tooth.id),
    grownTeeth: unionBy(mine.grownTeeth, theirs.grownTeeth, (tooth) => tooth.id)
      // «Già spuntato» here and a day there: the day is worth more.
      .map((tooth) => (tooth.day ? tooth : { ...tooth, day: theirs.grownTeeth.find((other) => other.id === tooth.id)?.day ?? null })),
    bubbles: union(mine.bubbles, theirs.bubbles),
    bossWeeks: union(mine.bossWeeks, theirs.bossWeeks),
    storiesRead: union(mine.storiesRead, theirs.storiesRead),
    bestFind: Math.max(mine.bestFind, theirs.bestFind),
    gardenBest: Math.max(mine.gardenBest, theirs.gardenBest),
    memoryWins: Math.max(mine.memoryWins, theirs.memoryWins),
    visits: Math.max(mine.visits, theirs.visits),
  };
}

/** The same grown-up was added on each phone, with two ids: the name tells who it is. */
export function joinGrownUps(mine: GrownUps, theirs: GrownUps): GrownUps {
  const idOf = new Map(theirs.people.map((person) => [
    person.id,
    mine.people.find((known) => known.id === person.id || sameName(known.name, person.name))?.id ?? person.id,
  ]));
  return normalizeGrownUps({
    ...mine,
    // This phone's people first: beyond the limit the other phone's are left out.
    people: [...mine.people, ...theirs.people.filter((person) => idOf.get(person.id) === person.id && !mine.people.some((known) => known.id === person.id))],
    sessions: [...theirs.sessions.map((session) => ({ ...session, person: idOf.get(session.person) ?? session.person })), ...mine.sessions],
  });
}
