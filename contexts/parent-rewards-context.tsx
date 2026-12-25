import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { useBrush } from "@/contexts/brush-context";
import { useI18n } from "@/contexts/locale-context";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { useRestoreActive } from "@/hooks/use-restore-active";
import { localDateKey } from "@/lib/day-progress";
import { computeLifetimeBrushlingStats } from "@/lib/lifetime-progress";
import {
  MAX_PARENT_REWARD_TITLE_LENGTH,
  MAX_PARENT_REWARDS,
  parentRewardProgress,
  parentRewardProgressFromMetrics,
  restartOpenRewards,
  type ParentReward,
  type ParentRewardProgress,
  type ParentRewardRequirement,
  getParentRewardsStorage,
} from "@/lib/parent-rewards";

type ParentRewardsContextValue = {
  rewards: ParentRewardProgress[];
  definitions: ParentReward[];
  nextReward: ParentRewardProgress | null;
  ready: boolean;
  addReward: (title: string, requirement: ParentRewardRequirement, target: number) => Promise<void>;
  removeReward: (id: string) => Promise<void>;
  markDelivered: (id: string) => Promise<void>;
  restoreRewards: (rewards: ParentReward[]) => Promise<void>;
  /** To call after the history was cleared. */
  restartAfterHistoryReset: () => Promise<void>;
};

const ParentRewardsContext = createContext<ParentRewardsContextValue | null>(null);

export function ParentRewardsProvider({ children }: PropsWithChildren) {
  // Captured at mount: a late write after a child switch must stay in this child's records.
  const store = useRef(getParentRewardsStorage());
  const { history, lifetimeProgress, demoMode } = useBrush();
  const today = useCurrentDayTimestamp();
  const restoring = useRestoreActive();
  const [definitions, setDefinitions] = useState<ParentReward[]>([]);
  const [ready, setReady] = useState(false);

  const current = useRef<ParentReward[]>([]);
  const loaded = useRef(false);
  const writes = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    void store.current.loadParentRewards()
      .then((saved) => {
        if (loaded.current) return;
        loaded.current = true;
        current.current = saved;
        setDefinitions(saved);
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  /**
   * One change at a time on the latest list, saved first and shown after: a failed write must not
   * leave on screen a reward that is gone at the next start, and a list that could not be read is
   * read again before anything is written over it.
   */
  const change = useCallback((update: (previous: ParentReward[]) => ParentReward[]): Promise<void> => {
    const operation = writes.current.catch(() => undefined).then(async () => {
      if (!loaded.current) current.current = await store.current.loadParentRewards();
      loaded.current = true;
      const next = update(current.current);
      await store.current.saveParentRewards(next);
      current.current = next;
      setDefinitions(next);
    });
    writes.current = operation;
    return operation;
  }, []);

  const rewards = useMemo(
    () => definitions.map((reward) => demoMode
      ? parentRewardProgress(reward, history)
      : parentRewardProgressFromMetrics(reward, {
        completedSessions: lifetimeProgress.completedSessions,
        perfectDays: lifetimeProgress.perfectDays,
        longestStreakDays: lifetimeProgress.longestStreakDays,
        currentStreakDays: computeLifetimeBrushlingStats(lifetimeProgress, today).currentStreakDays,
        lastCompletedDateKey: lifetimeProgress.lastCompletedDateKey,
      })),
    [definitions, demoMode, history, lifetimeProgress, today],
  );

  // A goal reached stays reached (a streak may break before the parent hands the reward over).
  useEffect(() => {
    // During a restore the rewards are already the file's, but the totals are still the old ones.
    if (demoMode || !ready || restoring) return;
    const reached = new Set(rewards.filter((reward) => reward.unlocked && reward.baseline && !reward.reachedAt).map((reward) => reward.id));
    if (!reached.size) return;
    void change((previous) => previous.map((reward) => (reached.has(reward.id) ? { ...reward, reachedAt: Date.now() } : reward))).catch(() => undefined);
  }, [change, demoMode, ready, restoring, rewards]);

  const nextReward = useMemo(
    () => rewards.find((reward) => !reward.deliveredAt) ?? null,
    [rewards],
  );

  const addReward = useCallback(async (
    title: string,
    requirement: ParentRewardRequirement,
    target: number,
  ) => {
    const cleanTitle = title.trim().slice(0, MAX_PARENT_REWARD_TITLE_LENGTH);
    if (!cleanTitle || target < 1) return;
    await change((previous) => {
      // Told to the caller: a goal the child proposed must not disappear without becoming a reward.
      if (previous.length >= MAX_PARENT_REWARDS) throw new Error("Troppi premi");
      return [
        ...previous,
        {
          id: "parent-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
          title: cleanTitle,
          requirement,
          target,
          createdAt: Date.now(),
          deliveredAt: null,
          baseline: {
            completedSessions: lifetimeProgress.completedSessions,
            perfectDays: lifetimeProgress.perfectDays,
            dayKey: localDateKey(Date.now()),
          },
        },
      ];
    });
  }, [change, lifetimeProgress]);

  const removeReward = useCallback(
    (id: string) => change((previous) => previous.filter((reward) => reward.id !== id)),
    [change],
  );

  const markDelivered = useCallback(async (id: string) => {
    if (demoMode) return;
    await change((previous) => previous.map((reward) => reward.id === id ? { ...reward, deliveredAt: Date.now() } : reward));
  }, [change, demoMode]);

  const restoreRewards = useCallback((restored: ParentReward[]) => change(() => restored), [change]);

  const restartAfterHistoryReset = useCallback(
    () => change((previous) => restartOpenRewards(previous, localDateKey(Date.now()))),
    [change],
  );

  const value = useMemo(() => ({ rewards, definitions, nextReward, ready, addReward, removeReward, markDelivered, restoreRewards, restartAfterHistoryReset }), [
    addReward,
    definitions,
    markDelivered,
    nextReward,
    ready,
    removeReward,
    restartAfterHistoryReset,
    restoreRewards,
    rewards,
  ]);

  return <ParentRewardsContext.Provider value={value}>{children}</ParentRewardsContext.Provider>;
}

export function useParentRewards(): ParentRewardsContextValue {
  const { t } = useI18n();
  const value = useContext(ParentRewardsContext);
  if (!value) throw new Error(t("family.rewards.contextError"));
  return value;
}
