import type { BrushSession } from "@/lib/brush-types";
import {
  isEvening,
  isMorning,
  localDateKey,
  longestCompletedDayStreak,
  parseLocalDateKey,
  uniqueCompletedDayKeys,
} from "@/lib/day-progress";
import {
  translateDynamic,
  type TranslationKey,
  type TranslationParams,
} from "@/lib/i18n";

export { longestCompletedDayStreak } from "@/lib/day-progress";

export type DailyMissionId = "morning" | "evening" | "double";
export type AchievementId =
  | "first-smile"
  | "five-adventures"
  | "ten-adventures"
  | "three-perfect-days"
  | "seven-day-streak";
export type DailyMissionStatus = {
  id: DailyMissionId;
  title: string;
  description: string;
  progress: number;
  target: number;
  rewardCoins: number;
  completed: boolean;
  icon: "wb-sunny" | "dark-mode" | "done-all";
};
export type AchievementStatus = {
  id: AchievementId;
  title: string;
  description: string;
  rewardCoins: number;
  unlocked: boolean;
  progress: number;
  target: number;
  icon: "auto-awesome" | "explore" | "emoji-events" | "calendar-month" | "local-fire-department";
};
export type DailyMissionSummary = {
  dateKey: string;
  missions: DailyMissionStatus[];
  completedCount: number;
  allCompleted: boolean;
  chestRewardCoins: number;
  earnedCoins: number;
};
export type MissionCenter = {
  today: DailyMissionSummary;
  achievements: AchievementStatus[];
  dailyBonusCoins: number;
  achievementBonusCoins: number;
  totalBonusCoins: number;
};
export type ProgressRewardDelta = {
  /** To show them in the app's language; the titles are the Italian ones kept in the ledger. */
  missionIds: DailyMissionId[];
  achievementIds: AchievementId[];
  missionTitles: string[];
  achievementTitles: string[];
  dailyBonusCoins: number;
  achievementBonusCoins: number;
  chestUnlocked: boolean;
  totalBonusCoins: number;
};
export type AchievementMetrics = {
  completedSessions: number;
  perfectDays: number;
  longestStreakDays: number;
};

type Translator = (key: TranslationKey, params?: TranslationParams) => string;
type StatusTextKeys = { title: TranslationKey; description: TranslationKey };

export const DAILY_MISSION_TEXT_KEYS = {
  morning: {
    title: "game.mission.morning.title",
    description: "game.mission.morning.description",
  },
  evening: {
    title: "game.mission.evening.title",
    description: "game.mission.evening.description",
  },
  double: {
    title: "game.mission.double.title",
    description: "game.mission.double.description",
  },
} as const satisfies Record<DailyMissionId, StatusTextKeys>;

export const ACHIEVEMENT_TEXT_KEYS = {
  "first-smile": {
    title: "game.achievement.first-smile.title",
    description: "game.achievement.first-smile.description",
  },
  "five-adventures": {
    title: "game.achievement.five-adventures.title",
    description: "game.achievement.five-adventures.description",
  },
  "ten-adventures": {
    title: "game.achievement.ten-adventures.title",
    description: "game.achievement.ten-adventures.description",
  },
  "three-perfect-days": {
    title: "game.achievement.three-perfect-days.title",
    description: "game.achievement.three-perfect-days.description",
  },
  "seven-day-streak": {
    title: "game.achievement.seven-day-streak.title",
    description: "game.achievement.seven-day-streak.description",
  },
} as const satisfies Record<AchievementId, StatusTextKeys>;

const text = (key: TranslationKey) => translateDynamic("it", key);
const missionText = (id: DailyMissionId) => ({
  title: text(DAILY_MISSION_TEXT_KEYS[id].title),
  description: text(DAILY_MISSION_TEXT_KEYS[id].description),
});
const achievementText = (id: AchievementId) => ({
  title: text(ACHIEVEMENT_TEXT_KEYS[id].title),
  description: text(ACHIEVEMENT_TEXT_KEYS[id].description),
});

export function localizeDailyMission(
  mission: DailyMissionStatus,
  t: Translator,
): DailyMissionStatus {
  const keys: StatusTextKeys = DAILY_MISSION_TEXT_KEYS[mission.id];
  return { ...mission, title: t(keys.title), description: t(keys.description) };
}

export function localizeAchievement(
  achievement: AchievementStatus,
  t: Translator,
): AchievementStatus {
  const keys: StatusTextKeys = ACHIEVEMENT_TEXT_KEYS[achievement.id];
  return {
    ...achievement,
    title: t(keys.title),
    description: t(keys.description),
  };
}

/** What a brushing completed, in the app's language. */
export function progressRewardNames(delta: ProgressRewardDelta, t: Translator): string[] {
  return [
    ...delta.missionIds.map((id) => t(DAILY_MISSION_TEXT_KEYS[id].title)),
    ...delta.achievementIds.map((id) => t(ACHIEVEMENT_TEXT_KEYS[id].title)),
  ];
}

const DAILY_CHEST_REWARD = 12;

export function computeDailyMissionSummaryFromCounts(
  dateKey: string,
  completedSessions: number,
  morningCompleted: boolean,
  eveningCompleted: boolean,
): DailyMissionSummary {
  const missions: DailyMissionStatus[] = [
    {
      id: "morning",
      ...missionText("morning"),
      progress: Number(morningCompleted),
      target: 1,
      rewardCoins: 5,
      completed: morningCompleted,
      icon: "wb-sunny",
    },
    {
      id: "evening",
      ...missionText("evening"),
      progress: Number(eveningCompleted),
      target: 1,
      rewardCoins: 5,
      completed: eveningCompleted,
      icon: "dark-mode",
    },
    {
      id: "double",
      ...missionText("double"),
      progress: Math.min(2, completedSessions),
      target: 2,
      rewardCoins: 8,
      completed: completedSessions >= 2,
      icon: "done-all",
    },
  ];
  const completedCount = missions.filter((mission) => mission.completed).length;
  const allCompleted = completedCount === missions.length;
  const earnedCoins =
    missions
      .filter((mission) => mission.completed)
      .reduce((total, mission) => total + mission.rewardCoins, 0) +
    (allCompleted ? DAILY_CHEST_REWARD : 0);
  return {
    dateKey,
    missions,
    completedCount,
    allCompleted,
    chestRewardCoins: DAILY_CHEST_REWARD,
    earnedCoins,
  };
}

function completeSessions(history: BrushSession[]): BrushSession[] {
  return history.filter((session) => session.completed);
}
function sessionsForDay(
  history: BrushSession[],
  dateKey: string,
): BrushSession[] {
  return completeSessions(history).filter(
    (session) => localDateKey(session.startedAt) === dateKey,
  );
}

export function computeDailyMissionSummary(
  history: BrushSession[],
  timestamp: number = Date.now(),
): DailyMissionSummary {
  const dateKey = localDateKey(timestamp);
  const sessions = sessionsForDay(history, dateKey);
  const morning = sessions.filter((session) => isMorning(session.startedAt)).length;
  const evening = sessions.filter((session) => isEvening(session.startedAt)).length;
  return computeDailyMissionSummaryFromCounts(dateKey, sessions.length, morning >= 1, evening >= 1);
}

function perfectDayCount(history: BrushSession[]): number {
  return uniqueCompletedDayKeys(history).filter((key) => {
    const timestamp = parseLocalDateKey(key).getTime();
    const summary = computeDailyMissionSummary(history, timestamp);
    const morning = summary.missions.find((mission) => mission.id === "morning")?.completed;
    const evening = summary.missions.find((mission) => mission.id === "evening")?.completed;
    return Boolean(morning && evening);
  }).length;
}

export function computeAchievementsFromMetrics(metrics: AchievementMetrics): AchievementStatus[] {
  return [
    {
      id: "first-smile",
      ...achievementText("first-smile"),
      rewardCoins: 10,
      unlocked: metrics.completedSessions >= 1,
      progress: Math.min(metrics.completedSessions, 1),
      target: 1,
      icon: "auto-awesome",
    },
    {
      id: "five-adventures",
      ...achievementText("five-adventures"),
      rewardCoins: 20,
      unlocked: metrics.completedSessions >= 5,
      progress: Math.min(metrics.completedSessions, 5),
      target: 5,
      icon: "explore",
    },
    {
      id: "ten-adventures",
      ...achievementText("ten-adventures"),
      rewardCoins: 30,
      unlocked: metrics.completedSessions >= 10,
      progress: Math.min(metrics.completedSessions, 10),
      target: 10,
      icon: "emoji-events",
    },
    {
      id: "three-perfect-days",
      ...achievementText("three-perfect-days"),
      rewardCoins: 30,
      unlocked: metrics.perfectDays >= 3,
      progress: Math.min(metrics.perfectDays, 3),
      target: 3,
      icon: "calendar-month",
    },
    {
      id: "seven-day-streak",
      ...achievementText("seven-day-streak"),
      rewardCoins: 50,
      unlocked: metrics.longestStreakDays >= 7,
      progress: Math.min(metrics.longestStreakDays, 7),
      target: 7,
      icon: "local-fire-department",
    },
  ];
}

export function computeAchievements(history: BrushSession[]): AchievementStatus[] {
  return computeAchievementsFromMetrics({
    completedSessions: completeSessions(history).length,
    perfectDays: perfectDayCount(history),
    longestStreakDays: longestCompletedDayStreak(history),
  });
}

export function computeLifetimeDailyBonusCoins(
  history: BrushSession[],
): number {
  return uniqueCompletedDayKeys(history).reduce(
    (total, key) =>
      total +
      computeDailyMissionSummary(history, parseLocalDateKey(key).getTime())
        .earnedCoins,
    0,
  );
}

export function computeMissionCenter(
  history: BrushSession[],
  timestamp: number = Date.now(),
): MissionCenter {
  const achievements = computeAchievements(history);
  const dailyBonusCoins = computeLifetimeDailyBonusCoins(history);
  const achievementBonusCoins = achievements
    .filter((achievement) => achievement.unlocked)
    .reduce((total, achievement) => total + achievement.rewardCoins, 0);
  return {
    today: computeDailyMissionSummary(history, timestamp),
    achievements,
    dailyBonusCoins,
    achievementBonusCoins,
    totalBonusCoins: dailyBonusCoins + achievementBonusCoins,
  };
}

export function computeProgressRewardDelta(
  history: BrushSession[],
  sessionId: string,
): ProgressRewardDelta | null {
  const session = history.find((item) => item.id === sessionId);
  if (!session || !session.completed) return null;
  const beforeHistory = history.filter((item) => item.id !== sessionId);
  const beforeDay = computeDailyMissionSummary(beforeHistory, session.startedAt);
  const afterDay = computeDailyMissionSummary(history, session.startedAt);
  const beforeAchievements = computeAchievements(beforeHistory);
  const afterAchievements = computeAchievements(history);
  const missions = afterDay.missions
    .filter((mission) => mission.completed)
    .filter((mission) => !beforeDay.missions.find((before) => before.id === mission.id)?.completed);
  const achievements = afterAchievements
    .filter((achievement) => achievement.unlocked)
    .filter((achievement) => !beforeAchievements.find((before) => before.id === achievement.id)?.unlocked);
  const dailyBonusCoins = Math.max(
    0,
    afterDay.earnedCoins - beforeDay.earnedCoins,
  );
  const beforeAchievementCoins = beforeAchievements
    .filter((achievement) => achievement.unlocked)
    .reduce((total, achievement) => total + achievement.rewardCoins, 0);
  const afterAchievementCoins = afterAchievements
    .filter((achievement) => achievement.unlocked)
    .reduce((total, achievement) => total + achievement.rewardCoins, 0);
  const achievementBonusCoins = Math.max(
    0,
    afterAchievementCoins - beforeAchievementCoins,
  );
  return {
    missionIds: missions.map((mission) => mission.id),
    achievementIds: achievements.map((achievement) => achievement.id),
    missionTitles: missions.map((mission) => mission.title),
    achievementTitles: achievements.map((achievement) => achievement.title),
    dailyBonusCoins,
    achievementBonusCoins,
    chestUnlocked: afterDay.allCompleted && !beforeDay.allCompleted,
    totalBonusCoins: dailyBonusCoins + achievementBonusCoins,
  };
}
