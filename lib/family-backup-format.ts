import type { LockedFamilyFile } from "@/lib/backup-lock";
import { MAX_FAMILY_PROFILES, MAX_PROFILE_NAME_LENGTH, type ChildProfile, type FamilyProfiles } from "@/lib/family-profiles";
import { normalizeFamilyQuiz, type FamilyQuiz } from "@/lib/family-quiz";
import { normalizeFamilyStories, type FamilyStories } from "@/lib/family-stories";
import { normalizeGrownUps, type GrownUps } from "@/lib/grown-ups";
import { normalizeSavedReadings, type SavedReading } from "@/lib/home-voices";
import { normalizeMoonTrips, type MoonTrips } from "@/lib/moon-trip";
import { PRIMARY_PROFILE_ID } from "@/lib/profile-scope";

/**
 * The whole family in one file (voce 69): each child's complete backup (the same SQLite file a
 * single-child backup makes) with the list of profiles. Restoring it brings back every child.
 */
export const FAMILY_BACKUP_FORMAT = "brushlings-family";
export const FAMILY_BACKUP_EXTENSION = "brushlings-family";

export type FamilyBackupChild = { profileId: string; name: string; sessionCount: number; database: string };
export type FamilyBackupFile = {
  format: typeof FAMILY_BACKUP_FORMAT;
  version: 1;
  createdAt: number;
  profiles: ChildProfile[];
  children: FamilyBackupChild[];
  /** The grown-ups' brushings; missing in the files made before they existed. */
  grownUps?: GrownUps;
  /** The parents' questions, stories and recordings, as text; missing in older files. */
  familyQuiz?: FamilyQuiz;
  familyStories?: FamilyStories;
  homeVoices?: SavedReading[];
  /** The trip to the Moon with other families; missing in older files. */
  moonTrips?: MoonTrips;
};

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/** A family file as it was picked: open, or closed by a password this phone does not know. */
export type FamilyFile = { kind: "open"; backup: FamilyBackupFile } | { kind: "locked"; file: LockedFamilyFile };

export function readFamilyJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Error("File di famiglia illeggibile");
  }
}

export const parseFamilyBackup = (text: string): FamilyBackupFile => familyBackupFrom(readFamilyJson(text));

export function familyBackupFrom(raw: unknown): FamilyBackupFile {
  const value = raw as Partial<FamilyBackupFile> | null;
  if (!value || value.format !== FAMILY_BACKUP_FORMAT || value.version !== 1 || !Array.isArray(value.profiles) || !Array.isArray(value.children)) {
    throw new Error("Non è un backup di famiglia");
  }
  const profiles = value.profiles.filter((profile): profile is ChildProfile =>
    Boolean(profile) && typeof profile.id === "string" && /^[a-z0-9-]{1,64}$/.test(profile.id)
    && typeof profile.name === "string" && profile.name.trim().length > 0 && Number.isFinite(profile.createdAt))
    // Longer than the app accepts: shortened, or the family list could not be opened any more.
    .map((profile) => ({ id: profile.id, name: [...profile.name.trim()].slice(0, MAX_PROFILE_NAME_LENGTH).join("").trim(), createdAt: profile.createdAt }));
  const ids = new Set(profiles.map((profile) => profile.id));
  const children = value.children.filter((child): child is FamilyBackupChild =>
    Boolean(child) && typeof child.profileId === "string" && ids.has(child.profileId)
    && typeof child.database === "string" && child.database.length > 0 && BASE64.test(child.database)
    && Number.isInteger(child.sessionCount) && child.sessionCount >= 0);
  if (!children.length || new Set(children.map((child) => child.profileId)).size !== children.length) {
    throw new Error("Backup di famiglia senza bambini validi");
  }
  return {
    format: FAMILY_BACKUP_FORMAT,
    version: 1,
    createdAt: Number.isFinite(value.createdAt) ? Number(value.createdAt) : 0,
    profiles,
    children: children.map((child) => ({ ...child, name: profiles.find((profile) => profile.id === child.profileId)!.name })),
    ...(value.grownUps !== undefined ? { grownUps: normalizeGrownUps(value.grownUps) } : {}),
    ...(value.familyQuiz !== undefined ? { familyQuiz: normalizeFamilyQuiz(value.familyQuiz) } : {}),
    ...(value.familyStories !== undefined ? { familyStories: normalizeFamilyStories(value.familyStories) } : {}),
    ...(value.homeVoices !== undefined ? { homeVoices: normalizeSavedReadings(value.homeVoices) } : {}),
    ...(value.moonTrips !== undefined ? { moonTrips: normalizeMoonTrips(value.moonTrips) } : {}),
  };
}

/**
 * The family after the restore: the children of the file come back with their ids and names; the
 * ones only on this phone stay. Beyond the family's limit the last ones of the file are left out
 * (`skipped`, their names).
 */
export function mergeFamilyProfiles(
  current: FamilyProfiles,
  backup: FamilyBackupFile,
): { family: FamilyProfiles; restored: string[]; skipped: string[] } {
  const profiles = [...current.profiles];
  const restored: string[] = [];
  const skipped: string[] = [];
  for (const child of backup.children) {
    const fromFile = backup.profiles.find((profile) => profile.id === child.profileId)!;
    const index = profiles.findIndex((profile) => profile.id === child.profileId);
    if (index >= 0) profiles[index] = { ...profiles[index], name: fromFile.name };
    else if (profiles.length < MAX_FAMILY_PROFILES) profiles.push({ ...fromFile });
    else {
      skipped.push(fromFile.name);
      continue;
    }
    restored.push(child.profileId);
  }
  if (!profiles.some((profile) => profile.id === PRIMARY_PROFILE_ID)) {
    throw new Error("Il profilo principale manca");
  }
  return { family: { ...current, profiles }, restored, skipped };
}
