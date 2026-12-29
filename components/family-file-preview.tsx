import { useMemo, useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton } from "@/components/village-ui";
import { useFamily } from "@/contexts/family-context";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { useFamilyRecord } from "@/hooks/use-family-record";
import type { BackupLock } from "@/lib/backup-lock";
import { confirmAction, confirmDestructive } from "@/lib/dialogs";
import { mergeFamilyProfiles, type FamilyBackupFile } from "@/lib/family-backup-format";
import { changeMergePlan, familyRoom, mergePlanProblem, suggestMergePlan, type ChildPlan, type MergePlan } from "@/lib/family-merge";
import { MAX_FAMILY_PROFILES } from "@/lib/family-profiles";
import { familyQuizRecord } from "@/lib/family-quiz";
import { familyStoriesRecord } from "@/lib/family-stories";
import { homeVoicesRecord } from "@/lib/home-voices";

type Way = "join" | "replace";
/** `lock`: to keep on this phone too, when the file had a password and the phone has none. */
export type FamilyFileChoice = { lock: BackupLock | null } & ({ way: "replace" } | { way: "join"; plan: MergePlan });

const choiceValue = (choice: ChildPlan) => (choice.kind === "merge" ? `into:${choice.into}` : choice.kind);
const choiceOf = (value: string): ChildPlan => (value.startsWith("into:") ? { kind: "merge", into: value.slice(5) } : { kind: value === "add" ? "add" : "skip" });

/** What is in an opened family file and what to do with it: merge it in, or put it in place. */
export function FamilyFilePreview({ backup, lock, disabled, replaceOnly = false, emptyPhone, onChoose }: {
  backup: FamilyBackupFile;
  lock: BackupLock | null;
  disabled: boolean;
  /** A step of the new-phone guide: there is nothing to merge with yet. */
  replaceOnly?: boolean;
  /** Nothing brushed here so far: most likely the new phone of the same parent. */
  emptyPhone: boolean;
  onChoose: (choice: FamilyFileChoice) => void;
}) {
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { active, profiles } = useFamily();
  const [way, setWay] = useState<Way>(replaceOnly || emptyPhone ? "replace" : "join");
  const [plan, setPlan] = useState<MergePlan>(() => suggestMergePlan(profiles, backup));
  const [keepLock, setKeepLock] = useState(true);
  // Known before confirming: beyond the limit the last children of the file would be left out.
  const skipped = useMemo(() => mergeFamilyProfiles({ version: 1, activeId: active.id, profiles }, backup).skipped, [active.id, backup, profiles]);
  const problem = mergePlanProblem(plan, profiles, backup);
  const kept = lock && keepLock ? lock : null;
  const text = [styles.text, { color: colors.foreground }];
  const quiz = useFamilyRecord(familyQuizRecord);
  const stories = useFamilyRecord(familyStoriesRecord);
  const voices = useFamilyRecord(homeVoicesRecord);
  const room = quiz && stories && voices ? familyRoom({ quiz, stories, voices }, backup) : null;
  const contents = [
    { id: "quiz", count: backup.familyQuiz?.questions.length, line: "familyQuiz.inBackup", room: room?.quiz },
    { id: "stories", count: backup.familyStories?.stories.length, line: "familyStories.inBackup", room: room?.stories },
    { id: "voices", count: backup.homeVoices?.length, line: "homeVoices.inBackup", room: room?.voices },
    { id: "moon", count: backup.moonTrips && backup.moonTrips.landings.length + (backup.moonTrips.trip && !backup.moonTrips.trip.landedOn ? 1 : 0), line: "moon.inBackup", room: null },
  ] as const;

  const replace = () => confirmDestructive({
    title: t("familyBackup.confirmTitle"),
    message: t("familyBackup.confirmMessage"),
    cancelLabel: t("common.cancel"),
    confirmLabel: t("familyBackup.restore"),
    onConfirm: () => onChoose({ way: "replace", lock: kept }),
  });
  const join = () => confirmAction({
    title: t("merge.confirmTitle"),
    message: t("merge.confirmMessage"),
    cancelLabel: t("common.cancel"),
    confirmLabel: t("merge.join"),
    onConfirm: () => onChoose({ way: "join", plan, lock: kept }),
  });

  return (
    <View testID="family-backup-preview" style={styles.stack}>
      <Text style={text}>{t("familyBackup.preview", { date: formatDate(backup.createdAt, { day: "numeric", month: "long", year: "numeric" }) })}</Text>
      {backup.children.map((child) => (
        <Text key={child.profileId} style={text}>• {t("familyBackup.child", { name: child.name, count: child.sessionCount })}</Text>
      ))}
      {backup.grownUps?.people.map((person) => (
        <Text key={person.id} style={text}>
          • {t("familyBackup.child", { name: person.name, count: backup.grownUps?.sessions.filter((session) => session.person === person.id).length ?? 0 })}
        </Text>
      ))}
      {contents.map(({ id, count, line, room: left }) => (count ? (
        <View key={id}>
          <Text style={text}>• {t(line, { count })}</Text>
          {left ? <Text testID={`family-room-${id}`} style={[styles.text, { color: colors.error }]}>{t("familyBackup.room", left)}</Text> : null}
        </View>
      ) : null))}
      {replaceOnly ? null : (
        <>
          <Text style={[styles.label, { color: colors.foreground }]}>{t("merge.choose")}</Text>
          <ChoiceChips<Way>
            label={t("merge.choose")}
            testIDPrefix="family-way"
            value={way}
            onChange={setWay}
            options={[{ value: "join", label: t("merge.join") }, { value: "replace", label: t("merge.replace") }]}
          />
          <Text style={[styles.text, { color: colors.muted }]}>{t(way === "join" ? "merge.joinText" : "merge.replaceText")}</Text>
        </>
      )}
      {way === "join" ? backup.children.map((child) => {
        const label = t("merge.who", { name: child.name });
        return (
          <View key={child.profileId} testID={`merge-child-${child.profileId}`} style={styles.stack}>
            <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
            <ChoiceChips<string>
              label={label}
              testIDPrefix={`merge-${child.profileId}`}
              value={choiceValue(plan[child.profileId])}
              onChange={(value) => setPlan((current) => changeMergePlan(current, child.profileId, choiceOf(value)))}
              options={[
                ...profiles.map((profile) => ({ value: `into:${profile.id}`, label: profile.name })),
                { value: "add", label: t("merge.new") },
                { value: "skip", label: t("merge.skip") },
              ]}
            />
          </View>
        );
      }) : skipped.length ? (
        <Text testID="family-backup-skipped" style={[styles.text, { color: colors.error }]}>
          {t("familyBackup.skipped", { names: skipped.join(", "), max: MAX_FAMILY_PROFILES })}
        </Text>
      ) : null}
      {lock ? (
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.foreground, flex: 1 }]}>{t("unlock.keep")}</Text>
          <Switch testID="family-keep-lock" style={{ minHeight: 44, minWidth: 48 }} accessibilityLabel={t("unlock.keep")} value={keepLock} onValueChange={setKeepLock} />
        </View>
      ) : null}
      {way === "join" ? (
        <>
          {problem ? <Text testID="merge-problem" accessibilityRole="alert" style={[styles.text, { color: colors.error }]}>{t(`merge.problem.${problem}`, { max: MAX_FAMILY_PROFILES })}</Text> : null}
          <VillageButton testID="family-backup-merge" icon="merge-type" label={t("merge.join")} disabled={disabled || problem !== null} onPress={join} />
        </>
      ) : <VillageButton testID="family-backup-restore" icon="settings-backup-restore" label={t("familyBackup.restore")} disabled={disabled} onPress={replace} />}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  text: { fontSize: 14, lineHeight: 21 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
});
