import { PermissionsAndroid, Platform } from "react-native";
import { fromByteArray, toByteArray } from "base64-js";
import {
  BleManager,
  type Characteristic,
  type Device,
  type Subscription,
} from "react-native-ble-plx";

import {
  DEFAULT_LIVE_DATA,
  type BleClientEvents,
  type BrushLiveData,
  type DeviceSyncCursor,
  type ScanTarget,
  type SonicareClient,
  type StoredDeviceSession,
  type SyncOptions,
} from "@/lib/brush-types";
import {
  decodeKidsSession,
  reconstructSessionStart,
  uint32LE,
} from "@/lib/sonicare-codec";
import { assertSafePostResetSessions } from "@/lib/device-reset-guard";
import { quadrantFromByte } from "@/lib/handle-zones";
import { HANDLE_STATE_LABELS, intensityFromByte, SONICARE } from "@/lib/sonicare-uuids";

// The Kids handle can advertise only every 10–30 seconds; fourteen seconds
// can time out before a single advertisement even when the handle is nearby.
const SCAN_TIMEOUT_MS = 45_000;
const MAX_SYNC_BATCH = 128;
// The handle loads a selected record asynchronously: right after the selection a slow handle can
// still expose the previous record. Re-read with growing waits before failing the batch closed.
const RECORD_LOAD_DELAYS_MS = [180, 360, 720] as const;
// Includes the time a parent needs to answer the iOS Bluetooth permission prompt.
const ADAPTER_READY_TIMEOUT_MS = 30_000;

function bytesFromBase64(value?: string | null): Uint8Array {
  if (!value) return new Uint8Array();
  const canonicalBase64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
  if (!canonicalBase64.test(value)) return new Uint8Array();
  try {
    const bytes = toByteArray(value);
    return fromByteArray(bytes) === value ? bytes : new Uint8Array();
  } catch {
    return new Uint8Array();
  }
}

function base64FromBytes(bytes: number[]): string {
  return fromByteArray(Uint8Array.from(bytes));
}

function uint16LE(bytes: Uint8Array): number {
  return (bytes[0] ?? 0) | ((bytes[1] ?? 0) << 8);
}

function ascii(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((value) => String.fromCharCode(value))
    .join("")
    .replace(/\0/g, "")
    .trim();
}

function isCharacteristicNotFoundError(error: unknown): boolean {
  return (
    typeof error === "object"
    && error !== null
    && "errorCode" in error
    && (error as { errorCode?: unknown }).errorCode === 404
  );
}

// react-native-ble-plx reports these with English messages; the codes are stable across platforms.
const BLE_ERROR_MESSAGES: Record<number, string> = {
  2: "Connessione Bluetooth annullata",
  3: "Operazione Bluetooth scaduta: riprova",
  100: "Bluetooth non supportato da questo dispositivo",
  101: "Autorizzazione Bluetooth non concessa",
  102: "Bluetooth spento: attivalo e riprova",
  200: "Connessione allo spazzolino non riuscita: riprova",
  201: "Spazzolino disconnesso",
  600: "Impossibile avviare la scansione Bluetooth: riprova tra poco",
  601: "Attiva la Localizzazione nelle impostazioni di Android: serve per la scansione Bluetooth",
};

export function describeBleError(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("errorCode" in error)) return null;
  const code = (error as { errorCode?: unknown }).errorCode;
  return typeof code === "number" ? (BLE_ERROR_MESSAGES[code] ?? null) : null;
}

function isSonicare(device: Device): boolean {
  const name = `${device.name ?? ""} ${device.localName ?? ""}`.toLowerCase();
  if (name.includes("sonicare")) return true;
  return (device.serviceUUIDs ?? []).some((uuid) =>
    uuid.toLowerCase().startsWith("477ea600-a260-11e4-ae37-0002a5d5"),
  );
}

// The paired handle is matched by identifier only: iOS can advertise it without a name.
function matchesScanTarget(device: Device, target: ScanTarget): boolean {
  if (target.excludedDeviceIds?.includes(device.id)) return false;
  if (target.mode === "paired") return device.id === target.deviceId;
  if (!isSonicare(device)) return false;
  return target.mode === "any" || device.id !== target.currentDeviceId;
}

const SCAN_MESSAGES: Record<ScanTarget["mode"], { prompt: string; started: string; notFound: string; ignored: string }> = {
  any: {
    prompt: "Accendi lo spazzolino e tienilo vicino",
    started: "Scansione BLE avviata (Sonicare4Kids)",
    notFound: "Spazzolino non trovato. Accendilo e riprova.",
    ignored: "",
  },
  paired: {
    prompt: "Accendi lo spazzolino e tienilo vicino",
    started: "Scansione BLE avviata: cerco il manico abbinato",
    notFound: "Manico abbinato non trovato. Accendilo e tienilo vicino, oppure cambia manico.",
    ignored: "Trovato un altro manico: ignorato finché non cambi manico",
  },
  replace: {
    prompt: "Accendi il nuovo manico e tienilo vicino",
    started: "Scansione BLE avviata: cerco un altro manico",
    notFound: "Nessun altro manico trovato. Accendi il nuovo manico e tienilo vicino.",
    ignored: "Manico già abbinato ignorato: accendi il nuovo manico",
  },
};

export class NativeSonicareClient implements SonicareClient {
  private managerInstance: BleManager | null;
  private readonly createManager: () => BleManager;
  private adapterStateRequested = false;
  private readonly events: BleClientEvents;
  private device: Device | null = null;
  private deviceInfo: import("@/lib/brush-types").ToothbrushDevice | null = null;
  private adapterSubscription: Subscription | null = null;
  private connectionSubscriptions: Subscription[] = [];
  private connectionGeneration = 0;
  private operationGeneration = 0;
  private syncSequence = 0;
  private syncQueue: Promise<void> = Promise.resolve();
  private syncTransactions = new Set<string>();
  private cancelScan: (() => void) | null = null;
  private cancelOperation: (() => void) | null = null;
  private connecting = false;
  private destroyed = false;
  private live: BrushLiveData = { ...DEFAULT_LIVE_DATA };

  constructor(events: BleClientEvents, manager?: BleManager | (() => BleManager)) {
    this.events = events;
    this.managerInstance = typeof manager === "function" ? null : manager ?? null;
    this.createManager = typeof manager === "function" ? manager : () => new BleManager();
  }

  /**
   * Created on first use: on iOS creating the central manager immediately shows the Bluetooth
   * permission prompt, so it must wait for the first explicit Bluetooth action.
   */
  private get manager(): BleManager {
    if (!this.managerInstance) {
      if (this.destroyed) throw new Error("Client Bluetooth non disponibile");
      this.managerInstance = this.createManager();
      if (this.adapterStateRequested) this.subscribeAdapterState(this.managerInstance);
    }
    return this.managerInstance;
  }

  async initialize(): Promise<void> {
    this.adapterStateRequested = true;
    // Android asks for Bluetooth permissions explicitly in scanAndConnect, so the adapter state
    // can be shown from launch; on iOS it appears with the first connection attempt.
    if (Platform.OS === "ios" && !this.managerInstance) return;
    this.subscribeAdapterState(this.manager);
  }

  private subscribeAdapterState(manager: BleManager): void {
    this.adapterSubscription?.remove();
    this.adapterSubscription = manager.onStateChange((state) => {
      this.events.onAdapterState(state);
      this.events.onLog("info", `Bluetooth: ${state}`);
    }, true);
  }

  /** Resolves once the adapter is usable; scanning while it is still "Unknown" fails on iOS. */
  private waitForPoweredOn(): Promise<void> {
    const manager = this.manager;
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      let subscription: Subscription | null = null;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        subscription?.remove();
        if (error) reject(error);
        else resolve();
      };
      const timeout = setTimeout(
        () => finish(new Error("Bluetooth non pronto: controlla che sia acceso e autorizzato")),
        ADAPTER_READY_TIMEOUT_MS,
      );
      subscription = manager.onStateChange((state) => {
        if (state === "PoweredOn") finish();
        else if (state === "PoweredOff") finish(new Error("Bluetooth spento: attivalo e riprova"));
        else if (state === "Unauthorized") finish(new Error("Autorizzazione Bluetooth non concessa"));
        else if (state === "Unsupported") finish(new Error("Bluetooth non supportato da questo dispositivo"));
      }, true);
      // onStateChange may report the current state before returning its subscription.
      if (settled) subscription.remove();
    });
  }

  /**
   * `automatic`: only checked. On Android the permission dialog sends the app to the background
   * and back, so asking at every return to the foreground would never end once it is denied.
   */
  private async requestPermissions(automatic = false): Promise<void> {
    if (Platform.OS !== "android") return;

    const androidVersion = Number(Platform.Version);
    if (androidVersion >= 31) {
      const scan = PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN;
      const connect = PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT;
      if (automatic) {
        if (await PermissionsAndroid.check(scan) && await PermissionsAndroid.check(connect)) return;
        throw new Error("Autorizzazione Bluetooth non concessa");
      }
      const result = await PermissionsAndroid.requestMultiple([scan, connect]);
      if (
        result[scan] !== PermissionsAndroid.RESULTS.GRANTED ||
        result[connect] !== PermissionsAndroid.RESULTS.GRANTED
      ) {
        throw new Error("Autorizzazione Bluetooth non concessa");
      }
      return;
    }

    const location = PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION;
    const granted = automatic
      ? await PermissionsAndroid.check(location)
      : await PermissionsAndroid.request(location) === PermissionsAndroid.RESULTS.GRANTED;
    if (!granted) {
      throw new Error("Autorizzazione posizione necessaria per la scansione BLE");
    }
  }

  async scanAndConnect(scanTarget: ScanTarget = { mode: "any" }): Promise<void> {
    if (this.connecting) throw new Error("Connessione Bluetooth già in corso");
    if (this.destroyed) throw new Error("Client Bluetooth non disponibile");
    this.connecting = true;
    const operationGeneration = ++this.operationGeneration;
    const cancellation = new Promise<never>((_resolve, reject) => {
      this.cancelOperation = () => reject(new Error("Connessione Bluetooth annullata"));
    });
    let loseLink: (error: Error) => void = () => undefined;
    const linkLost = new Promise<never>((_resolve, reject) => { loseLink = reject; });
    linkLost.catch(() => undefined);
    cancellation.catch(() => undefined);
    let earlyDisconnect: Subscription | null = null;
    const guard = <T,>(operation: Promise<T>): Promise<T> => Promise.race([linkLost, cancellation, operation]);
    let candidate: Device | null = null;
    try {
      await this.resetConnection();
      await guard(this.requestPermissions(scanTarget.automatic));
      this.assertOperation(operationGeneration);
      await guard(this.waitForPoweredOn());
      this.assertOperation(operationGeneration);
      const messages = SCAN_MESSAGES[scanTarget.mode];
      this.events.onStatus("scanning", messages.prompt);
      this.events.onLog("info", messages.started);

      const found = await guard(new Promise<Device>((resolve, reject) => {
        let settled = false;
        const ignored = new Set<string>();
        const timeout = setTimeout(() => {
          if (settled) return;
          settled = true;
          this.manager.stopDeviceScan();
          reject(new Error(messages.notFound));
        }, SCAN_TIMEOUT_MS);
        this.cancelScan = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          this.manager.stopDeviceScan();
          reject(new Error("Connessione Bluetooth annullata"));
        };

        this.manager.startDeviceScan(null, { allowDuplicates: false }, (error, device) => {
          if (settled) return;
          if (error) {
            settled = true;
            clearTimeout(timeout);
            this.manager.stopDeviceScan();
            reject(error);
            return;
          }
          if (!device) return;
          if (!matchesScanTarget(device, scanTarget)) {
            if (isSonicare(device) && !ignored.has(device.id)) {
              ignored.add(device.id);
              const sibling = scanTarget.excludedDeviceIds?.includes(device.id) === true;
              if (sibling || messages.ignored) {
                this.events.onLog("warning", sibling ? "Manico di un altro profilo ignorato" : messages.ignored);
              }
              if (sibling) scanTarget.onSibling?.(device.id);
            }
            return;
          }
          settled = true;
          clearTimeout(timeout);
          this.manager.stopDeviceScan();
          resolve(device);
        });
      }).finally(() => {
        this.cancelScan = null;
      }));
      this.assertOperation(operationGeneration);

      if (scanTarget.claim) {
        await guard(scanTarget.claim(found.id).catch(() => {
          throw new Error("Spazzolino associato a un altro profilo");
        }));
        this.assertOperation(operationGeneration);
      }
      this.events.onStatus("connecting", "Connessione e lettura dei servizi");
      this.events.onLog("success", `Trovato ${found.name ?? found.localName ?? "Sonicare"}`);

      candidate = found;
      const connected = await guard(found.connect({ timeout: 12_000 }));
      candidate = connected;
      earlyDisconnect = connected.onDisconnected(() => loseLink(new Error("Spazzolino disconnesso")));
      this.assertOperation(operationGeneration);
      this.device = await guard(connected.discoverAllServicesAndCharacteristics());
      candidate = this.device;
      this.assertOperation(operationGeneration);
      this.connectionGeneration += 1;
      const services = await guard(this.device.services());
      this.assertOperation(operationGeneration);
      this.events.onLog("info", `${services.length} servizi GATT rilevati`);

      const [model, firmware, battery, handleState, elapsed, target, intensity, motorRuntime] =
        await guard(Promise.all([
          this.readText(SONICARE.services.deviceInfo, SONICARE.characteristics.modelNumber),
          this.readText(SONICARE.services.deviceInfo, SONICARE.characteristics.firmwareRevision),
          this.readByte(SONICARE.services.battery, SONICARE.characteristics.batteryLevel),
          this.readByte(SONICARE.services.primary, SONICARE.characteristics.handleState),
          this.readUint16(SONICARE.services.routine, SONICARE.characteristics.brushingTime),
          this.readUint16(SONICARE.services.routine, SONICARE.characteristics.routineLength),
          this.readByte(SONICARE.services.routine, SONICARE.characteristics.intensity),
          this.readUint32(SONICARE.services.primary, SONICARE.characteristics.motorRuntime),
        ]));
      this.assertOperation(operationGeneration);

      this.live = {
        ...this.live,
        handleState: handleState ?? 1,
        isBrushing: handleState === 2,
        elapsedSeconds: elapsed ?? 0,
        routineSeconds: target && target > 0 ? target : 120,
        intensity: intensityFromByte(intensity ?? undefined),
      };

      this.deviceInfo = {
        id: this.device.id,
        name: this.device.name ?? this.device.localName ?? "Sonicare4Kids",
        model: model || "Sonicare4Kids",
        firmware: firmware || undefined,
        battery: battery ?? undefined,
        motorRuntimeSeconds: motorRuntime ?? undefined,
      };
      this.events.onDevice({ ...this.deviceInfo });
      this.events.onLiveData({ ...this.live });
      this.installMonitors();

      const connectedDeviceId = this.device.id;
      const connectionGeneration = this.connectionGeneration;
      this.connectionSubscriptions.push(this.device.onDisconnected((error) => {
        this.handleDisconnected(connectedDeviceId, connectionGeneration, error);
      }));

      this.events.onStatus("connected", "Sonicare pronto");
      this.events.onLog("success", "Connessione completata: GATT Sonicare aperto");
    } catch (error) {
      this.managerInstance?.stopDeviceScan();
      await this.resetConnection(candidate);
      if (operationGeneration !== this.operationGeneration || this.destroyed) return;
      const message = describeBleError(error)
        ?? (error instanceof Error ? error.message : "Errore Bluetooth sconosciuto");
      this.events.onStatus("error", message);
      this.events.onLog("error", message);
      throw error;
    } finally {
      earlyDisconnect?.remove();
      this.cancelOperation = null;
      this.connecting = false;
    }
  }

  private assertOperation(generation: number): void {
    if (this.destroyed || generation !== this.operationGeneration) {
      throw new Error("Connessione Bluetooth annullata");
    }
  }

  private installMonitors(): void {
    if (!this.device) return;
    this.clearMonitorSubscriptions();

    this.monitor(
      SONICARE.services.primary,
      SONICARE.characteristics.handleState,
      (bytes) => {
        const handleState = bytes[0] ?? 1;
        this.live = {
          ...this.live,
          handleState,
          isBrushing: handleState === 2,
          elapsedSeconds: handleState === 2 && !this.live.isBrushing ? 0 : this.live.elapsedSeconds,
        };
        this.events.onLiveData({ ...this.live });
        this.events.onLog("info", `Stato manico: ${HANDLE_STATE_LABELS[handleState] ?? handleState}`);
      },
    );

    this.monitor(
      SONICARE.services.routine,
      SONICARE.characteristics.brushingTime,
      (bytes) => {
        this.live = { ...this.live, elapsedSeconds: uint16LE(bytes) };
        this.events.onLiveData({ ...this.live });
      },
    );

    this.monitor(
      SONICARE.services.routine,
      SONICARE.characteristics.routineLength,
      (bytes) => {
        const routineSeconds = uint16LE(bytes);
        if (routineSeconds > 0) {
          this.live = { ...this.live, routineSeconds };
          this.events.onLiveData({ ...this.live });
        }
      },
    );

    // Experimental (voce 10): the handle's own zone; the app uses it only if the parent turns it on.
    this.monitor(
      SONICARE.services.routine,
      SONICARE.characteristics.quadPacer,
      (bytes) => {
        this.live = { ...this.live, quadrant: quadrantFromByte(bytes[0]) };
        this.events.onLiveData({ ...this.live });
      },
    );

    this.monitor(
      SONICARE.services.routine,
      SONICARE.characteristics.intensity,
      (bytes) => {
        this.live = { ...this.live, intensity: intensityFromByte(bytes[0]) };
        this.events.onLiveData({ ...this.live });
      },
    );

    this.monitor(
      SONICARE.services.battery,
      SONICARE.characteristics.batteryLevel,
      (bytes) => {
        const battery = bytes[0];
        if (battery === undefined || !this.deviceInfo) return;
        this.deviceInfo = { ...this.deviceInfo, battery };
        this.events.onDevice({ ...this.deviceInfo });
      },
    );
  }

  private monitor(service: string, characteristic: string, callback: (bytes: Uint8Array) => void) {
    if (!this.device) return;
    const connectedDeviceId = this.device.id;
    const connectionGeneration = this.connectionGeneration;
    const subscription = this.device.monitorCharacteristicForService(
      service,
      characteristic,
      (error, value) => {
        if (
          this.destroyed
          || this.device?.id !== connectedDeviceId
          || this.connectionGeneration !== connectionGeneration
        ) return;
        if (error) {
          this.events.onLog("warning", `Notifica non disponibile: ${characteristic.slice(-4)}`);
          return;
        }
        callback(bytesFromBase64(value?.value));
      },
    );
    this.connectionSubscriptions.push(subscription);
  }

  private clearMonitorSubscriptions(): void {
    this.connectionSubscriptions.forEach((subscription) => subscription.remove());
    this.connectionSubscriptions = [];
  }

  private clearConnectionSubscriptions(): void {
    this.clearMonitorSubscriptions();
  }

  private cancelSyncTransactions(): void {
    for (const transactionId of this.syncTransactions) {
      void this.managerInstance?.cancelTransaction(transactionId).catch(() => undefined);
    }
    this.syncTransactions.clear();
  }

  private assertConnection(device: Device, generation: number): void {
    if (
      this.destroyed
      || this.device !== device
      || this.connectionGeneration !== generation
    ) {
      throw new Error("Sincronizzazione Bluetooth annullata");
    }
  }

  private async syncTransaction<T>(transactionId: string, operation: () => Promise<T>): Promise<T> {
    this.syncTransactions.add(transactionId);
    try {
      return await operation();
    } finally {
      this.syncTransactions.delete(transactionId);
    }
  }

  private resetLiveData(notify: boolean): void {
    this.live = { ...DEFAULT_LIVE_DATA };
    if (notify && !this.destroyed) this.events.onLiveData({ ...this.live });
  }

  private async resetConnection(candidate?: Device | null): Promise<void> {
    this.connectionGeneration += 1;
    this.cancelSyncTransactions();
    this.clearConnectionSubscriptions();
    const connected = this.device;
    this.device = null;
    this.deviceInfo = null;
    const devices = [candidate, connected].filter(
      (device, index, list): device is Device => Boolean(device) && list.indexOf(device) === index,
    );
    await Promise.all(devices.map((device) => device.cancelConnection().catch(() => undefined)));
    this.resetLiveData(true);
    if (!this.destroyed) this.events.onDevice(null);
  }

  private handleDisconnected(deviceId: string, generation: number, error?: Error | null): void {
    if (this.device?.id !== deviceId || this.connectionGeneration !== generation) return;
    this.cancelSyncTransactions();
    this.clearConnectionSubscriptions();
    this.resetLiveData(true);
    this.device = null;
    this.deviceInfo = null;
    this.events.onStatus("idle", "Spazzolino disconnesso");
    this.events.onDevice(null);
    this.events.onLog(error ? "warning" : "info", "Connessione Bluetooth terminata");
  }

  private async readCharacteristic(service: string, characteristic: string): Promise<Characteristic | null> {
    if (!this.device) return null;
    try {
      return await this.device.readCharacteristicForService(service, characteristic);
    } catch {
      this.events.onLog("warning", `Lettura opzionale non disponibile: ${characteristic.slice(-4)}`);
      return null;
    }
  }

  private async readByte(service: string, characteristic: string): Promise<number | null> {
    const value = await this.readCharacteristic(service, characteristic);
    return bytesFromBase64(value?.value)[0] ?? null;
  }

  private async readUint32(service: string, characteristic: string): Promise<number | null> {
    const value = await this.readCharacteristic(service, characteristic);
    const bytes = bytesFromBase64(value?.value);
    return bytes.length >= 4 ? uint32LE(bytes) : null;
  }

  private async readUint16(service: string, characteristic: string): Promise<number | null> {
    const value = await this.readCharacteristic(service, characteristic);
    const bytes = bytesFromBase64(value?.value);
    return bytes.length >= 2 ? uint16LE(bytes) : null;
  }

  private sessionIdsToSync(
    latest: number,
    sessionCount: number | null,
    cursor?: DeviceSyncCursor | null,
    allowGap = false,
  ): { sessionIds: number[]; skipped: number } {
    const lastIds = (count: number) => Array.from(
      { length: count },
      (_, index) => (latest - count + index + 1 + 0x1_0000) & 0xffff,
    );
    if (!cursor) {
      if (sessionCount === 0) return { sessionIds: [], skipped: 0 };
      if (sessionCount === null) {
        // A rejected read means the optional characteristic is not usable.  Do not infer
        // retention from latest: the only record that can be addressed without a count is latest.
        return { sessionIds: [latest], skipped: 0 };
      }
      const available = sessionCount;
      if (available > MAX_SYNC_BATCH) {
        if (!allowGap) {
          throw new Error(`Il manico espone ${available} sessioni: sincronizzazione oltre il limite sicuro`);
        }
        return { sessionIds: lastIds(MAX_SYNC_BATCH), skipped: available - MAX_SYNC_BATCH };
      }
      return { sessionIds: lastIds(available), skipped: 0 };
    }

    if (cursor.acceptNextSession) {
      if (sessionCount === 0) return { sessionIds: [], skipped: 0 };
      const available = sessionCount ?? 1;
      if (available > MAX_SYNC_BATCH) {
        throw new Error(`Il manico espone ${available} sessioni: sincronizzazione oltre il limite sicuro`);
      }
      const sessionIds = Array.from(
        { length: available },
        (_, index) => (latest - available + index + 1 + 0x1_0000) & 0xffff,
      );
      assertSafePostResetSessions({
        resetBaselineSessionId: cursor.resetBaselineSessionId,
        sessionIds,
      });
      return { sessionIds, skipped: 0 };
    }

    if (latest === cursor.lastSessionId) return { sessionIds: [], skipped: 0 };
    const rollover = cursor.lastSessionId >= 65_000 && latest <= 1_024;
    if (latest < cursor.lastSessionId && !rollover) {
      throw new Error("Il contatore del manico sembra essere stato azzerato: usa ‘Dimentica manico resettato’");
    }
    const distance = rollover
      ? 0x1_0000 - cursor.lastSessionId + latest
      : latest - cursor.lastSessionId;
    if (distance <= 0) {
      throw new Error(`Intervallo BLE non sicuro (${distance} sessioni): il cursore non è stato avanzato`);
    }
    const beyondBatch = distance > MAX_SYNC_BATCH;
    const beyondRetention = sessionCount !== null && distance > sessionCount;
    if (beyondBatch || beyondRetention) {
      if (!allowGap) {
        if (beyondBatch) {
          throw new Error(`Intervallo BLE non sicuro (${distance} sessioni): il cursore non è stato avanzato`);
        }
        throw new Error("Lo storico del manico non contiene più tutte le sessioni mancanti");
      }
      // Explicit recovery (audit B4): without `40d2` only latest is addressable, otherwise the
      // records the handle still keeps, capped to one safe batch. The rest is gone for good.
      const available = sessionCount === null ? 1 : Math.min(sessionCount, MAX_SYNC_BATCH);
      return { sessionIds: lastIds(available), skipped: distance - available };
    }
    return {
      sessionIds: Array.from(
        { length: distance },
        (_, index) => (cursor.lastSessionId + index + 1) & 0xffff,
      ),
      skipped: 0,
    };
  }

  private async readText(service: string, characteristic: string): Promise<string> {
    const value = await this.readCharacteristic(service, characteristic);
    return ascii(bytesFromBase64(value?.value));
  }

  private async syncCapturedDevice(
    device: Device,
    generation: number,
    cursor?: DeviceSyncCursor | null,
    allowGap = false,
  ): Promise<StoredDeviceSession[]> {
    this.assertConnection(device, generation);
    const transactionPrefix = `sonicare-sync-${generation}-${++this.syncSequence}`;
    const latestValue = await this.syncTransaction(
      `${transactionPrefix}-latest`,
      () => device.readCharacteristicForService(
        SONICARE.services.kidsSession,
        SONICARE.characteristics.latestSessionId,
        `${transactionPrefix}-latest`,
      ),
    );
    this.assertConnection(device, generation);
    const latestBytes = bytesFromBase64(latestValue?.value);
    const latest = latestBytes.length >= 2 ? uint16LE(latestBytes) : null;
    if (latest === null) return [];

    let sessionCount: number | null = null;
    let sessionCountReadFailed = false;
    let countValue: Characteristic | null = null;
    try {
      countValue = await this.syncTransaction(
        `${transactionPrefix}-count`,
        () => device.readCharacteristicForService(
          SONICARE.services.kidsSession,
          SONICARE.characteristics.sessionCount,
          `${transactionPrefix}-count`,
        ),
      );
      this.assertConnection(device, generation);
    } catch (error) {
      this.assertConnection(device, generation);
      if (!isCharacteristicNotFoundError(error)) throw error;
      sessionCountReadFailed = true;
    }
    if (sessionCountReadFailed) {
      this.events.onLog("warning", "Impossibile leggere sessionCount BLE; sincronizzazione prudente");
    } else {
      const countBytes = bytesFromBase64(countValue?.value);
      if (countBytes.length !== 2) {
        throw new Error("Payload sessionCount BLE non valido; cursore invariato");
      }
      sessionCount = uint16LE(countBytes);
    }

    const anchorBefore = Date.now();
    let currentHandleTimestampSeconds: number | null = null;
    try {
      const handleTimeValue = await this.syncTransaction(
        `${transactionPrefix}-time`,
        () => device.readCharacteristicForService(
          SONICARE.services.primary,
          SONICARE.characteristics.handleTime,
          `${transactionPrefix}-time`,
        ),
      );
      this.assertConnection(device, generation);
      const handleTimeBytes = bytesFromBase64(handleTimeValue?.value);
      if (handleTimeBytes.length >= 4) currentHandleTimestampSeconds = uint32LE(handleTimeBytes);
    } catch {
      this.assertConnection(device, generation);
      this.events.onLog("warning", "Clock del manico non disponibile: data sessione approssimata");
    }
    const anchorWallTime = Math.floor((anchorBefore + Date.now()) / 2);
    const { sessionIds, skipped } = this.sessionIdsToSync(latest, sessionCount, cursor, allowGap);
    if (skipped > 0) {
      this.events.onLog("warning", `Riallineamento: ${skipped} sessioni del manico non recuperabili saltate`);
    }
    if (!cursor && sessionCountReadFailed) {
      this.events.onLog(
        "warning",
        "Prima sincronizzazione limitata all'ultima sessione: le sessioni precedenti non vengono recuperate",
      );
    }
    const sessions: StoredDeviceSession[] = [];

    for (const sessionId of sessionIds) {
      await this.syncTransaction(
        `${transactionPrefix}-select-${sessionId}`,
        () => device.writeCharacteristicWithResponseForService(
          SONICARE.services.kidsSession,
          SONICARE.characteristics.activeSessionId,
          base64FromBytes([sessionId & 0xff, (sessionId >> 8) & 0xff]),
          `${transactionPrefix}-select-${sessionId}`,
        ),
      );
      this.assertConnection(device, generation);

      let decoded: StoredDeviceSession | null = null;
      for (const [attempt, delayMs] of RECORD_LOAD_DELAYS_MS.entries()) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        this.assertConnection(device, generation);
        const value = await this.syncTransaction(
          `${transactionPrefix}-data-${sessionId}-${attempt}`,
          () => device.readCharacteristicForService(
            SONICARE.services.kidsSession,
            SONICARE.characteristics.sessionData,
            `${transactionPrefix}-data-${sessionId}-${attempt}`,
          ),
        );
        this.assertConnection(device, generation);
        decoded = decodeKidsSession(bytesFromBase64(value?.value), sessionId);
        if (decoded) break;
      }
      if (!decoded) {
        throw new Error(`Record BLE ${sessionId} mancante o non riconosciuto; cursore invariato`);
      }
      const timing = currentHandleTimestampSeconds !== null
        && decoded.handleTimestampSeconds !== undefined
        ? reconstructSessionStart({
          recordHandleTimestampSeconds: decoded.handleTimestampSeconds,
          currentHandleTimestampSeconds,
          anchorWallTime,
          durationSeconds: decoded.durationSeconds,
        })
        : {
          startedAt: anchorWallTime - decoded.durationSeconds * 1_000,
          timeConfidence: "approximate" as const,
        };
      sessions.push({ ...decoded, ...timing });
      this.events.onLog("success", `Sessione ${decoded.sessionId} letta (${decoded.durationSeconds}s)`);
    }

    if (sessions.length > 0) {
      this.events.onLog("success", `${sessions.length} sessioni BLE pronte per il salvataggio atomico`);
    }
    return sessions;
  }

  async syncStoredSessionsSince(
    cursor?: DeviceSyncCursor | null,
    options?: SyncOptions,
  ): Promise<StoredDeviceSession[]> {
    const device = this.device;
    if (!device) throw new Error("Collega prima lo spazzolino");
    const generation = this.connectionGeneration;
    const allowGap = options?.allowGap === true;
    const operation = this.syncQueue.then(() => this.syncCapturedDevice(device, generation, cursor, allowGap));
    this.syncQueue = operation.then(() => undefined, () => undefined);
    return operation;
  }

  async disconnect(): Promise<void> {
    this.operationGeneration += 1;
    this.cancelScan?.();
    this.cancelOperation?.();
    this.managerInstance?.stopDeviceScan();
    await this.resetConnection();
    this.events.onStatus("idle", "Disconnesso");
  }

  destroy(): void {
    this.destroyed = true;
    this.operationGeneration += 1;
    this.cancelScan?.();
    this.cancelOperation?.();
    this.managerInstance?.stopDeviceScan();
    this.connectionGeneration += 1;
    this.cancelSyncTransactions();
    this.clearConnectionSubscriptions();
    this.adapterSubscription?.remove();
    this.adapterSubscription = null;
    void this.device?.cancelConnection().catch(() => undefined);
    this.device = null;
    this.deviceInfo = null;
    const manager = this.managerInstance;
    if (!manager) return;
    try {
      const result = manager.destroy() as unknown;
      if (result && typeof (result as PromiseLike<void>).then === "function") {
        void Promise.resolve(result).catch(() => undefined);
      }
    } catch {
      // The native manager is already unusable; destroy remains best-effort.
    }
  }
}

export function createSonicareClient(events: BleClientEvents): SonicareClient {
  return new NativeSonicareClient(events);
}
