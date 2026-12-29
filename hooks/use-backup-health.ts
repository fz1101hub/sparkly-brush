import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { useFamilyRecord } from "@/hooks/use-family-record";
import { backupHealthRecord, lastOutside, type BackupHealth } from "@/lib/backup-health";
import { loadAutoBackup } from "@/lib/family-backup";

/** What is known of the family files outside this phone; null until it is read. */
export function useBackupHealth(): { health: BackupHealth; outside: number | null } | null {
  const health = useFamilyRecord(backupHealthRecord);
  /** When the automatic copy in the parent's folder last worked; undefined until it is read. */
  const [copiedAt, setCopiedAt] = useState<number | null | undefined>(undefined);
  // Read at every visit: the automatic copy is made while the tabs stay mounted.
  useFocusEffect(useCallback(() => {
    let active = true;
    void loadAutoBackup().then(({ enabled, lastAt, directoryUri, copyFailed }) => {
      if (active) setCopiedAt(enabled && directoryUri && !copyFailed ? lastAt : null);
    });
    return () => {
      active = false;
    };
  }, []));
  return health && copiedAt !== undefined ? { health, outside: lastOutside(health, copiedAt) } : null;
}
