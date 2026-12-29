import { isBrushlingId, type BrushlingId } from "@/lib/brushlings";
import { EMPTY_AWARDS, normalizeAwards, type AlbumAwards } from "@/lib/album";
import { DEFAULT_AVATAR, normalizeAvatar, type Avatar } from "@/lib/avatar";
import { ZONE_COUNT, type ZoneSeconds } from "@/lib/handle-zones";
import { normalizeBirthday } from "@/lib/birthday";
import { cleanCreatureName } from "@/lib/creature-name";
import { DEFAULT_BAND, normalizeBand, type BrushBand } from "@/lib/brush-band";
import { normalizeComics, type Comic } from "@/lib/comics";
import { normalizeSentVisits, normalizeVisits, type CreatureVisit } from "@/lib/creature-visits";
import { BEDTIME_ITEMS, type BedtimeDone, type BedtimeItem } from "@/lib/bedtime";
import { EPISODES } from "@/lib/learning/serial-story";
import { AGE_GROUPS, DENTIST_NOTICE_DAYS, type AgeGroup, type DentistVisit } from "@/lib/dental-care";
import { cleanLine, normalizeDiscomforts, normalizeQuestions, type DentistQuestion, type Discomfort } from "@/lib/dental-notes";
import { CHECKUP_MONTHS, normalizeExpenses, type CheckupMonths, type DentalExpense } from "@/lib/dental-plan";
import { COMMENTATORS, type CommentatorId } from "@/lib/brush-modes";
import { normalizeCures, type Cure } from "@/lib/cure";
import { normalizeMonster, type DrawnMonster } from "@/lib/drawn-monster";
import { MAX_PHONE_LENGTH } from "@/lib/first-aid";
import { normalizeHabit, type Habit } from "@/lib/habit";
import { EMPTY_HEALTH_CARD, normalizeHealthCard, type HealthCard } from "@/lib/health-card";
import { normalizeLicence, type Licence } from "@/lib/licence";
import { GOAL_IDS, GOAL_TARGETS, type GoalId, type GoalProposal, type GoalTarget } from "@/lib/milestones";
import { normalizeOwnSong, type OwnSong } from "@/lib/own-song";
import { normalizePlaqueTests, type PlaqueTest } from "@/lib/plaque";
import { normalizePlushVisits, type PlushVisit } from "@/lib/plush-dentist";
import { normalizeSnackDiary, type SnackDiary } from "@/lib/snack-diary";
import { normalizeCapsules, type Capsule } from "@/lib/time-capsule";
import { normalizeSkipDiary, type SkipDiary } from "@/lib/skip-diary";
import { normalizeHunt, type TreasureHunt } from "@/lib/treasure-hunt";
import { normalizeTour, type WorldTour } from "@/lib/world-tour";
import { createProfileStorage, createProfileStore } from "@/lib/profile-scope";
import { normalizeVoiceMessage, type VoiceMessage } from "@/lib/voice-message";
import { normalizeHiddenFeatures, type HideableFeature } from "@/lib/visible-features";
import { cleanClinic, EMPTY_CLINIC, normalizeMonthStats, type ClinicHeader, type DentalRecord, type DentalRecordKind, type MonthStat } from "@/lib/reports";

export { cleanCreatureName, MAX_NAME_LENGTH } from "@/lib/creature-name";
export type { DentalRecordKind } from "@/lib/reports";
export const DENTAL_RECORD_KINDS: readonly DentalRecordKind[] = ["visit", "sealant", "fluoride", "ortho"];
export const MAX_DENTAL_NOTE = 200;
const MAX_DENTAL_RECORDS = 100;

/**
 * Small per-child settings and records added on 27 October 2026 (one record per profile, part of
 * the complete backup): forgiven days of the streak, the session length chosen by the parent and
 * the names the child gave to the creatures.
 */
export const EXTRAS_KEY = "brushlings.extras.v1";

/** "offline": brushed without the phone (voce 62), counts as a brushing day for the streak. */
export type ProtectedReason = "sick" | "holiday" | "offline";
export type ProtectedDay = { day: string; reason: ProtectedReason };

/** Seconds of the timer session; the parent shortens it for the youngest, then grows it to 2 minutes. */
export const SESSION_SECONDS_OPTIONS = [60, 90, 120] as const;
export type SessionSeconds = (typeof SESSION_SECONDS_OPTIONS)[number];

export const MAX_NOTE_LENGTH = 400;
const MAX_PROTECTED_DAYS = 120;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export type Extras = {
  version: 1;
  protectedDays: ProtectedDay[];
  sessionSeconds: SessionSeconds;
  creatureNames: Partial<Record<BrushlingId, string>>;
  /** For the toothpaste advice (voce 58); null until the parent chooses. */
  ageGroup: AgeGroup | null;
  /** The parent's note in the babysitter guide (voce 34). */
  babysitterNote: string;
  /** Next dentist visit (voce 32) and how many days before it the reminder arrives. */
  dentistVisit: DentistVisit | null;
  /** Days of the visits whose courage medal the child already saw. */
  courageSeen: string[];
  /** Days the surprise extra step was done (voce 56). */
  extraStepDays: string[];
  /** «Spazzoliamo insieme» (voce 27): the parent's timer next to the child's. */
  brushTogether: boolean;
  /** Day the brush head was last replaced (voce 35); null until the parent records it. */
  headChangedOn: string | null;
  /** The same for a manual toothbrush; null while the family does not use the reminder. */
  manualBrushOn: string | null;
  /** Sunday and seasonal stickers of the album (voci 14 e 15). */
  album: AlbumAwards;
  /** Mondays of the weeks whose challenge was won (voce 51) and whose family boss was beaten (voce 13). */
  challengeWins: string[];
  bossWins: string[];
  /** "YYYY-MM" of the perfect months (voce 12). */
  perfectMonths: string[];
  /** First day of the guided first week (voce 18); skipped for children who already brushed. */
  discoveryStart: string | null;
  discoverySkipped: boolean;
  /** The goal the child proposed, waiting for the parent (voce 19). */
  goalProposal: GoalProposal | null;
  /** Header of the dental practice on the printed report (voce 30). */
  clinic: ClinicHeader;
  /** The dental booklet (voce 64). */
  dentalRecords: DentalRecord[];
  /** The diary of the discomforts and the questions for the next visit. */
  discomforts: Discomfort[];
  dentistQuestions: DentistQuestion[];
  /** Months between two check-ups, as the dentist said; null until the parent chooses. */
  checkupMonths: CheckupMonths | null;
  /** What the family paid at the dentist's. */
  dentalExpenses: DentalExpense[];
  /** A second number of the first-aid page, next to the dentist's (`clinic.phone`). */
  doctorPhone: string;
  /** The calendar to leave the pacifier or the thumb; null when not in use. */
  habit: Habit | null;
  /** MM-DD; null until the parent says it. */
  birthday: string | null;
  /** Monthly regularity kept for the long-term chart (voce 63). */
  monthStats: MonthStat[];
  /** Local days with a complete brushing: the smile streak is longer than the recent history. */
  brushedDays: string[];
  /** Local notification on Sunday evening with the weekly summary (voce 31). */
  weeklySummary: boolean;
  /** Company during the session (voci 8, 7 e 9) and the episodes of the serial story heard. */
  creatureVoice: boolean;
  serialStory: boolean;
  sessionSong: boolean;
  /** The family's own song for this child; the audio is a file on this phone only. */
  ownSong: OwnSong | null;
  serialHeard: number[];
  /** Bedtime missions turned on by the parent and those done tonight (voce 28). */
  bedtimeItems: BedtimeItem[];
  bedtimeDone: BedtimeDone | null;
  /** Holiday mode until this day included (voce 25). */
  vacationUntil: string | null;
  /** Inclusion (lotto 7): calm mode, pre-reader mode, legible font, high contrast, the child's avatar. */
  calmMode: boolean;
  preReader: boolean;
  legibleFont: boolean;
  highContrast: boolean;
  avatar: Avatar;
  /** Experimental handle features (lotto 11): zones from the handle, connect on opening. */
  handleZones: boolean;
  autoConnect: boolean;
  /** Seconds per zone of the last handle session with zone data (voce 11). */
  zoneSeconds: ZoneSeconds | null;
  /** Microphone and camera (lotto 10): the parent's voice message and the mirror while brushing. */
  voiceMessage: VoiceMessage | null;
  mirror: boolean;
  /** Extra activities the parent chose not to show to this child. */
  hiddenFeatures: HideableFeature[];
  /** The length that grows by itself: since when the current one, proposals on, and the pause after «Più avanti». */
  sessionSecondsSince: string | null;
  growthProposals: boolean;
  growthWaitUntil: string | null;
  /** For the dentist and the doctor: cures under way, health card, disclosing tablets, snack diary. */
  cures: Cure[];
  healthCard: HealthCard;
  plaqueTests: PlaqueTest[];
  snackDiary: SnackDiary | null;
  /** What the child learned for the toothbrush licence, and the toys visited as a dentist. */
  licence: Licence;
  plushVisits: PlushVisit[];
  /** Special brushings: the commentator, the evening sky, the days brushed backwards. */
  commentator: CommentatorId | null;
  nightSky: boolean;
  backwardsOff: boolean;
  backwardsDays: string[];
  /** Messages to open later and the child's own monster in place of the germ. */
  capsules: Capsule[];
  monster: DrawnMonster | null;
  /** The hunt under way in the house, the days whose riddle was guessed, the creatures that came to visit. */
  hunt: TreasureHunt | null;
  riddleWins: string[];
  visits: CreatureVisit[];
  /** The codes of this child's own creature: pasted here by mistake, they are recognised. */
  visitsSent: string[];
  /** Why the brushings of two weeks were skipped, the journey around the world, the band that plays. */
  skipDiary: SkipDiary | null;
  tour: WorldTour | null;
  band: BrushBand;
  /** The comics the child put together. */
  comics: Comic[];
  /** «Già fatto» on a reminder: today's brushings recorded by the parent without the phone. */
  offlineToday: { day: string; morning: boolean; evening: boolean } | null;
};

export const DEFAULT_EXTRAS: Extras = {
  version: 1,
  protectedDays: [],
  sessionSeconds: 120,
  creatureNames: {},
  ageGroup: null,
  babysitterNote: "",
  dentistVisit: null,
  courageSeen: [],
  extraStepDays: [],
  brushTogether: false,
  headChangedOn: null,
  manualBrushOn: null,
  album: EMPTY_AWARDS,
  challengeWins: [],
  bossWins: [],
  perfectMonths: [],
  discoveryStart: null,
  discoverySkipped: false,
  goalProposal: null,
  clinic: EMPTY_CLINIC,
  dentalRecords: [],
  discomforts: [],
  dentistQuestions: [],
  checkupMonths: null,
  dentalExpenses: [],
  doctorPhone: "",
  habit: null,
  birthday: null,
  monthStats: [],
  brushedDays: [],
  weeklySummary: false,
  creatureVoice: false,
  serialStory: false,
  sessionSong: false,
  ownSong: null,
  serialHeard: [],
  bedtimeItems: [],
  bedtimeDone: null,
  vacationUntil: null,
  calmMode: false,
  preReader: false,
  legibleFont: false,
  highContrast: false,
  avatar: DEFAULT_AVATAR,
  handleZones: false,
  autoConnect: false,
  zoneSeconds: null,
  voiceMessage: null,
  mirror: false,
  hiddenFeatures: [],
  sessionSecondsSince: null,
  growthProposals: true,
  growthWaitUntil: null,
  cures: [],
  healthCard: EMPTY_HEALTH_CARD,
  plaqueTests: [],
  snackDiary: null,
  licence: {},
  plushVisits: [],
  commentator: null,
  nightSky: false,
  backwardsOff: false,
  backwardsDays: [],
  capsules: [],
  monster: null,
  hunt: null,
  riddleWins: [],
  visits: [],
  visitsSent: [],
  skipDiary: null,
  tour: null,
  band: DEFAULT_BAND,
  comics: [],
  offlineToday: null,
};

/** Over two years, one short key a day. */
export const MAX_BRUSHED_DAYS = 800;

const dayKeys = (list: unknown, max = 104): string[] => Array.isArray(list)
  ? [...new Set(list.filter((day): day is string => typeof day === "string" && DAY_KEY.test(day)))].sort().slice(-max)
  : [];

const dayKeyOrNull = (value: unknown): string | null => (typeof value === "string" && DAY_KEY.test(value) ? value : null);

export function normalizeExtras(raw: unknown): Extras {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<Extras>;
  const byDay = new Map<string, ProtectedDay>();
  if (Array.isArray(value.protectedDays)) {
    for (const item of value.protectedDays) {
      const day = item as Partial<ProtectedDay> | null;
      if (day && typeof day.day === "string" && DAY_KEY.test(day.day) && (day.reason === "sick" || day.reason === "holiday" || day.reason === "offline")) {
        byDay.set(day.day, { day: day.day, reason: day.reason });
      }
    }
  }
  const names: Partial<Record<BrushlingId, string>> = {};
  if (value.creatureNames && typeof value.creatureNames === "object") {
    for (const [id, name] of Object.entries(value.creatureNames)) {
      if (isBrushlingId(id) && typeof name === "string" && cleanCreatureName(name)) names[id] = cleanCreatureName(name);
    }
  }
  return {
    version: 1,
    protectedDays: [...byDay.values()].sort((first, second) => first.day.localeCompare(second.day)).slice(-MAX_PROTECTED_DAYS),
    sessionSeconds: SESSION_SECONDS_OPTIONS.includes(value.sessionSeconds as SessionSeconds)
      ? (value.sessionSeconds as SessionSeconds)
      : 120,
    creatureNames: names,
    ageGroup: AGE_GROUPS.includes(value.ageGroup as AgeGroup) ? (value.ageGroup as AgeGroup) : null,
    babysitterNote: typeof value.babysitterNote === "string" ? value.babysitterNote.slice(0, MAX_NOTE_LENGTH) : "",
    dentistVisit:
      value.dentistVisit
      && typeof value.dentistVisit.day === "string"
      && DAY_KEY.test(value.dentistVisit.day)
      && DENTIST_NOTICE_DAYS.includes(value.dentistVisit.noticeDays)
        ? {
          day: value.dentistVisit.day,
          noticeDays: value.dentistVisit.noticeDays,
          ...(typeof value.dentistVisit.time === "string" && TIME.test(value.dentistVisit.time) ? { time: value.dentistVisit.time } : {}),
        }
        : null,
    courageSeen: dayKeys(value.courageSeen),
    extraStepDays: Array.isArray(value.extraStepDays)
      ? [...new Set(value.extraStepDays.filter((day): day is string => typeof day === "string" && DAY_KEY.test(day)))].sort().slice(-60)
      : [],
    brushTogether: value.brushTogether === true,
    headChangedOn: typeof value.headChangedOn === "string" && DAY_KEY.test(value.headChangedOn) ? value.headChangedOn : null,
    manualBrushOn: dayKeyOrNull(value.manualBrushOn),
    album: normalizeAwards(value.album),
    challengeWins: dayKeys(value.challengeWins),
    bossWins: dayKeys(value.bossWins),
    perfectMonths: Array.isArray(value.perfectMonths)
      ? [...new Set(value.perfectMonths.filter((month): month is string => typeof month === "string" && /^\d{4}-\d{2}$/.test(month)))].sort().slice(-120)
      : [],
    discoveryStart: typeof value.discoveryStart === "string" && DAY_KEY.test(value.discoveryStart) ? value.discoveryStart : null,
    discoverySkipped: value.discoverySkipped === true,
    goalProposal:
      value.goalProposal
      && GOAL_IDS.includes(value.goalProposal.goal as GoalId)
      && GOAL_TARGETS.includes(value.goalProposal.target as GoalTarget)
      && typeof value.goalProposal.proposedAt === "number"
        ? { goal: value.goalProposal.goal, target: value.goalProposal.target, proposedAt: value.goalProposal.proposedAt }
        : null,
    clinic: cleanClinic(value.clinic),
    dentalRecords: Array.isArray(value.dentalRecords)
      ? value.dentalRecords
        .filter((record): record is DentalRecord => Boolean(record)
          && typeof record.id === "string" && record.id.length > 0 && record.id.length <= 40
          && DENTAL_RECORD_KINDS.includes(record.kind)
          && typeof record.day === "string" && DAY_KEY.test(record.day))
        .map((record) => ({ id: record.id, kind: record.kind, day: record.day, note: typeof record.note === "string" ? record.note.slice(0, MAX_DENTAL_NOTE) : "" }))
        .slice(-MAX_DENTAL_RECORDS)
      : [],
    discomforts: normalizeDiscomforts(value.discomforts),
    dentistQuestions: normalizeQuestions(value.dentistQuestions),
    checkupMonths: CHECKUP_MONTHS.includes(value.checkupMonths as CheckupMonths) ? (value.checkupMonths as CheckupMonths) : null,
    dentalExpenses: normalizeExpenses(value.dentalExpenses),
    doctorPhone: cleanLine(value.doctorPhone, MAX_PHONE_LENGTH),
    habit: normalizeHabit(value.habit),
    birthday: normalizeBirthday(value.birthday),
    monthStats: normalizeMonthStats(value.monthStats),
    brushedDays: dayKeys(value.brushedDays, MAX_BRUSHED_DAYS),
    weeklySummary: value.weeklySummary === true,
    creatureVoice: value.creatureVoice === true,
    serialStory: value.serialStory === true,
    sessionSong: value.sessionSong === true,
    ownSong: normalizeOwnSong(value.ownSong),
    serialHeard: Array.isArray(value.serialHeard)
      ? [...new Set(value.serialHeard.filter((index): index is number => Number.isInteger(index) && index >= 0 && index < EPISODES.length))].sort((a, b) => a - b)
      : [],
    bedtimeItems: Array.isArray(value.bedtimeItems) ? [...new Set(value.bedtimeItems.filter((item): item is BedtimeItem => BEDTIME_ITEMS.includes(item)))] : [],
    bedtimeDone:
      value.bedtimeDone && typeof value.bedtimeDone.day === "string" && DAY_KEY.test(value.bedtimeDone.day) && Array.isArray(value.bedtimeDone.items)
        ? { day: value.bedtimeDone.day, items: [...new Set(value.bedtimeDone.items.filter((item): item is BedtimeItem => BEDTIME_ITEMS.includes(item)))] }
        : null,
    vacationUntil: typeof value.vacationUntil === "string" && DAY_KEY.test(value.vacationUntil) ? value.vacationUntil : null,
    calmMode: value.calmMode === true,
    preReader: value.preReader === true,
    legibleFont: value.legibleFont === true,
    highContrast: value.highContrast === true,
    avatar: normalizeAvatar(value.avatar),
    handleZones: value.handleZones === true,
    autoConnect: value.autoConnect === true,
    zoneSeconds:
      value.zoneSeconds && typeof value.zoneSeconds.day === "string" && DAY_KEY.test(value.zoneSeconds.day)
      && Array.isArray(value.zoneSeconds.seconds) && value.zoneSeconds.seconds.length === ZONE_COUNT
      && value.zoneSeconds.seconds.every((seconds) => Number.isFinite(seconds) && seconds >= 0 && seconds <= 3_600)
        ? { day: value.zoneSeconds.day, seconds: [...value.zoneSeconds.seconds] }
        : null,
    voiceMessage: normalizeVoiceMessage(value.voiceMessage),
    mirror: value.mirror === true,
    hiddenFeatures: normalizeHiddenFeatures(value.hiddenFeatures),
    sessionSecondsSince: dayKeyOrNull(value.sessionSecondsSince),
    growthProposals: value.growthProposals !== false,
    growthWaitUntil: dayKeyOrNull(value.growthWaitUntil),
    cures: normalizeCures(value.cures),
    healthCard: normalizeHealthCard(value.healthCard),
    plaqueTests: normalizePlaqueTests(value.plaqueTests),
    snackDiary: normalizeSnackDiary(value.snackDiary),
    licence: normalizeLicence(value.licence),
    plushVisits: normalizePlushVisits(value.plushVisits),
    commentator: COMMENTATORS.includes(value.commentator as CommentatorId) ? (value.commentator as CommentatorId) : null,
    nightSky: value.nightSky === true,
    backwardsOff: value.backwardsOff === true,
    backwardsDays: dayKeys(value.backwardsDays, 60),
    capsules: normalizeCapsules(value.capsules),
    monster: normalizeMonster(value.monster),
    hunt: normalizeHunt(value.hunt),
    riddleWins: dayKeys(value.riddleWins, 400),
    visits: normalizeVisits(value.visits),
    visitsSent: normalizeSentVisits(value.visitsSent),
    skipDiary: normalizeSkipDiary(value.skipDiary),
    tour: normalizeTour(value.tour),
    band: normalizeBand(value.band),
    comics: normalizeComics(value.comics),
    offlineToday:
      value.offlineToday && dayKeyOrNull(value.offlineToday.day)
        ? { day: value.offlineToday.day, morning: value.offlineToday.morning === true, evening: value.offlineToday.evening === true }
        : null,
  };
}

export const getExtrasStorage = createProfileStore((profileId: string) => {
  const storage = createProfileStorage(profileId);
  return {
    async load(): Promise<Extras> {
      const raw = await storage.getItem(EXTRAS_KEY);
      if (!raw) return { ...DEFAULT_EXTRAS };
      try {
        return normalizeExtras(JSON.parse(raw));
      } catch {
        return { ...DEFAULT_EXTRAS };
      }
    },
    async save(extras: Extras): Promise<void> {
      await storage.setItem(EXTRAS_KEY, JSON.stringify(normalizeExtras(extras)));
    },
  };
});
