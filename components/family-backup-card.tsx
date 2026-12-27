import { useCallback, useEffect, useState } from "react";
import { Platform, StyleSheet, Switch, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { FamilyFilePreview, type FamilyFileChoice } from "@/components/family-file-preview";
import { FamilyFileUnlock } from "@/components/family-file-unlock";
import { VillageButton } from "@/components/village-ui";
import { useAppRestart } from "@/contexts/app-restart";
import { useBrush } from "@/contexts/brush-context";
import { useFamily } from "@/contexts/family-context";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { noteShared } from "@/lib/backup-health";
import { keepBackupLock, loadBackupLock, type BackupLock } from "@/lib/backup-lock";
import { showMessage } from "@/lib/dialogs";
import type { FamilyBackupFile, FamilyFile } from "@/lib/family-backup-format";
import {
  chooseAutoBackupFolder,
  exportFamilyBackup,
  familyBackupAvailable,
  FamilyRestoreInterrupted,
  listAutoBackups,
  loadAutoBackup,
  mergeFamilyBackup,
  openAutoBackup,
  pickFamilyBackup,
  restoreFamilyBackup,
  runAutoBackupIfDue,
  shareAutoBackup,
  updateAutoBackup,
  type AutoBackupFile,
  type AutoBackupSettings,
} from "@/lib/family-backup";
import { reminderAdapter } from "@/lib/reminder-platform";
import { getReminderService, reminderText } from "@/lib/reminders";

/** A phone with its own password keeps it. */
const keepsNoLock = () => loadBackupLock().then((record) => record.current === null, () => false);

/**
 * The whole family in one file (voce 69) and the automatic weekly backup (voce 44), in the backup
 * screen. A family file can replace the children in it or be merged into this phone (mum's and
 * dad's phones); either way the app starts again.
 * `only`: just that half, inside a step of the new-phone guide.
 */
export function FamilyBackupCard({ only }: { only?: "export" | "restore" }) {
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const restart = useAppRestart();
  const { isActive, demoMode, history } = useBrush();
  const { profiles } = useFamily();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // When the file just offered to other apps was made: only the parent knows whether it was saved.
  const [offered, setOffered] = useState<number | null>(null);
  const [picked, setPicked] = useState<FamilyFile | null>(null);
  // The password of the opened file, offered to a phone that has none.
  const [lock, setLock] = useState<BackupLock | null>(null);
  const [auto, setAuto] = useState<AutoBackupSettings | null>(null);
  const [files, setFiles] = useState<AutoBackupFile[]>([]);
  const defaultName = t("family.profile.defaultName");
  const day = (key: string) => formatDate(new Date(`${key}T12:00:00`).getTime(), { day: "numeric", month: "long", year: "numeric" });

  const reload = useCallback(async () => {
    const [settings, kept] = await Promise.all([loadAutoBackup(), listAutoBackups().catch(() => [])]);
    setAuto(settings);
    setFiles(kept);
  }, []);
  useEffect(() => {
    let active = true;
    void Promise.all([loadAutoBackup(), listAutoBackups().catch(() => [])]).then(([settings, kept]) => {
      if (!active) return;
      setAuto(settings);
      setFiles(kept);
    });
    return () => {
      active = false;
    };
  }, []);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch {
      setMessage(t("familyBackup.failed"));
    } finally {
      setBusy(false);
    }
  };
  const show = (file: FamilyFile | null) => {
    setLock(null);
    setPicked(file);
  };
  const blocked = busy || isActive || demoMode || !familyBackupAvailable;
  /** Changes the automatic backup and makes one now, so the parent sees at once whether it works. */
  const changeAuto = (patch: Partial<AutoBackupSettings>) => run(async () => {
    const next = await updateAutoBackup(patch);
    setAuto(next);
    if (!next.enabled) return;
    await runAutoBackupIfDue(Date.now(), defaultName, true);
    await reload();
    if (!(await loadAutoBackup()).copyFailed) setMessage(t("familyBackup.autoDone"));
  });
  const apply = async (backup: FamilyBackupFile, choice: FamilyFileChoice) => {
    // Before the data: if it fails nothing has changed, and no later file leaves without it.
    if (choice.lock) await keepBackupLock(choice.lock);
    try {
      if (choice.way === "join") {
        const merged = await mergeFamilyBackup(backup, choice.plan, defaultName);
        const lines = merged.map(({ name, added }) => (added === null ? `${name}: ${t("merge.new")}` : t("merge.doneChild", { name, count: added })));
        showMessage(t("merge.doneTitle"), [...lines, t("merge.doneOther")].join("\n"));
      } else {
        const restored = await restoreFamilyBackup(backup, defaultName);
        // On a new phone this asks for the permission; if refused, the reminder settings show it.
        for (const profile of backup.profiles.filter((item) => restored.includes(item.id))) {
          await getReminderService(profile.id)
            .reconcile(reminderText(t, profile.name), reminderAdapter, true, undefined, restored.length)
            .catch(() => undefined);
        }
      }
      restart();
    } catch (error) {
      if (!(error instanceof FamilyRestoreInterrupted)) throw error;
      // Some children already have the file's data: the open screens must not write over them.
      showMessage(t("familyBackup.interruptedTitle"), t(choice.way === "join" ? "merge.interrupted" : "familyBackup.interruptedText"));
      restart();
    }
  };

  return (
    <View testID="family-backup" style={only ? styles.inside : [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {only ? null : <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>{t("familyBackup.title")}</Text>}
      {only && familyBackupAvailable ? null : (
        <Text style={[styles.text, { color: colors.muted }]}>
          {familyBackupAvailable ? t("familyBackup.text") : t("familyBackup.webOnly")}
        </Text>
      )}
      <View style={styles.actions}>
        {only === "restore" ? null : <VillageButton
          testID="family-backup-export"
          icon="family-restroom"
          label={t("familyBackup.export")}
          disabled={blocked}
          onPress={() => void run(async () => {
            const result = await exportFamilyBackup(t("familyBackup.title"), defaultName);
            setMessage(t("familyBackup.exported", { children: result.children, sessions: result.sessions }));
            setOffered(result.createdAt);
          })}
        />}
        {only === "export" ? null : <VillageButton
          testID="family-backup-pick"
          secondary
          icon="folder-open"
          label={t("familyBackup.pick")}
          disabled={blocked}
          onPress={() => void run(async () => show(await pickFamilyBackup()))}
        />}
      </View>
      {picked?.kind === "locked" ? (
        <FamilyFileUnlock
          key={picked.file.lock.keyId + picked.file.createdAt}
          file={picked.file}
          onOpen={(backup, opened) => void keepsNoLock().then((free) => {
            setLock(free ? opened : null);
            setPicked({ kind: "open", backup });
          })}
        />
      ) : picked ? (
        <FamilyFilePreview
          key={picked.backup.createdAt}
          backup={picked.backup}
          lock={lock}
          disabled={blocked}
          replaceOnly={only === "restore"}
          emptyPhone={profiles.length === 1 && history.length === 0}
          onChoose={(choice) => void run(() => apply(picked.backup, choice))}
        />
      ) : null}
      {auto && !only ? (
        <View style={styles.preview}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.foreground, flex: 1 }]}>{t("familyBackup.auto")}</Text>
            <Switch
              testID="family-backup-auto"
              style={{ minHeight: 44, minWidth: 48 }}
              accessibilityLabel={t("familyBackup.auto")}
              value={auto.enabled}
              disabled={!familyBackupAvailable || busy}
              onValueChange={(enabled) => void changeAuto({ enabled })}
            />
          </View>
          <Text style={[styles.text, { color: colors.muted }]}>
            {t("familyBackup.autoHint")}
          </Text>
          {files.map((file) => (
            <View key={file.uri} testID={`family-auto-${file.day}`} style={styles.row}>
              <Text style={[styles.text, { color: colors.foreground, flex: 1 }]}>{t("familyBackup.autoFile", { date: day(file.day) })}</Text>
              <VillageButton
                secondary
                label={t("familyBackup.autoOpen")}
                accessibilityLabel={`${t("familyBackup.autoOpen")}: ${t("familyBackup.autoFile", { date: day(file.day) })}`}
                disabled={blocked}
                onPress={() => void run(async () => show(await openAutoBackup(file.uri)))}
              />
              <VillageButton
                secondary
                label={t("familyBackup.autoShare")}
                accessibilityLabel={`${t("familyBackup.autoShare")}: ${t("familyBackup.autoFile", { date: day(file.day) })}`}
                disabled={busy}
                onPress={() => void run(async () => {
                  await shareAutoBackup(file, t("familyBackup.title"));
                  setOffered(new Date(`${file.day}T12:00:00`).getTime());
                })}
              />
            </View>
          ))}
          {Platform.OS === "android" && familyBackupAvailable ? (
            <VillageButton
              testID="family-backup-folder"
              secondary
              icon="drive-folder-upload"
              label={auto.directoryUri ? t("familyBackup.folderChosen") : t("familyBackup.folder")}
              disabled={busy}
              onPress={() => void chooseAutoBackupFolder()
                .then((directoryUri) => (directoryUri ? changeAuto({ directoryUri, copyFailed: false }) : undefined))
                .catch(() => undefined)}
            />
          ) : null}
          {auto.copyFailed ? (
            <Text testID="family-backup-copy-failed" style={[styles.text, { color: colors.error }]}>{t("familyBackup.copyFailed")}</Text>
          ) : null}
        </View>
      ) : null}
      {message ? <Text testID="family-backup-message" accessibilityLiveRegion="polite" style={[styles.text, { color: colors.foreground }]}>{message}</Text> : null}
      {offered !== null ? (
        <View testID="family-backup-ask" accessibilityLiveRegion="polite" style={styles.preview}>
          <Text style={[styles.label, { color: colors.foreground }]}>{t("backupCheck.ask")}</Text>
          <View style={styles.actions}>
            <VillageButton
              testID="family-backup-ask-yes"
              icon="check"
              label={t("backupCheck.askYes")}
              disabled={busy}
              onPress={() => void run(async () => {
                await noteShared(offered);
                setOffered(null);
              })}
            />
            <VillageButton testID="family-backup-ask-no" secondary label={t("backupCheck.askNo")} disabled={busy} onPress={() => setOffered(null)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 22, padding: 16, gap: 10 },
  inside: { gap: 10 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: "900" },
  text: { fontSize: 14, lineHeight: 21 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  preview: { gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
});
