import * as Haptics from "expo-haptics";
import { AppState, Platform } from "react-native";
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  DEFAULT_LIVE_DATA,
  type BrushLiveData,
  type BrushSession,
  type ConnectionStatus,
  type DiagnosticLog,
  type LogLevel,
  type ScanTarget,
  type SonicareClient,
  type StoredDeviceSession,
  type SyncOptions,
  type ToothbrushDevice,
} from "@/lib/brush-types";
import { getBrushStorage } from "@/lib/brush-storage";
import { useOptionalExtras, useSessionSeconds } from "@/contexts/extras-context";
import { onHoliday } from "@/lib/bedtime";
import { localDateKey } from "@/lib/day-progress";
import { useOptionalFamily } from "@/contexts/family-context-value";
import { useI18n } from "@/contexts/locale-context";
import { useOptionalPreferences } from "@/contexts/preferences-context";
import {
  translateDynamic,
  type TranslationKey,
  type TranslationParams,
} from "@/lib/i18n";
import { DEFAULT_LOCALE } from "@/lib/locale-types";
import { SavedBrushings } from "@/lib/session-merge";
import { createSonicareClient } from "@/lib/sonicare-client";
import { isKnownSonicareMessage, localizeSonicareMessage } from "@/lib/sonicare-message-i18n";
import {
  createEmptyLifetimeProgress,
  deviceKey,
  pendingDeviceFallbacks,
  type LifetimeProgress,
  type LifetimeProgressEvent,
} from "@/lib/lifetime-progress";
import { LocalizedError } from "@/lib/localized-error";
import {
  getManualSessionStorage,
  MANUAL_TARGET_SECONDS,
  checkpointTarget,
  manualTargetFor,
  type ManualCheckpoint,
} from "@/lib/manual-session-storage";
import { getActiveProfileId } from "@/lib/profile-scope";
import { claimToothbrush, devicesOwnedByOthers, ownerOfToothbrush, transferToothbrush } from "@/lib/toothbrush-profile";

export type DemoSessionPeriod = "morning" | "evening" | "now";

type BrushTranslate = (
  key: TranslationKey,
  params?: TranslationParams,
) => string;

const fallbackTranslate: BrushTranslate = (key, params) =>
  translateDynamic(DEFAULT_LOCALE, key, params);

/** Keeps isolated provider tests backward-compatible while using active app i18n. */
function useBrushTranslation(): BrushTranslate {
  try {
    return useI18n().t;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "useI18n must be used inside LocaleProvider"
    ) {
      return fallbackTranslate;
    }
    throw error;
  }
}

type BrushContextValue = {
  status: ConnectionStatus;
  statusMessage: string;
  /** Raw client message behind `statusMessage`, or null for the generic status text. */
  statusDetail: string | null;
  adapterState: string;
  device: ToothbrushDevice | null;
  live: BrushLiveData;
  history: BrushSession[];
  realHistory: BrushSession[];
  lifetimeProgress: LifetimeProgress;
  progressEvent: LifetimeProgressEvent | null;
  historyReady: boolean;
  logs: DiagnosticLog[];
  isActive: boolean;
  activeElapsed: number;
  activeTarget: number;
  activeZone: number;
  manualActive: boolean;
  manualSaveError: string | null;
  hasPendingManualSession: boolean;
  isSavingManualSession: boolean;
  /** False until the guided-timer journal is read, or while it is unreadable. */
  manualRecoveryReady: boolean;
  /** The guided timer is writing its first checkpoint before starting or resuming. */
  manualStartPending: boolean;
  /** A guided session paused (app in background, closed or killed) that can be resumed. */
  recoveredManualSession: ManualCheckpoint | null;
  demoMode: boolean;
  demoSessionCount: number;
  isForgettingToothbrush: boolean;
  /** Handle remembered from the last connection: the only one scans connect to. */
  pairedDevice: ToothbrushDevice | null;
  connect: (options?: ConnectOptions) => Promise<void>;
  /** While the siblings' shared timer runs: no second timer and no change of child. Returns the release. */
  holdForSharedTimer: () => () => void;
  /** Adds the brushings of the other parent's phone that are not here yet; says how many. */
  addFromOtherPhone: (sessions: readonly BrushSession[]) => Promise<number>;
  disconnect: () => Promise<void>;
  forgetToothbrush: () => Promise<void>;
  /**
   * Gives the handle to another child (voce 50): this child's sessions are imported first, then
   * the sync position moves with the handle so the new owner only gets brushing from now on.
   */
  transferToothbrushTo: (profileId: string) => Promise<void>;
  /** A sibling's handle seen during the last scan (voce 37), to offer switching profile. */
  siblingHandle: { deviceId: string; ownerProfileId: string } | null;
  dismissSiblingHandle: () => void;
  syncLatest: () => Promise<void>;
  resyncSkippingGap: () => Promise<void>;
  startManual: () => Promise<void>;
  stopManual: () => Promise<void>;
  pauseManual: () => Promise<void>;
  resumeManual: () => Promise<void>;
  /** Drops a paused or unreadable guided session so a new one can start. */
  discardManualRecovery: () => Promise<void>;
  retryManualSession: () => Promise<void>;
  setDemoMode: (enabled: boolean) => Promise<void>;
  addDemoSession: (period: DemoSessionPeriod) => Promise<void>;
  generateDemoWeek: () => Promise<void>;
  clearDemoData: () => Promise<void>;
  restoreRealHistory: (history: BrushSession[], progress?: LifetimeProgress, restoreId?: string) => Promise<void>;
  reloadRealHistory: () => Promise<void>;
  adoptRestoredHistory: (history: BrushSession[], progress: LifetimeProgress) => void;
  clearAllHistory: () => Promise<void>;
};

export type ConnectOptions = {
  /** Pair a handle different from the remembered one (for example a sibling's). */
  replaceHandle?: boolean;
  /** Started by opening the app, not by a tap: no permission request, no vibration. */
  automatic?: boolean;
};

const BrushContext = createContext<BrushContextValue | null>(null);

export type BrushProviderProps = PropsWithChildren<{
  clientFactory?: typeof createSonicareClient;
  syncDelayMs?: number;
}>;

type PendingBleSync = {
  client: SonicareClient;
  deviceId: string;
  previous: BrushLiveData;
  startedAt: number;
  timer: ReturnType<typeof setTimeout> | null;
  running: Promise<void> | null;
  forceFallback: boolean;
  cancelSync: (() => void) | null;
};

const nowId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

function errorKey(error: unknown, fallback: TranslationKey): TranslationKey {
  return error instanceof LocalizedError ? error.key : fallback;
}

function localDayId(timestamp: number): string {
  const date = new Date(timestamp);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("");
}

function demoTimestamp(period: DemoSessionPeriod, base: Date = new Date()): number {
  if (period === "now") return base.getTime();
  const date = new Date(base);
  date.setHours(period === "morning" ? 8 : 20, 0, 0, 0);
  return date.getTime();
}

function makeDemoSession(id: string, startedAt: number): BrushSession {
  return {
    id,
    startedAt,
    rewardPolicy: "completed-only",
    durationSeconds: 120,
    targetSeconds: 120,
    completed: true,
    source: "demo",
  };
}

export function BrushProvider({
  children,
  clientFactory = createSonicareClient,
  syncDelayMs = 450,
}: BrushProviderProps) {
  const activeTranslate = useBrushTranslation();
  const hapticsEnabled = useOptionalPreferences()?.preferences.hapticsEnabled ?? true;
  const translateRef = useRef(activeTranslate);
  useEffect(() => {
    translateRef.current = activeTranslate;
  }, [activeTranslate]);
  const t = useCallback<BrushTranslate>(
    (key, params) => translateRef.current(key, params),
    [],
  );
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [statusDetail, setStatusDetail] = useState<string | null>(null);
  const [adapterState, setAdapterState] = useState("Unknown");
  const [device, setDevice] = useState<ToothbrushDevice | null>(null);
  const [pairedDevice, setPairedDevice] = useState<ToothbrushDevice | null>(null);
  const [live, setLive] = useState<BrushLiveData>(DEFAULT_LIVE_DATA);
  const [realHistory, setRealHistory] = useState<BrushSession[]>([]);
  const [lifetimeProgress, setLifetimeProgress] = useState<LifetimeProgress>(createEmptyLifetimeProgress);
  const [progressEvent, setProgressEvent] = useState<LifetimeProgressEvent | null>(null);
  const [demoHistory, setDemoHistory] = useState<BrushSession[]>([]);
  const [demoMode, setDemoModeState] = useState(false);
  const [historyReady, setHistoryReady] = useState(false);
  const [logs, setLogs] = useState<DiagnosticLog[]>([]);
  const [manualActive, setManualActive] = useState(false);
  const [manualElapsed, setManualElapsed] = useState(0);
  const [pendingManualSession, setPendingManualSession] =
    useState<BrushSession | null>(null);
  const [manualSaveErrorKey, setManualSaveErrorKey] =
    useState<TranslationKey | null>(null);
  const [isSavingManualSession, setIsSavingManualSession] = useState(false);
  const [isForgettingToothbrush, setIsForgettingToothbrush] = useState(false);
  const [siblingHandle, setSiblingHandle] = useState<{ deviceId: string; ownerProfileId: string } | null>(null);
  const [manualRecoveryReady, setManualRecoveryReady] = useState(false);
  const [manualStartPending, setManualStartPending] = useState(false);
  const [recoveredManualSession, setRecoveredManualSession] = useState<ManualCheckpoint | null>(null);

  // Captured at mount: the root remounts this provider when the child changes, and a late write
  // from the previous child must never land in the new child's records.
  const profileId = useRef(getActiveProfileId());
  const storage = useRef(getBrushStorage());
  const journal = useRef(getManualSessionStorage());
  const checkpoint = useRef<ManualCheckpoint | null>(null);
  const startingManual = useRef(false);

  const clientRef = useRef<SonicareClient | null>(null);
  const deviceRef = useRef<ToothbrushDevice | null>(null);
  const pairedDeviceRef = useRef<ToothbrushDevice | null>(null);
  const liveRef = useRef<BrushLiveData>(DEFAULT_LIVE_DATA);
  const liveSessionPeakRef = useRef<BrushLiveData | null>(null);
  const liveSessionStartRef = useRef(0);
  /** A timer shared with the siblings is running: it is one session for each of them. */
  const sharedTimerRef = useRef(false);
  const lifetimeProgressRef = useRef<LifetimeProgress>(createEmptyLifetimeProgress());
  const manualStartRef = useRef<number>(0);
  // Target of the running guided session, fixed when it starts: the parent's choice (voce 57).
  const chosenSessionSeconds = useSessionSeconds();
  // Holiday mode (voce 25): the handle left at home is not connected, so its data stays out.
  const extrasRecord = useOptionalExtras();
  const holidayUntil = extrasRecord?.extras.vacationUntil ?? null;
  const handleZones = extrasRecord?.extras.handleZones === true;
  const holidayRef = useRef(holidayUntil);
  useEffect(() => {
    holidayRef.current = holidayUntil;
  }, [holidayUntil]);
  const manualTargetRef = useRef<number>(MANUAL_TARGET_SECONDS);
  const [manualTarget, setManualTarget] = useState(MANUAL_TARGET_SECONDS);
  const manualActiveRef = useRef(false);
  const manualDemoModeRef = useRef(false);
  const manualSavedRef = useRef(false);
  const manualSavePromiseRef = useRef<Promise<boolean> | null>(null);
  const pendingBleSyncQueueRef = useRef<PendingBleSync[]>([]);
  const flushPendingBleSyncRef = useRef<(() => Promise<void>) | null>(null);
  const forgettingToothbrushRef = useRef(false);

  const history = demoMode ? demoHistory : realHistory;
  const registerProfileGuard = useOptionalFamily()?.registerGuard;
  // Read by the profile-switch guard, which runs outside render.
  const transitionState = useRef({ manualActive, live, pendingManualSession, isSavingManualSession, status });
  useEffect(() => {
    transitionState.current = { manualActive, live, pendingManualSession, isSavingManualSession, status };
  }, [isSavingManualSession, live, manualActive, pendingManualSession, status]);
  const manualSaveError = manualSaveErrorKey ? activeTranslate(manualSaveErrorKey) : null;
  const statusKeyByStatus: Record<ConnectionStatus, TranslationKey> = {
    idle: device
      ? "brush.client.disconnectedShort"
      : pairedDevice
        ? "brush.status.pairedReady"
        : "brush.status.ready",
    scanning: "brush.client.scanPrompt",
    connecting: "brush.client.connecting",
    connected: "brush.client.ready",
    unsupported: "brush.client.unsupported",
    error: "brush.client.connectionFailed",
  };
  const statusMessage = statusDetail
    ? localizeSonicareMessage(statusDetail, activeTranslate)
    : activeTranslate(statusKeyByStatus[status]);

  useEffect(() => {
    lifetimeProgressRef.current = lifetimeProgress;
  }, [lifetimeProgress]);

  const appendLog = useCallback(
    (
      level: LogLevel,
      message: string,
      translationKey?: TranslationKey,
      translationParams?: TranslationParams,
    ) => {
      setLogs((current) =>
        [
          {
            id: nowId(),
            at: Date.now(),
            level,
            message,
            translationKey,
            translationParams,
          },
          ...current,
        ].slice(0, 80),
      );
    },
    [],
  );

  const appendTranslatedLog = useCallback(
    (level: LogLevel, key: TranslationKey, params?: TranslationParams) =>
      appendLog(level, t(key, params), key, params),
    [appendLog, t],
  );

  const persistDeviceSessions = useCallback(
    async (stored: StoredDeviceSession[], capturedDeviceId?: string) => {
      const deviceId = capturedDeviceId ?? deviceRef.current?.id;
      if (!deviceId) throw new Error(t("brush.error.identityUnavailable"));
      const next = await storage.current.saveDeviceSessionsWithLifetime(deviceId, stored);
      lifetimeProgressRef.current = next.lifetimeProgress;
      setRealHistory(next.recentHistory);
      setLifetimeProgress(next.lifetimeProgress);
      if (next.event) setProgressEvent(next.event);
      return next;
    },
    [t],
  );

  useEffect(() => {
    let active = true;
    void Promise.all([
      storage.current.loadHistoryBundle(),
      storage.current.loadDemoHistory(),
      storage.current.loadDemoMode(),
      storage.current.loadLastDevice(),
    ])
      .then(
        ([
          savedHistory,
          savedDemoHistory,
          savedDemoMode,
          savedDevice,
        ]) => {
          setRealHistory(savedHistory.recentHistory);
          setLifetimeProgress(savedHistory.lifetimeProgress);
          setDemoHistory(savedDemoHistory);
          setDemoModeState(savedDemoMode);
          // A handle connected before this launch stays paired; a connection made in the
          // meantime has already replaced it.
          if (savedDevice && !pairedDeviceRef.current) {
            pairedDeviceRef.current = savedDevice;
            setPairedDevice(savedDevice);
          }
        },
      )
      .finally(() => setHistoryReady(true));

    // Read on its own: a damaged journal must not hide the history. While it stays unreadable
    // the guided timer waits for the parent to discard it rather than overwrite it.
    void journal.current.load()
      .then((saved) => {
        if (!active) return;
        checkpoint.current = saved;
        if (saved?.pending) {
          setPendingManualSession(saved.pending);
          setManualSaveErrorKey("brush.error.pendingManualSession");
          manualSavedRef.current = false;
        } else {
          setRecoveredManualSession(saved);
        }
        setManualRecoveryReady(true);
      })
      .catch((error: unknown) => {
        if (active) setManualSaveErrorKey(errorKey(error, "brush.error.manualJournalUnreadable"));
      });

    const applySavedSession = (next: Awaited<ReturnType<ReturnType<typeof getBrushStorage>["saveSessionWithLifetime"]>>) => {
      if (!active) return;
      setRealHistory(next.recentHistory);
      setLifetimeProgress(next.lifetimeProgress);
      if (next.event) setProgressEvent(next.event);
    };

    const saveLiveFallback = async (pending: PendingBleSync) => {
      const next = await storage.current.saveDeviceFallbackWithLifetime(pending.deviceId, {
        id: `ble-live:${pending.deviceId}:${pending.startedAt}`,
        startedAt: pending.startedAt,
        rewardPolicy: "completed-only",
        durationSeconds: pending.previous.elapsedSeconds,
        targetSeconds: pending.previous.routineSeconds,
        completed:
          pending.previous.elapsedSeconds >= Math.min(pending.previous.routineSeconds, 120) * 0.9,
        source: "device",
      });
      lifetimeProgressRef.current = next.lifetimeProgress;
      applySavedSession(next);
    };

    const pendingFromLiveData = (
      syncClient: SonicareClient,
      deviceId: string | undefined,
    ): PendingBleSync | null => {
      const snapshot = liveRef.current;
      const peak = liveSessionPeakRef.current ?? snapshot;
      if (!deviceId || !snapshot.isBrushing || peak.elapsedSeconds < 5) return null;
      return {
        client: syncClient,
        deviceId,
        previous: peak,
        startedAt: Math.min(liveSessionStartRef.current, Date.now() - peak.elapsedSeconds * 1000),
        timer: null,
        running: null,
        forceFallback: false,
        cancelSync: null,
      };
    };

    const enqueuePendingBleSync = (candidate: PendingBleSync): PendingBleSync => {
      const existing = pendingBleSyncQueueRef.current.find((pending) => (
        pending.deviceId === candidate.deviceId
        && Math.abs(pending.startedAt - candidate.startedAt) <= 2_000
        && Math.abs(pending.previous.elapsedSeconds - candidate.previous.elapsedSeconds) <= 1
        && pending.previous.routineSeconds === candidate.previous.routineSeconds
      ));
      if (existing) return existing;
      pendingBleSyncQueueRef.current.push(candidate);
      return candidate;
    };

    const runPendingBleSync = (pending: PendingBleSync, fallbackOnly = false): Promise<void> => {
      if (fallbackOnly) {
        pending.forceFallback = true;
        pending.cancelSync?.();
      }
      if (pending.running) return pending.running;
      if (pending.timer) {
        clearTimeout(pending.timer);
        pending.timer = null;
      }
      pending.running = (async () => {
        const position = pendingBleSyncQueueRef.current.indexOf(pending);
        const predecessors = position > 0
          ? pendingBleSyncQueueRef.current.slice(0, position)
          : [];
        for (const predecessor of predecessors) {
          await runPendingBleSync(predecessor, fallbackOnly);
        }
        // The live session must be durable even if the handle still exposes only
        // older records at this stop. Storage reconciles its eventual record.
        await saveLiveFallback(pending);
        let stored: StoredDeviceSession[] | null = null;
        if (!pending.forceFallback) {
          try {
            const cursor = lifetimeProgressRef.current.deviceCursors[deviceKey(pending.deviceId)] ?? null;
            stored = await Promise.race([
              pending.client.syncStoredSessionsSince(cursor),
              new Promise<null>((resolve) => {
                pending.cancelSync = () => resolve(null);
              }),
            ]);
          } catch (error) {
            const detail = error instanceof Error ? error.message : "";
            if (isKnownSonicareMessage(detail)) appendLog("warning", detail);
            else appendTranslatedLog("warning", "brush.error.bleRecordUnavailable");
          } finally {
            pending.cancelSync = null;
          }
        }
        if (stored?.length) {
          const persisted = await persistDeviceSessions(stored, pending.deviceId);
          if (persisted.supersededManualCount > 0) {
            appendTranslatedLog("info", "brush.log.manualSuperseded", { count: persisted.supersededManualCount });
          }
        }
        const fallbackId = `ble-live:${pending.deviceId}:${pending.startedAt}`;
        if (pendingDeviceFallbacks(lifetimeProgressRef.current, pending.deviceId)
          .some((fallback) => fallback.sessionId === fallbackId)) {
          appendTranslatedLog("warning", "brush.log.liveFallback");
        }
      })()
        .catch((error) => {
          const detail = error instanceof Error ? error.message : "";
          if (isKnownSonicareMessage(detail)) appendLog("error", detail);
          else appendTranslatedLog("error", "brush.error.bleSessionNotSaved");
        })
        .finally(() => {
          pendingBleSyncQueueRef.current = pendingBleSyncQueueRef.current.filter(
            (queued) => queued !== pending,
          );
        });
      return pending.running;
    };

    const client = clientFactory({
      onAdapterState: setAdapterState,
      onStatus: (next, message) => {
        setStatus(next);
        setStatusDetail(message && isKnownSonicareMessage(message) ? message : null);
      },
      onDevice: (next) => {
        if (!next) {
          const deviceId = deviceRef.current?.id;
          const livePending = pendingFromLiveData(client, deviceId);
          if (livePending) enqueuePendingBleSync(livePending);
          for (const pending of [...pendingBleSyncQueueRef.current]) {
            if (!pending.running) void runPendingBleSync(pending, true);
          }
          deviceRef.current = null;
          setDevice(null);
          setStatusDetail(null);
          liveRef.current = { ...DEFAULT_LIVE_DATA };
          liveSessionPeakRef.current = null;
          setLive({ ...DEFAULT_LIVE_DATA });
          return;
        }
        const previous = deviceRef.current;
        const merged = previous && previous.id === next.id ? { ...previous, ...next } : { ...next };
        deviceRef.current = merged;
        pairedDeviceRef.current = merged;
        setDevice(merged);
        setPairedDevice(merged);
        void storage.current.saveLastDevice(merged);
      },
      onLiveData: (next) => {
        const previous = liveRef.current;
        if (next.isBrushing) {
          if (!previous.isBrushing) liveSessionStartRef.current = Date.now() - next.elapsedSeconds * 1000;
          liveSessionPeakRef.current = {
            ...next,
            elapsedSeconds: Math.max(
              previous.isBrushing ? (liveSessionPeakRef.current?.elapsedSeconds ?? 0) : 0,
              next.elapsedSeconds,
            ),
          };
          if (!previous.isBrushing && manualActiveRef.current) {
            // Audit M4: the handle's own record replaces the guided timer, so it is not kept.
            manualActiveRef.current = false;
            manualSavedRef.current = true;
            setManualActive(false);
            setManualElapsed(0);
            const replaced = checkpoint.current;
            if (replaced && !replaced.pending) {
              checkpoint.current = null;
              void journal.current.clear().catch(() => {
                // Left in the journal, it comes back as a paused session the parent can discard.
              });
            }
            appendTranslatedLog("info", "brush.log.manualReplacedByHandle");
          }
        }
        liveRef.current = next;
        setLive(next);

        if (previous.isBrushing && !next.isBrushing) {
          const peak = liveSessionPeakRef.current ?? previous;
          liveSessionPeakRef.current = null;
          if (peak.elapsedSeconds < 5) return;
          const deviceId = deviceRef.current?.id;
          if (!deviceId) {
            appendTranslatedLog("error", "brush.error.bleSessionNoIdentity");
            return;
          }
          const pending: PendingBleSync = {
            client,
            deviceId,
            previous: peak,
            startedAt: Math.min(liveSessionStartRef.current, Date.now() - peak.elapsedSeconds * 1000),
            timer: null,
            running: null,
            forceFallback: false,
            cancelSync: null,
          };
          const queued = enqueuePendingBleSync(pending);
          if (queued === pending) {
            pending.timer = setTimeout(() => void runPendingBleSync(pending), syncDelayMs);
          }
          const firstPending = pendingBleSyncQueueRef.current[0];
          if (firstPending !== queued && !firstPending.running) void runPendingBleSync(firstPending);
        }
      },
      onLog: appendLog,
    });

    flushPendingBleSyncRef.current = async () => {
      const livePending = pendingFromLiveData(client, deviceRef.current?.id);
      if (livePending) enqueuePendingBleSync(livePending);
      for (const pending of [...pendingBleSyncQueueRef.current]) {
        await runPendingBleSync(pending, true);
      }
    };

    clientRef.current = client;
    void client.initialize();
    return () => {
      active = false;
      const flushPending = flushPendingBleSyncRef.current;
      if (flushPending) void flushPending();
      flushPendingBleSyncRef.current = null;
      client.destroy();
      clientRef.current = null;
    };
  }, [appendLog, appendTranslatedLog, clientFactory, persistDeviceSessions, syncDelayMs, t]);

  const persistManualSession = useCallback(
    (session: BrushSession): Promise<boolean> => {
      if (manualSavePromiseRef.current) return manualSavePromiseRef.current;
      setPendingManualSession(session);
      setManualSaveErrorKey(null);
      setIsSavingManualSession(true);
      const sessionIsDemo = session.source === "demo";
      const operation = (async () => {
        try {
          const pending: ManualCheckpoint = {
            version: 1,
            id: session.id,
            startedAt: session.startedAt,
            elapsedSeconds: Math.min(session.targetSeconds, session.durationSeconds),
            demo: sessionIsDemo,
            targetSeconds: session.targetSeconds,
            pending: session,
          };
          checkpoint.current = pending;
          await journal.current.save(pending);
          if (sessionIsDemo) {
            const next = await storage.current.saveDemoSession(session);
            setDemoHistory(next);
          } else {
            const next = await storage.current.saveSessionWithLifetime(session);
            setRealHistory(next.recentHistory);
            setLifetimeProgress(next.lifetimeProgress);
            if (next.event) setProgressEvent(next.event);
          }
          await journal.current.clear();
          checkpoint.current = null;
          setRecoveredManualSession(null);
          setPendingManualSession(null);
          setManualSaveErrorKey(null);
          setManualElapsed(0);
          appendTranslatedLog(
            session.completed ? "success" : "info",
            sessionIsDemo
              ? "brush.log.demoSessionSaved"
              : "brush.log.realSessionSaved",
            { duration: session.durationSeconds },
          );
          if (session.completed && Platform.OS !== "web" && hapticsEnabled) {
            void Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success,
            );
          }
          return true;
        } catch {
          manualSavedRef.current = false;
          setManualSaveErrorKey("brush.error.guidedSessionNotSaved");
          appendTranslatedLog("error", "brush.error.guidedSessionNotSaved");
          return false;
        } finally {
          setIsSavingManualSession(false);
          manualSavePromiseRef.current = null;
        }
      })();
      manualSavePromiseRef.current = operation;
      return operation;
    },
    [appendTranslatedLog, hapticsEnabled],
  );

  useEffect(() => {
    if (!manualActive) return;
    const refreshElapsed = () => {
      setManualElapsed(Math.min(manualTargetRef.current, Math.max(0, Math.floor(
        (Date.now() - manualStartRef.current) / 1_000,
      ))));
    };
    refreshElapsed();
    const timer = setInterval(refreshElapsed, 1_000);
    return () => clearInterval(timer);
  }, [manualActive]);

  useEffect(() => {
    if (!manualActive || !manualActiveRef.current || manualElapsed < manualTargetRef.current || manualSavedRef.current) return;
    manualSavedRef.current = true;
    manualActiveRef.current = false;
    setManualActive(false);
    const sessionIsDemo = manualDemoModeRef.current;
    const session: BrushSession = {
      id: checkpoint.current?.id ?? `${sessionIsDemo ? "demo-manual" : "manual"}-${manualStartRef.current}`,
      startedAt: checkpoint.current?.startedAt ?? manualStartRef.current,
      rewardPolicy: "completed-only",
      durationSeconds: manualElapsed,
      targetSeconds: manualTargetRef.current,
      completed: true,
      source: sessionIsDemo ? "demo" : "manual",
    };
    void persistManualSession(session);
  }, [manualActive, manualElapsed, persistManualSession]);

  // Checkpoint every second, so a closed or killed app can offer to resume the session.
  useEffect(() => {
    if (!manualActive || !manualActiveRef.current || !checkpoint.current || checkpoint.current.pending) return;
    const saved = { ...checkpoint.current, elapsedSeconds: manualElapsed };
    checkpoint.current = saved;
    void journal.current.save(saved).catch(() => {
      if (checkpoint.current !== saved || !manualActiveRef.current) return;
      manualActiveRef.current = false;
      setManualActive(false);
      setRecoveredManualSession(saved);
      setManualSaveErrorKey("brush.error.manualPausedNotSaved");
    });
  }, [manualActive, manualElapsed]);

  const pauseManual = useCallback(async () => {
    const current = checkpoint.current;
    if (!manualActiveRef.current || !current || current.pending) return;
    const elapsedSeconds = Math.min(manualTargetRef.current, Math.max(0, Math.floor(
      (Date.now() - manualStartRef.current) / 1_000,
    )));
    const saved = { ...current, elapsedSeconds };
    checkpoint.current = saved;
    manualActiveRef.current = false;
    setManualActive(false);
    setManualElapsed(elapsedSeconds);
    setRecoveredManualSession(saved);
    appendTranslatedLog("info", "brush.log.manualPaused");
    try {
      await journal.current.save(saved);
    } catch {
      setManualSaveErrorKey("brush.error.manualPausedNotSaved");
    }
  }, [appendTranslatedLog]);

  // Time spent with the app in the background is not brushing the child can be credited for.
  useEffect(() => {
    if (!manualActive) return;
    if (Platform.OS === "web") {
      if (typeof document === "undefined") return;
      const pause = () => {
        if (document.visibilityState === "hidden") void pauseManual();
      };
      document.addEventListener("visibilitychange", pause);
      return () => document.removeEventListener("visibilitychange", pause);
    }
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") void pauseManual();
    });
    return () => subscription.remove();
  }, [manualActive, pauseManual]);

  const disconnect = useCallback(async () => {
    await (clientRef.current?.disconnect() ?? Promise.resolve());
    await (flushPendingBleSyncRef.current?.() ?? Promise.resolve());
  }, []);

  // A child switch remounts this provider: nothing in flight may be cut off or land elsewhere.
  useEffect(() => registerProfileGuard?.(async () => {
    const current = transitionState.current;
    if (
      startingManual.current
      || current.manualActive
      || current.live.isBrushing
      || current.pendingManualSession
      || current.isSavingManualSession
      || sharedTimerRef.current
    ) {
      throw new LocalizedError("family.switch.error.sessionActive");
    }
    // A search can be left at any time: the handle found may be the very reason for switching.
    if (current.status === "connecting") {
      throw new LocalizedError("family.switch.error.connecting");
    }
    await disconnect();
  }), [registerProfileGuard, disconnect]);

  const forgetToothbrush = useCallback(async () => {
    if (forgettingToothbrushRef.current) {
      throw new Error(t("brush.error.forgettingInProgress"));
    }
    const deviceId = deviceRef.current?.id ?? pairedDeviceRef.current?.id;
    if (!deviceId) throw new Error(t("brush.error.connectHandleToReset"));
    forgettingToothbrushRef.current = true;
    setIsForgettingToothbrush(true);
    try {
      await disconnect();
      const next = await storage.current.forgetDeviceWithLifetime(deviceId);
      if (!deviceRef.current || deviceRef.current.id === deviceId) {
        deviceRef.current = null;
        setDevice(null);
        liveRef.current = { ...DEFAULT_LIVE_DATA };
        setLive({ ...DEFAULT_LIVE_DATA });
      }
      if (pairedDeviceRef.current?.id === deviceId) {
        pairedDeviceRef.current = null;
        setPairedDevice(null);
      }
      setRealHistory(next.recentHistory);
      setLifetimeProgress(next.lifetimeProgress);
      setProgressEvent(null);
      appendTranslatedLog("success", "brush.log.handleForgotten");
    } catch (error) {
      const detail = error instanceof Error ? error.message : "";
      if (isKnownSonicareMessage(detail)) appendLog("error", detail);
      else appendTranslatedLog("error", "brush.error.handleRemovalFailed");
      throw error;
    } finally {
      forgettingToothbrushRef.current = false;
      setIsForgettingToothbrush(false);
    }
  }, [appendLog, appendTranslatedLog, disconnect, t]);

  const runSync = useCallback(async (options?: SyncOptions): Promise<boolean> => {
    if (forgettingToothbrushRef.current) {
      appendTranslatedLog("warning", "brush.log.waitForForget");
      return false;
    }
    if (demoMode) {
      appendTranslatedLog("warning", "brush.log.syncDisabledInDemo");
      return false;
    }
    try {
      const deviceId = deviceRef.current?.id;
      if (!deviceId) {
        appendTranslatedLog("warning", "brush.error.connectFirst");
        return false;
      }
      setStatusDetail(null);
      const cursor =
        lifetimeProgressRef.current.deviceCursors[deviceKey(deviceId)] ?? null;
      const stored = await clientRef.current?.syncStoredSessionsSince(cursor, options);
      if (stored?.length) {
        const persisted = await persistDeviceSessions(stored, deviceId);
        if (persisted.supersededManualCount > 0) {
          appendTranslatedLog("info", "brush.log.manualSuperseded", { count: persisted.supersededManualCount });
        }
        appendTranslatedLog(
          persisted.importedCount > 0 ? "success" : "warning",
          persisted.importedCount > 0
            ? "brush.log.sessionsSynced"
            : "brush.log.noNewSessions",
          persisted.importedCount > 0
            ? { count: persisted.importedCount }
            : undefined,
        );
      } else {
        appendTranslatedLog("warning", "brush.log.noNewSessions");
      }
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : "";
      if (isKnownSonicareMessage(detail)) {
        appendLog("error", detail);
        setStatusDetail(detail);
      } else appendTranslatedLog("error", "brush.error.syncFailed");
      return false;
    }
  }, [appendLog, appendTranslatedLog, demoMode, persistDeviceSessions]);

  const syncLatest = useCallback(async () => {
    await runSync();
  }, [runSync]);
  /** Audit B4: resumes from the records the handle still keeps when the gap is unrecoverable. */
  const resyncSkippingGap = useCallback(async () => {
    await runSync({ allowGap: true });
  }, [runSync]);

  const transferToothbrushTo = useCallback(async (targetProfileId: string) => {
    if (forgettingToothbrushRef.current) {
      throw new Error(t("brush.error.forgettingInProgress"));
    }
    const deviceId = deviceRef.current?.id ?? pairedDeviceRef.current?.id;
    if (!deviceId) throw new LocalizedError("device.transfer.error.noHandle");
    if (targetProfileId === profileId.current) throw new LocalizedError("device.transfer.error.sameChild");
    if (liveRef.current.isBrushing) throw new LocalizedError("device.transfer.error.syncFirst");
    // What the handle still holds for this child is imported before it changes hands.
    if (deviceRef.current?.id === deviceId && !(await runSync())) {
      throw new LocalizedError("device.transfer.error.syncFirst");
    }
    // Read again from the archive: after «clear history» the screen no longer has the cursors.
    const { lifetimeProgress: saved } = await storage.current.loadHistoryBundle();
    // Some handles hand over a brushing only at the next connection: until then the new child would get it.
    if (pendingDeviceFallbacks(saved, deviceId).some((pending) => Date.now() - pending.startedAt < 86_400_000)) {
      throw new LocalizedError("device.transfer.error.lastSessionPending");
    }
    forgettingToothbrushRef.current = true;
    setIsForgettingToothbrush(true);
    try {
      await disconnect();
      const cursor = saved.deviceCursors[deviceKey(deviceId)];
      if (cursor) await getBrushStorage(targetProfileId).adoptDeviceCursorWithLifetime(deviceId, cursor);
      await transferToothbrush(deviceId, targetProfileId);
      if (pairedDeviceRef.current?.id === deviceId) {
        await storage.current.saveLastDevice(null);
        pairedDeviceRef.current = null;
        setPairedDevice(null);
      }
      if (!deviceRef.current || deviceRef.current.id === deviceId) {
        deviceRef.current = null;
        setDevice(null);
        liveRef.current = { ...DEFAULT_LIVE_DATA };
        setLive({ ...DEFAULT_LIVE_DATA });
      }
      appendTranslatedLog("success", "brush.log.handleTransferred");
    } catch (error) {
      appendTranslatedLog("error", errorKey(error, "device.transfer.error.failed"));
      throw error;
    } finally {
      forgettingToothbrushRef.current = false;
      setIsForgettingToothbrush(false);
    }
  }, [appendTranslatedLog, disconnect, runSync, t]);

  const holdForSharedTimer = useCallback(() => {
    sharedTimerRef.current = true;
    return () => {
      sharedTimerRef.current = false;
    };
  }, []);

  const addFromOtherPhone = useCallback(async (sessions: readonly BrushSession[]) => {
    if (!sessions.length) return 0;
    const from = Math.min(...sessions.map((session) => session.startedAt)) - 86_400_000;
    let added = 0;
    for (const session of sessions) {
      // Asked again for each one: the message may hold the same brushing twice, timed and recorded.
      const saved = new SavedBrushings(await storage.current.loadSessionsSince(from));
      if (saved.has(session)) continue;
      const next = await storage.current.saveSessionWithLifetime(session);
      setRealHistory(next.recentHistory);
      setLifetimeProgress(next.lifetimeProgress);
      // No reward window: the child already had it on the other phone.
      if (next.event) added += 1;
    }
    return added;
  }, []);

  const dismissSiblingHandle = useCallback(() => setSiblingHandle(null), []);

  const connect = useCallback(async (options?: ConnectOptions) => {
    if (forgettingToothbrushRef.current) {
      appendTranslatedLog("warning", "brush.log.waitForForget");
      return;
    }
    if (demoMode) {
      appendTranslatedLog("warning", "brush.log.disableDemoToConnect");
      return;
    }
    if (onHoliday(holidayRef.current, localDateKey(Date.now()))) {
      appendTranslatedLog("warning", "holiday.log");
      return;
    }
    if (Platform.OS !== "web" && hapticsEnabled && !options?.automatic) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const client = clientRef.current;
    if (!client) return;
    const paired = pairedDeviceRef.current;
    const owner = profileId.current;
    let excludedDeviceIds: string[];
    try {
      excludedDeviceIds = await devicesOwnedByOthers(owner);
    } catch (error) {
      // Without the owners a sibling's handle could be synced into this child's rewards.
      appendTranslatedLog("error", errorKey(error, "device.error.ownersUnreadable"));
      return;
    }
    const base: ScanTarget = options?.replaceHandle && paired
      ? { mode: "replace", currentDeviceId: paired.id }
      : paired
        ? { mode: "paired", deviceId: paired.id }
        : { mode: "any" };
    setSiblingHandle(null);
    const onSibling = (deviceId: string) => {
      void ownerOfToothbrush(deviceId).then((ownerProfileId) => {
        if (ownerProfileId && ownerProfileId !== owner && profileId.current === owner) {
          setSiblingHandle({ deviceId, ownerProfileId });
        }
      }, () => undefined);
    };
    const target: ScanTarget = {
      ...base,
      claim: (deviceId) => claimToothbrush(deviceId, owner),
      ...(excludedDeviceIds.length ? { excludedDeviceIds, onSibling } : {}),
      ...(options?.automatic ? { automatic: true } : {}),
    };
    try {
      await client.scanAndConnect(target);
    } catch {
      // The client already reports the connection error to the user and log.
      return;
    }
    if (deviceRef.current?.id) await syncLatest();
  }, [appendTranslatedLog, demoMode, hapticsEnabled, syncLatest]);

  const startManual = useCallback(async () => {
    if (startingManual.current) return;
    if (liveRef.current.isBrushing || manualActiveRef.current || sharedTimerRef.current) {
      appendTranslatedLog("warning", "brush.log.liveSessionInProgress");
      return;
    }
    if (pendingManualSession || isSavingManualSession) {
      appendTranslatedLog("warning", "brush.log.retryPreviousSave");
      return;
    }
    if (!manualRecoveryReady || recoveredManualSession) {
      setManualSaveErrorKey("brush.error.resumeOrSavePrevious");
      return;
    }
    startingManual.current = true;
    setManualStartPending(true);
    try {
      const startedAt = Date.now();
      const target = manualTargetFor(chosenSessionSeconds);
      const saved: ManualCheckpoint = {
        version: 1,
        id: `${demoMode ? "demo-manual" : "manual"}-${startedAt}`,
        startedAt,
        elapsedSeconds: 0,
        demo: demoMode,
        targetSeconds: target,
      };
      // Written before the timer runs: a session that cannot be protected does not start.
      await journal.current.save(saved);
      checkpoint.current = saved;
      if (liveRef.current.isBrushing) {
        // The handle started while the checkpoint was written: its record wins (audit M4).
        checkpoint.current = null;
        await journal.current.clear().catch(() => undefined);
        appendTranslatedLog("warning", "brush.log.liveSessionInProgress");
        return;
      }
      manualStartRef.current = startedAt;
      manualTargetRef.current = target;
      setManualTarget(target);
      manualDemoModeRef.current = demoMode;
      manualSavedRef.current = false;
      manualActiveRef.current = true;
      setManualSaveErrorKey(null);
      setManualElapsed(0);
      setManualActive(true);
      appendTranslatedLog(
        "info",
        demoMode ? "brush.log.demoTimerStarted" : "brush.log.guidedTimerStarted",
      );
      if (Platform.OS !== "web" && hapticsEnabled) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch (error) {
      setManualSaveErrorKey(errorKey(error, "brush.error.manualJournalWriteFailed"));
    } finally {
      startingManual.current = false;
      setManualStartPending(false);
    }
  }, [
    appendTranslatedLog,
    chosenSessionSeconds,
    demoMode,
    hapticsEnabled,
    isSavingManualSession,
    manualRecoveryReady,
    pendingManualSession,
    recoveredManualSession,
  ]);

  const resumeManual = useCallback(async () => {
    const saved = recoveredManualSession;
    if (!saved || saved.pending || startingManual.current || manualActiveRef.current) return;
    if (liveRef.current.isBrushing || sharedTimerRef.current) {
      appendTranslatedLog("warning", "brush.log.liveSessionInProgress");
      return;
    }
    startingManual.current = true;
    setManualStartPending(true);
    try {
      await journal.current.save(saved);
      checkpoint.current = saved;
      if (liveRef.current.isBrushing) return;
      // Only the seconds brushed before the pause count: the time away is not added.
      manualStartRef.current = Date.now() - saved.elapsedSeconds * 1_000;
      manualTargetRef.current = checkpointTarget(saved);
      setManualTarget(checkpointTarget(saved));
      manualDemoModeRef.current = saved.demo;
      manualSavedRef.current = false;
      manualActiveRef.current = true;
      setManualElapsed(saved.elapsedSeconds);
      setRecoveredManualSession(null);
      setManualSaveErrorKey(null);
      setManualActive(true);
      appendTranslatedLog("info", "brush.log.manualResumed");
    } catch (error) {
      setManualSaveErrorKey(errorKey(error, "brush.error.manualJournalWriteFailed"));
    } finally {
      startingManual.current = false;
      setManualStartPending(false);
    }
  }, [appendTranslatedLog, recoveredManualSession]);

  const discardManualRecovery = useCallback(async () => {
    if (pendingManualSession || isSavingManualSession || manualActiveRef.current || startingManual.current) return;
    try {
      await journal.current.clear();
      checkpoint.current = null;
      setRecoveredManualSession(null);
      setManualElapsed(0);
      setManualSaveErrorKey(null);
      setManualRecoveryReady(true);
    } catch (error) {
      setManualSaveErrorKey(errorKey(error, "brush.error.manualJournalWriteFailed"));
    }
  }, [isSavingManualSession, pendingManualSession]);

  const stopManual = useCallback(async () => {
    if (!manualActiveRef.current) return;
    manualActiveRef.current = false;
    setManualActive(false);
    const duration = Math.min(manualTargetRef.current, Math.max(0, Math.floor(
      (Date.now() - manualStartRef.current) / 1_000,
    )));
    if (duration >= 5 && !manualSavedRef.current) {
      manualSavedRef.current = true;
      const sessionIsDemo = manualDemoModeRef.current;
      const session: BrushSession = {
        id: checkpoint.current?.id ?? `${sessionIsDemo ? "demo-manual" : "manual"}-${manualStartRef.current}`,
        startedAt: checkpoint.current?.startedAt ?? manualStartRef.current,
        rewardPolicy: "completed-only",
        durationSeconds: duration,
        targetSeconds: manualTargetRef.current,
        completed: duration >= Math.ceil(manualTargetRef.current * 0.9),
        source: sessionIsDemo ? "demo" : "manual",
      };
      await persistManualSession(session);
    } else if (duration < 5) {
      setManualElapsed(0);
      const dropped = checkpoint.current;
      if (dropped && !dropped.pending) {
        try {
          await journal.current.clear();
          if (checkpoint.current === dropped) checkpoint.current = null;
        } catch {
          // Still in the journal: offered again as a paused session the parent can discard.
          setRecoveredManualSession(dropped);
        }
      }
    }
  }, [persistManualSession]);

  const retryManualSession = useCallback(async () => {
    if (!pendingManualSession) return;
    manualSavedRef.current = true;
    await persistManualSession(pendingManualSession);
  }, [pendingManualSession, persistManualSession]);

  const setDemoMode = useCallback(
    async (enabled: boolean) => {
      // A guided session belongs to the mode it started in: demo seconds never become real.
      if (
        manualActiveRef.current
        || startingManual.current
        || recoveredManualSession
        || pendingManualSession
        || isSavingManualSession
      ) {
        throw new LocalizedError("brush.error.finishSessionFirst");
      }
      if (enabled) {
        await (clientRef.current?.disconnect() ?? Promise.resolve());
        await (flushPendingBleSyncRef.current?.() ?? Promise.resolve());
      }
      await storage.current.saveDemoMode(enabled);
      setDemoModeState(enabled);
      appendTranslatedLog(
        "info",
        enabled ? "brush.log.demoModeEnabled" : "brush.log.demoModeDisabled",
      );
    },
    [appendTranslatedLog, isSavingManualSession, pendingManualSession, recoveredManualSession],
  );

  const addDemoSession = useCallback(
    async (period: DemoSessionPeriod) => {
      const startedAt = demoTimestamp(period);
      const id = `demo-${localDayId(startedAt)}-${period}`;
      const next = await storage.current.saveDemoSession(makeDemoSession(id, startedAt));
      setDemoHistory(next);
      const keyByPeriod: Record<DemoSessionPeriod, TranslationKey> = {
        morning: "brush.log.demoSessionMorningAdded",
        evening: "brush.log.demoSessionEveningAdded",
        now: "brush.log.demoSessionNowAdded",
      };
      appendTranslatedLog("success", keyByPeriod[period]);
    },
    [appendTranslatedLog],
  );

  const generateDemoWeek = useCallback(async () => {
    const sessions: BrushSession[] = [];
    const today = new Date();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const day = new Date(today);
      day.setDate(today.getDate() - offset);
      const morning = demoTimestamp("morning", day);
      const evening = demoTimestamp("evening", day);
      sessions.push(makeDemoSession(`demo-${localDayId(morning)}-morning`, morning));
      sessions.push(makeDemoSession(`demo-${localDayId(evening)}-evening`, evening));
    }
    const next = await storage.current.replaceDemoHistory(sessions);
    setDemoHistory(next);
    appendTranslatedLog("success", "brush.log.demoWeekGenerated");
  }, [appendTranslatedLog]);

  const clearDemoData = useCallback(async () => {
    await storage.current.clearDemoHistory();
    setDemoHistory([]);
    appendTranslatedLog("info", "brush.log.demoDataDeleted");
  }, [appendTranslatedLog]);

  const restoreRealHistory = useCallback(
    async (
      restoredHistory: BrushSession[],
      restoredProgress?: LifetimeProgress,
      restoreId?: string,
    ) => {
      const next = await storage.current.replaceHistoryWithLifetime(
        restoredHistory,
        restoredProgress,
        restoreId,
      );
      setRealHistory(next.recentHistory);
      setLifetimeProgress(next.lifetimeProgress);
      setProgressEvent(null);
      appendTranslatedLog("success", "brush.log.historyRestored");
    },
    [appendTranslatedLog],
  );

  const reloadRealHistory = useCallback(async () => {
    const next = await storage.current.loadHistoryBundle();
    setRealHistory(next.recentHistory);
    setLifetimeProgress(next.lifetimeProgress);
    setProgressEvent(null);
    appendTranslatedLog("success", "brush.log.archiveRestored");
  }, [appendTranslatedLog]);

  const adoptRestoredHistory = useCallback(
    (history: BrushSession[], progress: LifetimeProgress) => {
      setRealHistory(history);
      setLifetimeProgress(progress);
      setProgressEvent(null);
      appendTranslatedLog("success", "brush.log.archiveRestored");
    },
    [appendTranslatedLog],
  );

  const clearAllHistory = useCallback(async () => {
    if (demoMode) {
      await storage.current.clearDemoHistory();
      setDemoHistory([]);
      appendTranslatedLog("info", "brush.log.demoHistoryDeleted");
      return;
    }
    await storage.current.clearHistory();
    // From the archive, not empty: the handle cursors stay, or its old sessions would come back.
    const next = await storage.current.loadHistoryBundle();
    setRealHistory(next.recentHistory);
    setLifetimeProgress(next.lifetimeProgress);
    setProgressEvent(null);
    appendTranslatedLog("info", "brush.log.localHistoryDeleted");
  }, [appendTranslatedLog, demoMode]);

  const isActive = live.isBrushing || manualActive;
  const activeElapsed = live.isBrushing ? live.elapsedSeconds : manualElapsed;
  const activeTarget = live.isBrushing ? live.routineSeconds : manualTarget;
  // Four zones: 30 seconds each on the handle (or, experimental, the handle's own quad pacer,
  // voce 10); a quarter of the parent's choice on the timer.
  const activeZone = live.isBrushing
    ? (handleZones && typeof live.quadrant === "number" ? live.quadrant : Math.min(3, Math.floor(Math.min(activeElapsed, 119) / 30)))
    : Math.min(3, Math.floor(Math.min(activeElapsed, activeTarget - 1) / (activeTarget / 4)));

  const value = useMemo<BrushContextValue>(
    () => ({
      status,
      statusMessage,
      statusDetail,
      adapterState,
      device,
      live,
      history,
      realHistory,
      lifetimeProgress,
      progressEvent,
      historyReady,
      logs,
      isActive,
      activeElapsed,
      activeTarget,
      activeZone,
      manualActive,
      manualSaveError,
      hasPendingManualSession: pendingManualSession !== null,
      isSavingManualSession,
      manualRecoveryReady,
      manualStartPending,
      recoveredManualSession,
      demoMode,
      demoSessionCount: demoHistory.length,
      isForgettingToothbrush,
      pairedDevice,
      connect,
      disconnect,
      forgetToothbrush,
      transferToothbrushTo,
      siblingHandle,
      dismissSiblingHandle,
      holdForSharedTimer,
      addFromOtherPhone,
      syncLatest,
      resyncSkippingGap,
      startManual,
      stopManual,
      pauseManual,
      resumeManual,
      discardManualRecovery,
      retryManualSession,
      setDemoMode,
      addDemoSession,
      generateDemoWeek,
      clearDemoData,
      restoreRealHistory,
      reloadRealHistory,
      adoptRestoredHistory,
      clearAllHistory,
    }),
    [
      activeElapsed,
      activeTarget,
      activeZone,
      adapterState,
      addDemoSession,
      clearAllHistory,
      clearDemoData,
      connect,
      demoHistory.length,
      demoMode,
      device,
      disconnect,
      discardManualRecovery,
      forgetToothbrush,
      transferToothbrushTo,
      siblingHandle,
      dismissSiblingHandle,
      holdForSharedTimer,
      addFromOtherPhone,
      history,
      historyReady,
      isSavingManualSession,
      isForgettingToothbrush,
      lifetimeProgress,
      generateDemoWeek,
      isActive,
      live,
      logs,
      manualActive,
      manualRecoveryReady,
      manualSaveError,
      manualStartPending,
      pairedDevice,
      pauseManual,
      pendingManualSession,
      progressEvent,
      realHistory,
      recoveredManualSession,
      reloadRealHistory,
      adoptRestoredHistory,
      restoreRealHistory,
      resumeManual,
      resyncSkippingGap,
      retryManualSession,
      setDemoMode,
      startManual,
      status,
      statusDetail,
      statusMessage,
      stopManual,
      syncLatest,
    ],
  );

  return (
    <BrushContext.Provider value={value}>{children}</BrushContext.Provider>
  );
}

export function useBrush(): BrushContextValue {
  const value = useContext(BrushContext);
  if (!value) throw new Error("useBrush deve essere usato dentro BrushProvider");
  return value;
}

/** For components that also render outside BrushProvider, such as the header in tests. */
export function useOptionalBrush(): BrushContextValue | null {
  return useContext(BrushContext);
}
