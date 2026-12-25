import type { TranslationKey, TranslationParams } from "@/lib/i18n";

export type ConnectionStatus =
  | "idle"
  | "scanning"
  | "connecting"
  | "connected"
  | "unsupported"
  | "error";

export type LogLevel = "info" | "success" | "warning" | "error";

export interface DiagnosticLog {
  id: string;
  at: number;
  level: LogLevel;
  message: string;
  translationKey?: TranslationKey;
  translationParams?: TranslationParams;
}

export interface ToothbrushDevice {
  id: string;
  name: string;
  model: string;
  firmware?: string;
  battery?: number;
  /** Motor run time in seconds (characteristic 4040, voce 35); experimental, read at connect. */
  motorRuntimeSeconds?: number;
}

export interface BrushLiveData {
  handleState: number;
  isBrushing: boolean;
  elapsedSeconds: number;
  routineSeconds: number;
  mode: "clean" | "unknown";
  intensity: "bassa" | "media" | "alta" | "sconosciuta";
  /** The quarter of the routine reported by the handle's quad pacer (40a0, voce 10), 0–3. */
  quadrant?: number | null;
}

export interface BrushSession {
  id: string;
  startedAt: number;
  timeConfidence?: "exact" | "reconstructed" | "approximate";
  rewardPolicy?: "legacy" | "completed-only";
  durationSeconds: number;
  targetSeconds: number;
  completed: boolean;
  source: "manual" | "device" | "demo";
  deviceSessionId?: number;
  /** Minutes east of UTC where the brushing took place: its day and slot survive a journey. */
  utcOffsetMinutes?: number;
}

export interface StoredDeviceSession {
  sessionId: number;
  handleTimestampSeconds?: number;
  startedAt?: number;
  timeConfidence?: "exact" | "reconstructed" | "approximate";
  durationSeconds: number;
  targetSeconds: number;
  mode: "clean" | "unknown";
  intensity: "bassa" | "media" | "alta" | "sconosciuta";
}

export interface DeviceSyncCursor {
  lastSessionId: number;
  acceptNextSession: boolean;
  resetBaselineSessionId?: number | null;
}

export interface BleClientEvents {
  onAdapterState: (state: string) => void;
  onStatus: (status: ConnectionStatus, message?: string) => void;
  onDevice: (device: ToothbrushDevice | null) => void;
  onLiveData: (data: BrushLiveData) => void;
  onLog: (level: LogLevel, message: string) => void;
}

/**
 * Which handle a scan may connect to: only the paired one, any Sonicare (first pairing)
 * or a handle different from the paired one (the parent is changing handle).
 */
export type ScanTarget = (
  | { mode: "any" }
  | { mode: "paired"; deviceId: string }
  | { mode: "replace"; currentDeviceId: string }
) & {
  /** Handles that belong to a sibling's profile: never connect to them from this profile. */
  excludedDeviceIds?: readonly string[];
  /** Records the handle found as this child's before connecting; a rejection aborts the connection. */
  claim?: (deviceId: string) => Promise<void>;
  /** Told once per scan about each sibling's handle nearby, to offer switching profile. */
  onSibling?: (deviceId: string) => void;
  /** An attempt nobody asked for (opening the app) uses the permissions there are, without asking. */
  automatic?: boolean;
};

export type SyncOptions = {
  /**
   * Resume from the most recent records when the gap since the cursor exceeds what the handle
   * still keeps or what one batch may import; the skipped sessions are lost and logged.
   */
  allowGap?: boolean;
};

export interface SonicareClient {
  initialize(): Promise<void>;
  scanAndConnect(target?: ScanTarget): Promise<void>;
  disconnect(): Promise<void>;
  syncStoredSessionsSince(cursor?: DeviceSyncCursor | null, options?: SyncOptions): Promise<StoredDeviceSession[]>;
  destroy(): void;
}

export const DEFAULT_LIVE_DATA: BrushLiveData = {
  handleState: 1,
  isBrushing: false,
  elapsedSeconds: 0,
  routineSeconds: 120,
  mode: "clean",
  intensity: "media",
};
