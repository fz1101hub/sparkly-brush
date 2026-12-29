import type { Href } from "expo-router";

import type { TranslationKey } from "@/lib/i18n";
import type { SettingsGroup } from "@/lib/settings-groups";

/** The parts of the settings screen that can be reached one by one. */
export type SettingsSection =
  | "profiles" | "birthday" | "theme" | "visible" | "inclusion" | "village"
  | "length" | "companion" | "media" | "bedtime" | "manualBrush" | "holiday"
  | "reminders"
  | "language" | "general" | "parentLock" | "privacy" | "guide" | "wipe";

export type SettingsTarget =
  | { group: SettingsGroup; section: SettingsSection }
  | { route: Href };

export type SettingsEntry = {
  id: string;
  title: TranslationKey;
  /** Other words people look for, separated by commas; not shown. */
  words: TranslationKey | null;
} & SettingsTarget;

export const SETTINGS_INDEX: readonly SettingsEntry[] = [
  { id: "profiles", title: "familyPicker.title", words: "find.words.profiles", group: "child", section: "profiles" },
  { id: "birthday", title: "birthday.title", words: "find.words.birthday", group: "child", section: "birthday" },
  { id: "theme", title: "themePicker.title", words: "find.words.theme", group: "child", section: "theme" },
  { id: "visible", title: "visible.title", words: "find.words.visible", group: "child", section: "visible" },
  { id: "inclusion", title: "inclusion.title", words: "find.words.inclusion", group: "child", section: "inclusion" },
  { id: "village", title: "village.settings.title", words: "find.words.village", group: "child", section: "village" },
  { id: "length", title: "sessionLength.title", words: "find.words.length", group: "brushing", section: "length" },
  { id: "companion", title: "companion.title", words: "find.words.companion", group: "brushing", section: "companion" },
  { id: "voiceMessage", title: "find.voiceMessage", words: "find.words.voiceMessage", group: "brushing", section: "media" },
  { id: "mirror", title: "mirror.setting", words: "find.words.mirror", group: "brushing", section: "media" },
  { id: "bedtime", title: "bedtime.title", words: "find.words.bedtime", group: "brushing", section: "bedtime" },
  { id: "manualBrush", title: "manualBrush.title", words: "find.words.manualBrush", group: "brushing", section: "manualBrush" },
  { id: "holiday", title: "holiday.title", words: "find.words.holiday", group: "brushing", section: "holiday" },
  { id: "reminders", title: "settingsGroups.reminders", words: "find.words.reminders", group: "reminders", section: "reminders" },
  { id: "language", title: "language.title", words: "find.words.language", group: "app", section: "language" },
  { id: "parentGate", title: "family.settings.parentGateTitle", words: "find.words.parentLock", group: "app", section: "general" },
  { id: "sounds", title: "family.settings.soundsTitle", words: "find.words.sounds", group: "app", section: "general" },
  { id: "music", title: "family.settings.musicTitle", words: "find.words.sounds", group: "app", section: "general" },
  { id: "haptics", title: "family.settings.hapticsTitle", words: "find.words.haptics", group: "app", section: "general" },
  { id: "parentLock", title: "parentLock.title", words: "find.words.parentLock", group: "app", section: "parentLock" },
  { id: "privacy", title: "privacy.title", words: "find.words.privacy", group: "app", section: "privacy" },
  { id: "guide", title: "find.guide", words: "find.words.guide", group: "app", section: "guide" },
  { id: "wipe", title: "wipe.title", words: "find.words.wipe", group: "app", section: "wipe" },
  { id: "backup", title: "family.nav.backup", words: "find.words.backup", route: "/(tabs)/backup" },
  { id: "backupLock", title: "lock.title", words: "find.words.lock", route: "/(tabs)/backup" },
  { id: "backupCheck", title: "backupCheck.title", words: "find.words.backupCheck", route: "/(tabs)/backup" },
  { id: "mergePhones", title: "find.mergePhones", words: "find.words.mergePhones", route: "/(tabs)/backup" },
  { id: "device", title: "tabs.toothbrush", words: "find.words.device", route: "/(tabs)/device" },
  { id: "history", title: "tabs.history", words: "find.words.history", route: "/(tabs)/history" },
  { id: "reports", title: "reports.open", words: "find.words.reports", route: "/(tabs)/reports" },
  { id: "booklet", title: "booklet.title", words: "find.words.booklet", route: "/(tabs)/dental-booklet" },
  { id: "questions", title: "questions.title", words: null, route: "/(tabs)/dental-booklet" },
  { id: "discomfort", title: "discomfort.title", words: "find.words.discomfort", route: "/(tabs)/dental-booklet" },
  { id: "firstAid", title: "firstAid.title", words: "find.words.firstAid", route: "/(tabs)/first-aid" },
  { id: "numbers", title: "numbers.title", words: "find.words.numbers", route: "/(tabs)/parent" },
  { id: "cure", title: "cure.title", words: "find.words.cure", route: "/(tabs)/cure" },
  { id: "health", title: "health.title", words: "find.words.health", route: "/(tabs)/health-card" },
  { id: "dayShare", title: "dayShare.title", words: "find.words.dayShare", route: "/(tabs)/day-share" },
  { id: "plaque", title: "plaque.title", words: "find.words.plaque", route: "/(tabs)/plaque-test" },
  { id: "snacks", title: "snacks.title", words: "find.words.snacks", route: "/(tabs)/snack-diary" },
  { id: "licence", title: "licence.title", words: "find.words.licence", route: "/(tabs)/licence" },
  { id: "modes", title: "modes.title", words: "find.words.modes", route: "/(tabs)/brush-modes" },
  { id: "tantrum", title: "tantrum.title", words: "find.words.tantrum", route: "/(tabs)/tantrum" },
  { id: "plush", title: "plush.title", words: "find.words.plush", route: "/(tabs)/plush-dentist" },
  { id: "capsule", title: "capsule.title", words: "find.words.capsule", route: "/(tabs)/time-capsule" },
  { id: "monster", title: "monster.title", words: "find.words.monster", route: "/(tabs)/my-monster" },
  { id: "hunt", title: "hunt.title", words: "find.words.hunt", route: "/(tabs)/treasure-hunt" },
  { id: "riddle", title: "riddle.title", words: "find.words.riddle", route: "/(tabs)/day-riddle" },
  { id: "visits", title: "visits.title", words: "find.words.visits", route: "/(tabs)/creature-visits" },
  { id: "theatre", title: "theatre.title", words: "find.words.theatre", route: "/(tabs)/puppet-theatre" },
  { id: "skip", title: "skip.title", words: "find.words.skip", route: "/(tabs)/skip-diary" },
  { id: "tour", title: "tour.title", words: "find.words.tour", route: "/(tabs)/world-tour" },
  { id: "paper", title: "paper.title", words: "find.words.paper", route: "/(tabs)/village-paper" },
  { id: "moon", title: "moon.title", words: "find.words.moon", route: "/(tabs)/moon-trip" },
  { id: "comic", title: "comic.title", words: "find.words.comic", route: "/(tabs)/comics" },
  { id: "band", title: "band.title", words: "find.words.band", route: "/(tabs)/brush-modes" },
  { id: "expenses", title: "expenses.title", words: "find.words.expenses", route: "/(tabs)/dental-booklet" },
  { id: "checkup", title: "checkup.open", words: "find.words.checkup", route: "/(tabs)/parent" },
  { id: "dentistVisit", title: "dentist.title", words: "find.words.dentistVisit", route: "/(tabs)/parent" },
  { id: "streakDays", title: "streakDays.title", words: "find.words.streakDays", route: "/(tabs)/parent" },
  { id: "rewards", title: "family.parent.rewardsTitle", words: "find.words.rewards", route: "/(tabs)/parent" },
  { id: "braces", title: "braces.title", words: "find.words.braces", route: "/(tabs)/braces" },
  { id: "grownUps", title: "grownUps.title", words: "find.words.grownUps", route: "/(tabs)/grown-ups" },
  { id: "familyQuiz", title: "familyQuiz.title", words: "find.words.familyQuiz", route: "/(tabs)/family-quiz" },
  { id: "homeVoices", title: "homeVoices.title", words: "find.words.homeVoices", route: "/(tabs)/home-voices" },
  { id: "familyStories", title: "familyStories.title", words: "find.words.familyStories", route: "/(tabs)/family-stories" },
  { id: "habit", title: "habit.title", words: "find.words.habit", route: "/(tabs)/habit" },
  { id: "guest", title: "guest.name", words: "find.words.guest", route: "/(tabs)/siblings?guest=1" },
  { id: "overview", title: "overview.title", words: "find.words.overview", route: "/(tabs)/overview" },
  { id: "brushGuide", title: "brushGuide.title", words: "find.words.brushGuide", route: "/(tabs)/brushing-guide" },
  { id: "treatments", title: "treatment.title", words: "find.words.treatments", route: "/(tabs)/treatments" },
  { id: "courage", title: "courage.title", words: "find.words.courage", route: "/(tabs)/courage" },
  { id: "visitCalendar", title: "visitCalendar.title", words: "find.words.visitCalendar", route: "/(tabs)/parent" },
  { id: "year", title: "year.title", words: "find.words.year", route: "/(tabs)/year" },
  { id: "storyBook", title: "storyBook.title", words: "find.words.storyBook", route: "/(tabs)/family-stories" },
  { id: "ownSong", title: "ownSong.title", words: "find.words.ownSong", group: "brushing", section: "companion" },
  { id: "newPhone", title: "newPhone.title", words: "find.words.newPhone", route: "/(tabs)/new-phone" },
  { id: "babysitter", title: "babysitter.open", words: "find.words.babysitter", route: "/(tabs)/babysitter" },
];

/** Lower case, no accents: «papà», «Papa» and «PAPÀ» are the same word. */
export function foldText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/ł/g, "l")
    .replace(/ß/g, "ss")
    .replace(/œ/g, "oe")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

/** Arabic writes the article (and «and», «with», «for» before it) in one piece with the word. */
const wordsOf = (text: string) =>
  foldText(text).split(/[^\p{L}\p{N}]+/u).map((word) => word.replace(/^[وبل]?ال(?=\p{L}{2})/u, "")).filter(Boolean);

/**
 * The entries where every typed word begins a word of the title or of its other words; those found
 * in the title come first.
 */
export function searchSettings(query: string, t: (key: TranslationKey) => string, index: readonly SettingsEntry[] = SETTINGS_INDEX): SettingsEntry[] {
  const typed = wordsOf(query);
  if (!typed.length) return [];
  const matches = (words: readonly string[]) => typed.every((part) => words.some((word) => word.startsWith(part)));
  const found = index.flatMap((entry) => {
    const title = wordsOf(t(entry.title));
    if (matches(title)) return [{ entry, rank: 0 }];
    return matches([...title, ...wordsOf(entry.words ? t(entry.words) : "")]) ? [{ entry, rank: 1 }] : [];
  });
  return found.sort((first, second) => first.rank - second.rank).map(({ entry }) => entry);
}
