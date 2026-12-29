import { mergeBands } from "@/lib/brush-band";
import { mergeCures } from "@/lib/cure";
import type { Extras } from "@/lib/extras";
import type { FamilyBackupFile } from "@/lib/family-backup-format";
import { MAX_FAMILY_PROFILES, type ChildProfile } from "@/lib/family-profiles";
import { mergeHabits } from "@/lib/habit";
import { mergeHealthCards } from "@/lib/health-card";
import { normalizeGrownUps, type GrownUps } from "@/lib/grown-ups";
import { newQuestions, MAX_FAMILY_QUESTIONS, type FamilyQuiz } from "@/lib/family-quiz";
import { MAX_FAMILY_STORIES, newStories, type FamilyStories } from "@/lib/family-stories";
import { MAX_HOME_READINGS, newReadings, type HomeVoices } from "@/lib/home-voices";
import { mergeMonthStatLists, type ClinicHeader, type DentalRecord } from "@/lib/reports";
import { mergeSkipDiaries } from "@/lib/skip-diary";
import { mergeSnackDiaries } from "@/lib/snack-diary";
import { mergeCapsules } from "@/lib/time-capsule";
import { mergeHunts } from "@/lib/treasure-hunt";
import type { VillageState } from "@/lib/village";
import { mergeTours } from "@/lib/world-tour";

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

/** By field, unless they are two different clinics: this phone can have only the number to call. */
export function mergeClinics(mine: ClinicHeader, theirs: ClinicHeader): ClinicHeader {
  if (mine.name && theirs.name && !sameName(mine.name, theirs.name)) return mine;
  return { name: mine.name || theirs.name, address: mine.address || theirs.address, phone: mine.phone || theirs.phone };
}

/** The same visit confirmed on both phones has two ids: one is kept, with the note it has. */
function mergeRecords(mine: readonly DentalRecord[], theirs: readonly DentalRecord[]): DentalRecord[] {
  const records = [...mine];
  for (const record of theirs) {
    if (records.some((item) => item.id === record.id)) continue;
    const twin = record.kind === "visit" ? records.findIndex((item) => item.kind === "visit" && item.day === record.day) : -1;
    if (twin < 0 || (record.note && records[twin].note && records[twin].note !== record.note)) records.push(record);
    else if (record.note) records[twin] = { ...records[twin], note: record.note };
  }
  return records;
}

/** The later visit, as the earlier one may already have been; not one that is in the booklet. */
function mergeVisits(mine: Extras["dentistVisit"], theirs: Extras["dentistVisit"], records: readonly DentalRecord[]): Extras["dentistVisit"] {
  // The same visit, with the time written on the other phone only.
  if (mine && !mine.time && theirs?.time && theirs.day === mine.day) return mergeVisits({ ...mine, time: theirs.time }, null, records);
  const open = [mine, theirs].filter((visit) => visit !== null && !records.some((record) => record.kind === "visit" && record.day === visit.day));
  return open.reduce((latest, visit) => (!latest || visit!.day > latest.day ? visit : latest), null);
}

export function mergeExtras(mine: Extras, theirs: Extras): Extras {
  const sameDay = mine.offlineToday && theirs.offlineToday && mine.offlineToday.day === theirs.offlineToday.day;
  const dentalRecords = mergeRecords(mine.dentalRecords, theirs.dentalRecords);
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
    dentalRecords,
    discomforts: unionBy(mine.discomforts, theirs.discomforts, (item) => item.id),
    dentistQuestions: unionBy(mine.dentistQuestions, theirs.dentistQuestions, (item) => item.id)
      .map((question) => (asked.has(question.id) ? { ...question, asked: true } : question)),
    checkupMonths: mine.checkupMonths ?? theirs.checkupMonths,
    dentalExpenses: unionBy(mine.dentalExpenses, theirs.dentalExpenses, (item) => item.id),
    // The audio stays on its phone: here the title says which song to choose again.
    ownSong: mine.ownSong ?? theirs.ownSong,
    doctorPhone: mine.doctorPhone || theirs.doctorPhone,
    habit: mergeHabits(mine.habit, theirs.habit),
    cures: mergeCures(mine.cures, theirs.cures),
    healthCard: mergeHealthCards(mine.healthCard, theirs.healthCard),
    plaqueTests: unionBy(mine.plaqueTests, theirs.plaqueTests, (item) => item.id),
    snackDiary: mergeSnackDiaries(mine.snackDiary, theirs.snackDiary),
    licence: { ...theirs.licence, ...mine.licence },
    plushVisits: unionBy(mine.plushVisits, theirs.plushVisits, (item) => item.id),
    backwardsDays: union(mine.backwardsDays, theirs.backwardsDays),
    capsules: mergeCapsules(mine.capsules, theirs.capsules),
    monster: mine.monster ?? theirs.monster,
    hunt: mergeHunts(mine.hunt, theirs.hunt),
    riddleWins: union(mine.riddleWins, theirs.riddleWins),
    visits: unionBy(mine.visits, theirs.visits, (item) => item.id),
    visitsSent: union(mine.visitsSent, theirs.visitsSent),
    skipDiary: mergeSkipDiaries(mine.skipDiary, theirs.skipDiary),
    tour: mergeTours(mine.tour, theirs.tour),
    band: mergeBands(mine.band, theirs.band),
    comics: unionBy(mine.comics, theirs.comics, (item) => item.id),
    birthday: mine.birthday ?? theirs.birthday,
    creatureNames: { ...theirs.creatureNames, ...mine.creatureNames },
    ageGroup: mine.ageGroup ?? theirs.ageGroup,
    babysitterNote: mine.babysitterNote || theirs.babysitterNote,
    clinic: mergeClinics(mine.clinic, theirs.clinic),
    courageSeen: union(mine.courageSeen, theirs.courageSeen),
    dentistVisit: mergeVisits(mine.dentistVisit, theirs.dentistVisit, dentalRecords),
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

/** `count`: new here; `room`: how many of them there is place for. */
export type Room = { count: number; room: number };
/** Said before joining: what does not fit would be left out without a word. null: everything fits. */
export function familyRoom(
  mine: { quiz: FamilyQuiz; stories: FamilyStories; voices: HomeVoices },
  file: Pick<FamilyBackupFile, "familyQuiz" | "familyStories" | "homeVoices">,
): { quiz: Room | null; stories: Room | null; voices: Room | null } {
  const room = (count: number, max: number, here: number) => (count > max - here ? { count, room: Math.max(0, max - here) } : null);
  return {
    quiz: room(file.familyQuiz ? newQuestions(mine.quiz, file.familyQuiz).length : 0, MAX_FAMILY_QUESTIONS, mine.quiz.questions.length),
    stories: room(file.familyStories ? newStories(mine.stories, file.familyStories).length : 0, MAX_FAMILY_STORIES, mine.stories.stories.length),
    voices: room(newReadings(mine.voices, file.homeVoices ?? []).length, MAX_HOME_READINGS, mine.voices.readings.length),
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
