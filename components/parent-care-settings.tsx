import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DateField, TimeField } from "@/components/date-time-field";
import { DesignText as Text } from "@/components/design-text";
import { NextCheckup } from "@/components/next-checkup";
import { UsefulNumbers } from "@/components/useful-numbers";
import { ChoiceChips, VillageButton } from "@/components/village-ui";
import { VisitCalendar } from "@/components/visit-calendar";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey } from "@/lib/day-progress";
import { DENTIST_NOTICE_DAYS, type DentistNoticeDays } from "@/lib/dental-care";
import { openQuestions } from "@/lib/dental-notes";
import { MAX_NOTE_LENGTH } from "@/lib/extras";
import { requestNotifications } from "@/lib/reminder-platform";

/** Where the clock opens for a visit after school. */
const USUAL_TIME = "16:30";

/**
 * Family area: the next dentist visit with its reminder (voce 32) and the one after it, the useful
 * numbers and the note shown in the babysitter guide (voce 34). All belong to the active child and are in the backup.
 */
export function ParentCareSettings() {
  // The form starts from the saved values: it waits for them.
  return useExtras().ready ? <ParentCareForm /> : null;
}

function ParentCareForm() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const router = useRouter();
  const { t } = useI18n();
  const { extras, apply, ready } = useExtras();
  const [day, setDay] = useState(extras.dentistVisit?.day ?? "");
  const [time, setTime] = useState(extras.dentistVisit?.time ?? "");
  const [notice, setNotice] = useState<DentistNoticeDays>(extras.dentistVisit?.noticeDays ?? 3);
  const [note, setNote] = useState(extras.babysitterNote);
  const waiting = openQuestions(extras.dentistQuestions).length;
  const [message, setMessage] = useState<string | null>(null);
  const today = localDateKey(useCurrentDayTimestamp());
  const input = [styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }];

  // The calendar takes the saved visit: not one that is over, nor one the parent is changing.
  const planned = extras.dentistVisit;
  const inCalendar = planned !== null && planned.day >= today && planned.day === day && (planned.time ?? "") === time;

  const saveVisit = () => {
    // The reminder lifecycle schedules the notification from the saved visit.
    runAction(apply((previous) => ({ ...previous, dentistVisit: { day, noticeDays: notice, ...(time ? { time } : {}) } })).then(async () => {
      const allowed = await requestNotifications(t("reminders.channel.normal"));
      setMessage(allowed ? t("dentist.saved") : `${t("dentist.saved")} ${t("reminderSettings.permissionOff")}`);
    }));
  };
  const clearVisit = () => {
    setDay("");
    setTime("");
    runAction(apply((previous) => ({ ...previous, dentistVisit: null })).then(() => setMessage(null)));
  };

  return (
    <View style={styles.stack}>
      <View testID="dentist-settings" style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>{t("dentist.title")}</Text>
        <Text style={[styles.text, { color: colors.muted }]}>{t("dentist.text")}</Text>
        <NextCheckup
          onDay={(proposed) => {
            setDay(proposed);
            setTime("");
            setMessage(null);
          }}
        />
        <Text style={[styles.label, { color: colors.foreground }]}>{t("dentist.dateLabel")}</Text>
        <DateField testID="dentist-date" label={t("dentist.dateLabel")} value={day} min={today} onChange={setDay} />
        {time ? (
          <View style={styles.row}>
            <TimeField testID="dentist-time" label={t("dentist.timeLabel")} value={time} onChange={setTime} />
            <View style={styles.action}>
              <VillageButton testID="dentist-time-remove" secondary label={t("dentist.timeRemove")} onPress={() => setTime("")} />
            </View>
          </View>
        ) : (
          <VillageButton testID="dentist-time-add" secondary icon="schedule" label={t("dentist.timeAdd")} onPress={() => setTime(USUAL_TIME)} />
        )}
        <Text style={[styles.label, { color: colors.foreground }]}>{t("dentist.noticeLabel")}</Text>
        <ChoiceChips<DentistNoticeDays>
          label={t("dentist.noticeLabel")}
          testIDPrefix="dentist-notice"
          value={notice}
          onChange={setNotice}
          options={DENTIST_NOTICE_DAYS.map((days) => ({ value: days, label: t("dentist.noticeDays", { count: days }) }))}
        />
        <View style={styles.row}>
          <View style={styles.action}>
            <VillageButton testID="dentist-save" icon="event-available" label={t("dentist.save")} disabled={!ready || day < today} onPress={saveVisit} />
          </View>
          {extras.dentistVisit ? (
            <View style={styles.action}>
              <VillageButton secondary testID="dentist-clear" label={t("dentist.clear")} onPress={clearVisit} />
            </View>
          ) : null}
        </View>
        {message ? (
          <Text testID="dentist-saved" accessibilityLiveRegion="polite" style={[styles.text, { color: colors.success }]}>
            {message}
          </Text>
        ) : null}
        {inCalendar ? <VisitCalendar /> : null}
        <VillageButton
          testID="dentist-questions-open"
          secondary
          icon="help-outline"
          label={waiting ? t("questions.toAsk", { count: waiting }) : t("questions.write")}
          onPress={() => router.push("/(tabs)/dental-booklet")}
        />
      </View>

      <UsefulNumbers />

      <View testID="babysitter-settings" style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>{t("babysitter.screenTitle")}</Text>
        <Text style={[styles.label, { color: colors.foreground }]}>{t("babysitter.noteLabel")}</Text>
        <TextInput
          testID="babysitter-note-input"
          accessibilityLabel={t("babysitter.noteLabel")}
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={MAX_NOTE_LENGTH}
          style={[...input, styles.multiline]}
        />
        <VillageButton
          testID="babysitter-note-save"
          icon="save"
          label={t("babysitter.noteSave")}
          disabled={!ready}
          onPress={() => runAction(apply((previous) => ({ ...previous, babysitterNote: note.trim() })))}
        />
        {extras.babysitterNote && extras.babysitterNote === note.trim() ? (
          <Text accessibilityLiveRegion="polite" style={[styles.text, { color: colors.success }]}>
            {t("babysitter.noteSaved")}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 16 },
  card: { borderWidth: 1, borderRadius: 22, padding: 18, gap: 12 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: "800" },
  text: { fontSize: 14, lineHeight: 22 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, fontSize: 17 },
  multiline: { minHeight: 96, paddingTop: 12, textAlignVertical: "top" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  action: { flexGrow: 1, flexBasis: 140 },
});
