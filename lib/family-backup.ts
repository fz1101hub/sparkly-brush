import type { FamilyBackupFile } from "@/lib/family-backup-format";

/** Web: the family file needs the complete SQLite backup, made only by the iOS and Android app. */
export const familyBackupAvailable = false;
const unavailable = "Il backup di famiglia è disponibile nell’app iOS e Android";

export async function exportFamilyBackup(_dialogTitle: string, _defaultName: string): Promise<{ children: number; sessions: number }> {
  throw new Error(unavailable);
}

export async function pickFamilyBackup(): Promise<FamilyBackupFile | null> {
  throw new Error(unavailable);
}

export async function restoreFamilyBackup(_backup: FamilyBackupFile, _defaultName: string): Promise<string[]> {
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
export async function openAutoBackup(_uri: string): Promise<FamilyBackupFile> {
  throw new Error(unavailable);
}
export async function shareAutoBackup(_uri: string, _dialogTitle: string): Promise<void> {
  throw new Error(unavailable);
}
export async function deleteFamilyFiles(): Promise<void> {}
