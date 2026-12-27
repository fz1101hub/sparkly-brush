import type { BackupLock, LockedFamilyFile, Progress } from "@/lib/backup-lock";
import type { FamilyBackupFile, FamilyFile } from "@/lib/family-backup-format";
import type { MergePlan } from "@/lib/family-merge";

/** Web: the family file needs the complete SQLite backup, made only by the iOS and Android app. */
export const familyBackupAvailable = false;
const unavailable = "Il backup di famiglia è disponibile nell’app iOS e Android";

export async function exportFamilyBackup(_dialogTitle: string, _defaultName: string): Promise<{ children: number; sessions: number; createdAt: number }> {
  throw new Error(unavailable);
}

export async function pickFamilyBackup(): Promise<FamilyFile | null> {
  throw new Error(unavailable);
}

export async function unlockFamilyFile(
  _file: LockedFamilyFile,
  _secret: { password: string } | { code: string },
  _onProgress?: Progress,
): Promise<{ backup: FamilyBackupFile; lock: BackupLock } | null> {
  throw new Error(unavailable);
}

export type MergedChild = { name: string; added: number | null };

export async function mergeFamilyBackup(_backup: FamilyBackupFile, _plan: MergePlan, _defaultName: string): Promise<MergedChild[]> {
  throw new Error(unavailable);
}

export async function restoreFamilyBackup(_backup: FamilyBackupFile, _defaultName: string): Promise<string[]> {
  throw new Error(unavailable);
}

export async function checkFamilyBackup(_backup: FamilyBackupFile): Promise<{ children: number; sessions: number }> {
  throw new Error(unavailable);
}

export class FamilyRestoreInterrupted extends Error {}

export type AutoBackupSettings = { enabled: boolean; lastAt: number | null; directoryUri: string | null; copyFailed: boolean };
export type AutoBackupFile = { uri: string; day: string };
const NO_AUTO_BACKUP: AutoBackupSettings = { enabled: false, lastAt: null, directoryUri: null, copyFailed: false };

export async function loadAutoBackup(): Promise<AutoBackupSettings> {
  return NO_AUTO_BACKUP;
}
export async function updateAutoBackup(_patch: Partial<AutoBackupSettings>): Promise<AutoBackupSettings> {
  return NO_AUTO_BACKUP;
}
export async function runAutoBackupIfDue(_now: number, _defaultName: string, _force = false): Promise<boolean> {
  return false;
}
export async function chooseAutoBackupFolder(): Promise<string | null> {
  throw new Error(unavailable);
}
export async function listAutoBackups(): Promise<AutoBackupFile[]> {
  return [];
}
export async function openAutoBackup(_uri: string): Promise<FamilyFile> {
  throw new Error(unavailable);
}
export async function shareAutoBackup(_file: AutoBackupFile, _dialogTitle: string): Promise<void> {
  throw new Error(unavailable);
}
export async function deleteFamilyFiles(): Promise<void> {}
