import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { FamilyFileUnlock } from "@/components/family-file-unlock";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrush } from "@/contexts/brush-context";
import { useBrushling } from "@/contexts/brushling-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useBackupHealth } from "@/hooks/use-backup-health";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import type { LockedFamilyFile } from "@/lib/backup-lock";
import { BACKUP_WORTH_SESSIONS, backupHealthRecord, backupIsOld } from "@/lib/backup-health";
import { checkFamilyBackup, familyBackupAvailable, pickFamilyBackup } from "@/lib/family-backup";
import type { FamilyBackupFile } from "@/lib/family-backup-format";

/** In the backup screen: when a family file last left this phone, and a try that it really opens. */
export function BackupHealthCard() {
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { isActive, demoMode } = useBrush();
  const known = useBackupHealth();
  const today = useCurrentDayTimestamp();
  const [locked, setLocked] = useState<LockedFamilyFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  if (!familyBackupAvailable || !known) return null;
  const date = (at: number) => formatDate(at, { day: "numeric", month: "long", year: "numeric" });
  const { health, outside } = known;

  const check = async (backup: FamilyBackupFile) => {
    const { children, sessions } = await checkFamilyBackup(backup);
    await backupHealthRecord.change((previous) => ({ ...previous, checkedAt: Date.now() }));
    const works = t("backupCheck.ok", { date: date(backup.createdAt), children, sessions });
    setResult({ ok: true, text: backupIsOld(backup.createdAt, Date.now()) ? `${works} ${t("backupCheck.old")}` : works });
  };
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setResult(null);
    try {
      await action();
    } catch {
      setResult({ ok: false, text: t("backupCheck.bad") });
    } finally {
      setBusy(false);
    }
  };
  const pick = () => run(async () => {
    setLocked(null);
    const file = await pickFamilyBackup();
    if (file?.kind === "locked") setLocked(file.file);
    else if (file) await check(file.backup);
  });
  const small = [villageStyles.small, { color: colors.muted }];
  return (
    <View testID="backup-health"><VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("backupCheck.title")}</Text>
      <Text style={small}>{t("backupCheck.text")}</Text>
      <Text testID="backup-health-last" style={[villageStyles.body, { color: colors.foreground, fontWeight: "700" }]}>
        {outside === null ? t("backupCheck.never") : t("backupCheck.last", { date: date(outside) })}
        {outside !== null && backupIsOld(outside, today) ? ` ${t("backupCheck.old")}` : ""}
      </Text>
      {health.checkedAt ? <Text style={small}>{t("backupCheck.checked", { date: date(health.checkedAt) })}</Text> : null}
      <Text style={small}>{t("backupCheck.tryHint")}</Text>
      <VillageButton testID="backup-health-try" secondary icon="fact-check" label={t("backupCheck.try")} disabled={busy || isActive || demoMode} onPress={() => void pick()} />
      {locked ? (
        <FamilyFileUnlock
          key={locked.lock.keyId + locked.createdAt}
          file={locked}
          onOpen={(backup) => {
            setLocked(null);
            void run(() => check(backup));
          }}
        />
      ) : null}
      {result ? (
        <Text testID="backup-health-result" accessibilityLiveRegion="polite" accessibilityRole={result.ok ? undefined : "alert"} style={[villageStyles.body, { color: result.ok ? colors.success : colors.error }]}>
          {result.text}
        </Text>
      ) : null}
    </VillageCard></View>
  );
}

/** In the Family area, only when there is something to lose and no recent file outside the phone. */
export function BackupReminder() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const router = useRouter();
  const { t } = useI18n();
  const { demoMode } = useBrush();
  const { stats } = useBrushling();
  const known = useBackupHealth();
  const today = useCurrentDayTimestamp();
  if (!familyBackupAvailable || demoMode || !known || stats.completedSessions < BACKUP_WORTH_SESSIONS) return null;
  const { health, outside } = known;
  if (!backupIsOld(outside, today) || !backupIsOld(health.snoozedAt, today)) return null;
  return (
    <View testID="backup-reminder"><VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("backupCheck.title")}</Text>
      <Text style={[villageStyles.body, { color: colors.foreground }]}>{t(outside === null ? "backupCheck.never" : "backupCheck.oldFamily")}</Text>
      <View style={villageStyles.row}>
        <VillageButton testID="backup-reminder-open" icon="backup" label={t("backupCheck.go")} onPress={() => router.push("/(tabs)/backup")} />
        <VillageButton
          testID="backup-reminder-later"
          secondary
          label={t("backupCheck.later")}
          onPress={() => runAction(backupHealthRecord.change((previous) => ({ ...previous, snoozedAt: Date.now() })))}
        />
      </View>
    </VillageCard></View>
  );
}
