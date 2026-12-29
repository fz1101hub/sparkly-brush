import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import {
  loadBackupLock,
  loadKnownKeys,
  lockText,
  openWithCode,
  openWithPassword,
  openWithPhone,
  parseLockedFile,
  rememberKey,
  type BackupLock,
  type LockedFamilyFile,
  type Progress,
} from "@/lib/backup-lock";
import { createBackupManifest, parseBackupManifest, type BrushlingsBackupManifest } from "@/lib/backup";
import { getBracesStorage } from "@/lib/braces";
import { getBrushStorage } from "./brush-storage.native";
import { getBrushlingStorage } from "@/lib/brushling-storage";
import { addReadings, deleteHomeVoiceFiles, saveReadings } from "./home-voice-files.native";
import { deleteOwnSongs } from "./own-song-files.native";
import { clearLeftoverFiles } from "./leftover-files.native";
import { getExtrasStorage } from "@/lib/extras";
import {
  FAMILY_BACKUP_EXTENSION,
  FAMILY_BACKUP_FORMAT,
  familyBackupFrom,
  mergeFamilyProfiles,
  parseFamilyBackup,
  readFamilyJson,
  type FamilyBackupChild,
  type FamilyBackupFile,
  type FamilyFile,
} from "@/lib/family-backup-format";
import { localDateKey } from "@/lib/day-progress";
import { joinGrownUps, mergeExtras, mergePlanProblem, mergeVillage, type MergePlan } from "@/lib/family-merge";
import { loadFamilyProfiles, saveFamilyProfiles } from "@/lib/family-profiles";
import { familyQuizRecord, joinFamilyQuiz } from "@/lib/family-quiz";
import { familyStoriesRecord, joinFamilyStories } from "@/lib/family-stories";
import { joinMoonTrips, moonTripRecord } from "@/lib/moon-trip";
import { familyStoryKey, isFamilyStoryKey } from "@/lib/home-voices";
import { changeGrownUps, loadGrownUps, mergeGrownUps } from "@/lib/grown-ups";
import { runRestoreOperation } from "@/lib/history-operation";
import { getParentRewardsStorage } from "@/lib/parent-rewards";
import { getPreferencesStorage } from "@/lib/preferences";
import { DEFAULT_REMINDERS, getReminderService } from "@/lib/reminders";
import { getRestoreStorage, type RestoreSnapshot } from "@/lib/restore-journal";
import { getThemeStorage } from "@/lib/theme-storage";
import { getVillageStorage } from "@/lib/village";

export const familyBackupAvailable = true;

/** Everything one child has, read from that child's stores (also when another child is active). */
async function loadSnapshot(profileId: string): Promise<RestoreSnapshot> {
  // Closes a restore of this child that was interrupted: its settings may still be in the journal.
  await getBrushStorage(profileId).initializeHistoryStorage();
  const brushling = getBrushlingStorage(profileId);
  const [profile, customization, preferences, parentRewards, village, braces, themeId, reminders, extras] = await Promise.all([
    brushling.loadBrushlingProfile(),
    brushling.loadCustomizationState(),
    getPreferencesStorage(profileId).loadAppPreferences(),
    getParentRewardsStorage(profileId).loadParentRewards(),
    getVillageStorage(profileId).load(),
    getBracesStorage(profileId).load(),
    getThemeStorage(profileId).loadThemeId(),
    getReminderService(profileId).load().catch(() => ({ ...DEFAULT_REMINDERS })),
    getExtrasStorage(profileId).load(),
  ]);
  return { profile, customization, preferences, parentRewards, village, braces, themeId, reminders, extras };
}

async function profileManifest(profileId: string): Promise<BrushlingsBackupManifest> {
  const snapshot = await loadSnapshot(profileId);
  const { lifetimeProgress } = await getBrushStorage(profileId).loadHistoryBundle();
  return createBackupManifest(snapshot.profile, snapshot.customization, lifetimeProgress, Date.now(), {
    preferences: snapshot.preferences,
    parentRewards: snapshot.parentRewards,
    village: snapshot.village,
    braces: snapshot.braces,
    themeId: snapshot.themeId,
    reminders: snapshot.reminders,
    extras: snapshot.extras,
  });
}

/** The family file's text: each child's complete backup, made one after the other. */
export async function buildFamilyBackup(defaultName: string): Promise<FamilyBackupFile> {
  const family = await loadFamilyProfiles(defaultName);
  const children: FamilyBackupChild[] = [];
  for (const profile of family.profiles) {
    const manifest = await profileManifest(profile.id);
    const made = await getBrushStorage(profile.id).createCompleteBackupDatabase(JSON.stringify(manifest), `sparkly-family-${profile.id}.brushlings`);
    const file = new File(made.uri);
    try {
      children.push({ profileId: profile.id, name: profile.name, sessionCount: made.sessionCount, database: await file.base64() });
    } finally {
      if (file.exists) file.delete();
    }
  }
  return {
    format: FAMILY_BACKUP_FORMAT,
    version: 1,
    createdAt: Date.now(),
    profiles: family.profiles,
    children,
    grownUps: await loadGrownUps(),
    familyQuiz: await familyQuizRecord.load(),
    familyStories: await familyStoriesRecord.load(),
    homeVoices: await saveReadings(),
    moonTrips: await moonTripRecord.load(),
  };
}

/** As it leaves the phone: closed with the family's password, when there is one. */
async function familyFileText(backup: FamilyBackupFile): Promise<string> {
  // A record that cannot be read stops the file: it must not go out open by mistake.
  const { current } = await loadBackupLock();
  const text = JSON.stringify(backup);
  return current ? lockText(text, current, backup.createdAt) : text;
}

async function readFamilyFile(text: string): Promise<FamilyFile> {
  const value = readFamilyJson(text);
  const file = parseLockedFile(value);
  if (!file) return { kind: "open", backup: familyBackupFrom(value) };
  const opened = await openWithPhone(file, await loadKnownKeys());
  return opened === null ? { kind: "locked", file } : { kind: "open", backup: parseFamilyBackup(opened) };
}

/** null: not the right password or code. From now on this phone opens the same files by itself. */
export async function unlockFamilyFile(
  file: LockedFamilyFile,
  secret: { password: string } | { code: string },
  onProgress?: Progress,
): Promise<{ backup: FamilyBackupFile; lock: BackupLock } | null> {
  const opened = "password" in secret
    ? await openWithPassword(file, secret.password, Date.now(), onProgress)
    : await openWithCode(file, secret.code, Date.now());
  if (!opened) return null;
  const backup = parseFamilyBackup(opened.text);
  // The file is open: not being able to remember its key must not keep the family out.
  await rememberKey(opened.lock).catch(() => undefined);
  return { backup, lock: opened.lock };
}

/** `createdAt`: for noteShared, once the parent says the file is safe: closing the sheet looks the same. */
export async function exportFamilyBackup(dialogTitle: string, defaultName: string): Promise<{ children: number; sessions: number; createdAt: number }> {
  const backup = await buildFamilyBackup(defaultName);
  // Kept until the next start, like the single backups: the receiving app may still be reading it.
  const file = new File(Paths.cache, `sparkly-share-famiglia-${localDateKey(backup.createdAt)}.${FAMILY_BACKUP_EXTENSION}`);
  if (file.exists) file.delete();
  file.create();
  file.write(await familyFileText(backup));
  let handed = false;
  try {
    if (!(await Sharing.isAvailableAsync())) throw new Error("La condivisione file non è disponibile su questo dispositivo");
    await Sharing.shareAsync(file.uri, { mimeType: "application/json", UTI: "public.json", dialogTitle });
    handed = true;
  } finally {
    if (!handed && file.exists) file.delete();
  }
  return { children: backup.children.length, sessions: backup.children.reduce((sum, child) => sum + child.sessionCount, 0), createdAt: backup.createdAt };
}

export async function pickFamilyBackup(): Promise<FamilyFile | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: ["application/json", "application/octet-stream", "*/*"], copyToCacheDirectory: true });
  if (result.canceled || !result.assets?.[0]) return null;
  const picked = new File(result.assets[0].uri);
  try {
    return await readFamilyFile(await picked.text());
  } finally {
    if (picked.exists) picked.delete();
  }
}

/** Some children had already been replaced when the restore stopped. */
export class FamilyRestoreInterrupted extends Error {}

type PreparedChild = { profileId: string; uri: string; manifest: BrushlingsBackupManifest };

/** Every child's database is opened and checked before anything on the phone changes. */
async function prepareChild(child: FamilyBackupChild): Promise<PreparedChild> {
  const temporary = new File(Paths.cache, `sparkly-import-family-${child.profileId}.brushlings`);
  if (temporary.exists) temporary.delete();
  temporary.create();
  try {
    temporary.write(child.database, { encoding: "base64" });
    const inspection = await getBrushStorage(child.profileId).inspectCompleteBackupDatabase(temporary.uri);
    const manifest = parseBackupManifest(inspection.manifestJson);
    if (inspection.sessionCount !== manifest.archivedSessionCount) {
      throw new Error("Il backup non contiene tutte le sessioni dichiarate");
    }
    return { profileId: child.profileId, uri: inspection.uri, manifest };
  } finally {
    if (temporary.exists) temporary.delete();
  }
}

/**
 * «Funziona davvero?»: every child's database in the file is opened and checked as before a
 * restore, and nothing on the phone changes.
 */
export async function checkFamilyBackup(backup: FamilyBackupFile): Promise<{ children: number; sessions: number }> {
  clearLeftoverFiles();
  let sessions = 0;
  for (const child of backup.children) {
    const { uri, manifest } = await prepareChild(child);
    sessions += manifest.archivedSessionCount;
    const copy = new File(uri);
    if (copy.exists) copy.delete();
  }
  return { children: backup.children.length, sessions };
}

async function restoreChild({ profileId, uri, manifest }: PreparedChild): Promise<void> {
  const storage = getBrushStorage(profileId);
  const journal = getRestoreStorage(profileId);
  const previous = await loadSnapshot(profileId);
  const next: RestoreSnapshot = {
    profile: manifest.profile,
    customization: manifest.customization,
    preferences: manifest.preferences,
    parentRewards: manifest.parentRewards,
    village: manifest.village ?? previous.village,
    braces: manifest.braces ?? previous.braces,
    themeId: manifest.themeId ?? previous.themeId,
    reminders: manifest.reminders ?? previous.reminders,
    extras: manifest.extras ?? previous.extras,
  };
  const restoreId = await journal.beginApplicationRestore(previous, next);
  await storage.restoreCompleteBackupDatabase(uri, restoreId);
  // The database now carries this restore: the journal applies the file's settings and closes.
  await journal.recoverApplicationRestore(restoreId);
}

/**
 * Restores every child of the file with the same journal as a single restore: if the phone stops
 * halfway, each child comes back either as before or as in the file. The screens still hold the
 * old data, so the caller starts the app again, also after a FamilyRestoreInterrupted.
 */
export async function restoreFamilyBackup(backup: FamilyBackupFile, defaultName: string): Promise<string[]> {
  // The cleaning of the first start must come before the copies made here, not after them.
  clearLeftoverFiles();
  const prepared: PreparedChild[] = [];
  try {
    for (const child of backup.children) prepared.push(await prepareChild(child));
    return await runRestoreOperation(async () => {
      const { family, restored } = mergeFamilyProfiles(await loadFamilyProfiles(defaultName), backup);
      await saveFamilyProfiles(family);
      try {
        for (const child of prepared.filter((item) => restored.includes(item.profileId))) await restoreChild(child);
      } catch (error) {
        throw new FamilyRestoreInterrupted(error instanceof Error ? error.message : undefined);
      }
      const { grownUps } = backup;
      if (grownUps) await changeGrownUps((current) => mergeGrownUps(current, grownUps));
      await addFamilyContents(backup);
      return restored;
    });
  } finally {
    for (const { uri } of prepared) {
      const copy = new File(uri);
      if (copy.exists) copy.delete();
    }
  }
}

/** What the parents made for everyone; adding it twice changes nothing. */
async function addFamilyContents({ familyQuiz, familyStories, homeVoices, moonTrips }: FamilyBackupFile): Promise<void> {
  if (familyQuiz) await familyQuizRecord.change((current) => joinFamilyQuiz(current, familyQuiz));
  if (familyStories) await familyStoriesRecord.change((current) => joinFamilyStories(current, familyStories));
  if (moonTrips) await moonTripRecord.change((current) => joinMoonTrips(current, moonTrips));
  if (!homeVoices) return;
  // A story there was no room for: its recordings would have nothing to be read from.
  const { stories } = await familyStoriesRecord.load();
  await addReadings(homeVoices.filter(({ story }) => !isFamilyStoryKey(story) || stories.some(({ id }) => familyStoryKey(id) === story)));
}

/** What the merge did for one child; `added`: null for a child who was not on this phone. */
export type MergedChild = { name: string; added: number | null };

/**
 * Adds the other phone's brushings, days, notes and teeth to the children the parent matched, and
 * the children who were not here. Every file is checked before anything changes; each child is
 * merged in one step and doing it again adds nothing, so an interruption only needs a second try.
 */
export async function mergeFamilyBackup(backup: FamilyBackupFile, plan: MergePlan, defaultName: string): Promise<MergedChild[]> {
  clearLeftoverFiles();
  const chosen = backup.children.filter((child) => plan[child.profileId] && plan[child.profileId].kind !== "skip");
  const prepared: PreparedChild[] = [];
  try {
    for (const child of chosen) prepared.push(await prepareChild(child));
    return await runRestoreOperation(async () => {
      const family = await loadFamilyProfiles(defaultName);
      if (mergePlanProblem(plan, family.profiles, backup)) throw new Error("Unione non possibile");
      const done: MergedChild[] = [];
      try {
        for (const child of prepared) {
          const choice = plan[child.profileId];
          const { name, createdAt } = backup.profiles.find((profile) => profile.id === child.profileId)!;
          if (choice.kind === "merge") {
            done.push({ name: family.profiles.find((profile) => profile.id === choice.into)!.name, added: await mergeChild(child, choice.into) });
            continue;
          }
          // «primary» is the first child of every phone: here it needs an id of its own.
          const free = !family.profiles.some((profile) => profile.id === child.profileId);
          const id = free ? child.profileId : `child-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
          family.profiles = [...family.profiles, { id, name, createdAt }];
          await saveFamilyProfiles(family);
          await restoreChild({ ...child, profileId: id });
          done.push({ name, added: null });
        }
      } catch (error) {
        throw new FamilyRestoreInterrupted(error instanceof Error ? error.message : undefined);
      }
      const { grownUps } = backup;
      if (grownUps) await changeGrownUps((current) => joinGrownUps(current, grownUps));
      await addFamilyContents(backup);
      return done;
    });
  } finally {
    for (const { uri } of prepared) {
      const copy = new File(uri);
      if (copy.exists) copy.delete();
    }
  }
}

async function mergeChild({ uri, manifest }: PreparedChild, into: string): Promise<number> {
  const storage = getBrushStorage(into);
  // Closes a restore of this child that was interrupted before anything is added to it.
  await storage.initializeHistoryStorage();
  const added = await storage.mergeCompleteBackupDatabase(uri);
  const extras = getExtrasStorage(into);
  if (manifest.extras) await extras.save(mergeExtras(await extras.load(), manifest.extras));
  const village = getVillageStorage(into);
  if (manifest.village) await village.save(mergeVillage(await village.load(), manifest.village));
  return added;
}

/**
 * Automatic weekly backup (voce 44), with no server: the family file is written in the app's
 * documents (the last four are kept, and the backup screen opens or shares them) and, on Android,
 * also in a folder the parent chose once (for example one synced with Google Drive).
 */
export const AUTO_BACKUP_KEY = "brushlings.auto-backup.v1";
export const AUTO_BACKUP_EVERY_MS = 7 * 86_400_000;
const RETRY_COPY_AFTER_MS = 86_400_000;
const KEEP_AUTO_BACKUPS = 4;
const AUTO_BACKUP_NAME = /^famiglia-(\d{4}-\d{2}-\d{2}).*brushlings-family/;
/** `copyFailed`: the last copy in the chosen folder did not work (removed, or access revoked). */
export type AutoBackupSettings = { enabled: boolean; lastAt: number | null; directoryUri: string | null; copyFailed: boolean };
export type AutoBackupFile = { uri: string; day: string };

const NO_AUTO_BACKUP: AutoBackupSettings = { enabled: false, lastAt: null, directoryUri: null, copyFailed: false };
let autoBackupWrites: Promise<unknown> = Promise.resolve();

export async function loadAutoBackup(): Promise<AutoBackupSettings> {
  try {
    const raw = await AsyncStorage.getItem(AUTO_BACKUP_KEY);
    const value = raw ? (JSON.parse(raw) as Partial<AutoBackupSettings>) : {};
    return {
      enabled: value.enabled === true,
      lastAt: typeof value.lastAt === "number" ? value.lastAt : null,
      directoryUri: typeof value.directoryUri === "string" ? value.directoryUri : null,
      copyFailed: value.copyFailed === true,
    };
  } catch {
    return NO_AUTO_BACKUP;
  }
}

/** Changes only these fields of what is saved now: the parent may choose while a backup runs. */
export function updateAutoBackup(patch: Partial<AutoBackupSettings>): Promise<AutoBackupSettings> {
  const next = autoBackupWrites.catch(() => undefined).then(async () => {
    const settings = { ...(await loadAutoBackup()), ...patch };
    await AsyncStorage.setItem(AUTO_BACKUP_KEY, JSON.stringify(settings));
    return settings;
  });
  autoBackupWrites = next;
  return next;
}

export async function chooseAutoBackupFolder(): Promise<string | null> {
  const directory = await Directory.pickDirectoryAsync();
  return directory?.uri ?? null;
}

const autoBackupFolder = () => new Directory(Paths.document, "backup");

function autoBackupsIn(folder: Directory): (AutoBackupFile & { file: File })[] {
  if (!folder.exists) return [];
  return folder.list()
    .filter((entry): entry is File => entry instanceof File)
    .flatMap((file) => {
      const day = AUTO_BACKUP_NAME.exec(decodeURIComponent(file.name))?.[1];
      return day ? [{ uri: file.uri, day, file }] : [];
    })
    .sort((first, second) => second.day.localeCompare(first.day));
}

/** The automatic files kept in the app, newest first. */
export async function listAutoBackups(): Promise<AutoBackupFile[]> {
  return autoBackupsIn(autoBackupFolder()).map(({ uri, day }) => ({ uri, day }));
}

export async function openAutoBackup(uri: string): Promise<FamilyFile> {
  return readFamilyFile(await new File(uri).text());
}

export async function shareAutoBackup({ uri }: AutoBackupFile, dialogTitle: string): Promise<void> {
  await Sharing.shareAsync(uri, { mimeType: "application/json", UTI: "public.json", dialogTitle });
}

/** With «delete all data»: the automatic files and whatever a share left in the cache. */
export async function deleteFamilyFiles(): Promise<void> {
  const folder = autoBackupFolder();
  if (folder.exists) folder.delete();
  deleteHomeVoiceFiles();
  deleteOwnSongs();
  clearLeftoverFiles(true);
}

/** `now` in the past of the last backup means the clock was wrong then: the backup is due. */
function autoBackupDue({ enabled, lastAt, copyFailed }: AutoBackupSettings, now: number): boolean {
  if (!enabled) return false;
  return lastAt === null || now < lastAt || now - lastAt >= (copyFailed ? RETRY_COPY_AFTER_MS : AUTO_BACKUP_EVERY_MS);
}

/** `force`: as soon as the parent turns it on or chooses a folder, without waiting for the week. */
export async function runAutoBackupIfDue(now: number, defaultName: string, force = false): Promise<boolean> {
  if (!force && !autoBackupDue(await loadAutoBackup(), now)) return false;
  const text = await familyFileText(await buildFamilyBackup(defaultName));
  const name = `famiglia-${localDateKey(now)}.${FAMILY_BACKUP_EXTENSION}`;
  const folder = autoBackupFolder();
  if (!folder.exists) folder.create();
  const file = new File(folder, name);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  autoBackupsIn(folder).slice(KEEP_AUTO_BACKUPS).forEach((old) => old.file.delete());
  // Read now: the folder may have been chosen while the file was being made.
  const { directoryUri } = await loadAutoBackup();
  let copyFailed = false;
  if (directoryUri) {
    try {
      const chosen = new Directory(directoryUri);
      autoBackupsIn(chosen).filter((old) => old.day === localDateKey(now)).forEach((old) => old.file.delete());
      // A generic type: with «application/json» Android would add «.json» to the name.
      chosen.createFile(name, "application/octet-stream").write(text);
      autoBackupsIn(chosen).slice(KEEP_AUTO_BACKUPS).forEach((old) => old.file.delete());
    } catch {
      copyFailed = true;
    }
  }
  await updateAutoBackup({ lastAt: now, copyFailed });
  return true;
}
