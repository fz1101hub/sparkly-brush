import MaterialIcons from "@/components/app-icon";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DateField } from "@/components/date-time-field";
import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { WhereItHurts } from "@/components/where-it-hurts";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { headDaysLeft } from "@/lib/dental-care";
import {
  cleanLine,
  DISCOMFORT_KINDS,
  MAX_DISCOMFORT_NOTE,
  MAX_QUESTION_LENGTH,
  MAX_QUESTIONS,
  newNoteId,
  type DiscomfortKind, type MouthPlace,
} from "@/lib/dental-notes";
import { localDateKey } from "@/lib/day-progress";
import { confirmDestructive } from "@/lib/dialogs";
import { placeLabel } from "@/lib/tooth-label";

const DANGER = "#B33A55";

function RemoveButton({ testID, label, onPress }: { testID: string; label: string; onPress: () => void }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
      <MaterialIcons accessible={false} name="delete-outline" size={22} color={DANGER} />
    </Pressable>
  );
}

/** The questions to ask at the next visit, ticked off there. */
export function DentistQuestions() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { extras, apply } = useExtras();
  const [text, setText] = useState("");
  const questions = extras.dentistQuestions;
  const full = questions.length >= MAX_QUESTIONS;
  const clean = cleanLine(text, MAX_QUESTION_LENGTH);
  const add = () => {
    if (!clean || full) return;
    runAction(apply((previous) => ({ ...previous, dentistQuestions: [...previous.dentistQuestions, { id: newNoteId(), text: clean, asked: false }] })).then(() => setText("")));
  };
  return (
    <View testID="dentist-questions"><VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("questions.title")}</Text>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("questions.text")}</Text>
      {questions.length ? questions.map((question) => (
        <View key={question.id} style={[styles.row, { borderColor: colors.border }]}>
          <Pressable
            testID={`question-${question.id}`}
            accessibilityRole="checkbox"
            accessibilityLabel={question.text}
            accessibilityState={{ checked: question.asked }}
            aria-checked={question.asked}
            onPress={() => runAction(apply((previous) => ({
              ...previous,
              dentistQuestions: previous.dentistQuestions.map((item) => (item.id === question.id ? { ...item, asked: !question.asked } : item)),
            })))}
            style={({ pressed }) => [styles.check, pressed && styles.pressed]}
          >
            <MaterialIcons accessible={false} name={question.asked ? "check-box" : "check-box-outline-blank"} size={24} color={colors.primary} />
            <Text style={[villageStyles.body, styles.copy, { color: question.asked ? colors.muted : colors.foreground }]}>{question.text}</Text>
          </Pressable>
          <RemoveButton
            testID={`question-remove-${question.id}`}
            label={t("questions.remove", { text: question.text })}
            onPress={() => runAction(apply((previous) => ({ ...previous, dentistQuestions: previous.dentistQuestions.filter((item) => item.id !== question.id) })))}
          />
        </View>
      )) : <Text testID="questions-empty" style={[villageStyles.small, { color: colors.muted }]}>{t("questions.empty")}</Text>}
      {full ? <Text style={[villageStyles.small, { color: colors.foreground }]}>{t("questions.full", { max: MAX_QUESTIONS })}</Text> : (
        <>
          <TextInput
            testID="question-input"
            accessibilityLabel={t("questions.inputLabel")}
            value={text}
            onChangeText={setText}
            onSubmitEditing={add}
            placeholder={t("questions.placeholder")}
            placeholderTextColor={colors.muted}
            maxLength={MAX_QUESTION_LENGTH}
            style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
          />
          <VillageButton testID="question-add" secondary icon="add" label={t("questions.add")} disabled={!clean} onPress={add} />
        </>
      )}
    </VillageCard></View>
  );
}

/** Toothache, ulcers, bleeding gums with their day: a note for the dentist, never a diagnosis. */
export function DiscomfortDiary() {
  const router = useRouter();
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale, formatDate } = useI18n();
  const { extras, apply } = useExtras();
  const today = localDateKey(useCurrentDayTimestamp());
  const [kind, setKind] = useState<DiscomfortKind>("toothache");
  const [chosenDay, setDay] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [place, setPlace] = useState<MouthPlace | null>(null);
  // Starts over from «not told» after each note.
  const [round, setRound] = useState(0);
  const [saving, setSaving] = useState(false);
  const day = chosenDay ?? today;
  const add = () => {
    setSaving(true);
    runAction(apply((previous) => ({ ...previous, discomforts: [...previous.discomforts, { id: newNoteId(), kind, day, note, ...(place === null ? {} : { place }) }] })).then(() => {
      setNote("");
      setDay(null);
      setPlace(null);
      setRound((current) => current + 1);
    }).finally(() => setSaving(false)));
  };
  return (
    <View testID="discomfort-diary"><VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("discomfort.title")}</Text>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("discomfort.text")}</Text>
      <View style={styles.notice}>
        <MaterialIcons accessible={false} name="info-outline" size={20} color="#6F5100" />
        <Text style={[villageStyles.small, styles.copy, { color: "#17213A" }]}>{t("discomfort.note")}</Text>
      </View>
      <VillageButton testID="discomfort-first-aid" secondary icon="medical-services" label={t("firstAid.title")} onPress={() => router.push("/(tabs)/first-aid")} />
      <ChoiceChips<DiscomfortKind>
        label={t("discomfort.kindLabel")}
        testIDPrefix="discomfort-kind"
        value={kind}
        onChange={setKind}
        options={DISCOMFORT_KINDS.map((value) => ({ value, label: t(`discomfort.kind.${value}`) }))}
      />
      <WhereItHurts key={round} place={place} onChange={setPlace} />
      <DateField testID="discomfort-day" label={t("discomfort.dayLabel")} value={day} max={today} onChange={setDay} />
      <TextInput
        testID="discomfort-note"
        accessibilityLabel={t("discomfort.noteLabel")}
        value={note}
        onChangeText={setNote}
        placeholder={t("discomfort.notePlaceholder")}
        placeholderTextColor={colors.muted}
        maxLength={MAX_DISCOMFORT_NOTE}
        style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
      />
      <VillageButton testID="discomfort-save" icon="add" label={t("discomfort.save")} disabled={saving} onPress={add} />
      {extras.discomforts.length ? [...extras.discomforts].reverse().map((item) => (
        <View key={item.id} testID={`discomfort-${item.id}`} style={[styles.row, { borderColor: colors.border }]}>
          <View style={styles.copy}>
            <Text style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>
              {t(`discomfort.kind.${item.kind}`)} · {formatDate(new Date(`${item.day}T12:00:00`), { day: "numeric", month: "long", year: "numeric" })}
            </Text>
            {item.place === undefined ? null : <Text testID="discomfort-place" style={[villageStyles.small, { color: colors.foreground }]}>{placeLabel(item.place, locale, t)}</Text>}
            {item.note ? <Text style={[villageStyles.small, { color: colors.muted }]}>{item.note}</Text> : null}
          </View>
          <RemoveButton
            testID="discomfort-remove"
            label={t("discomfort.remove")}
            onPress={() => confirmDestructive({
              title: t("discomfort.removeTitle"),
              message: t("discomfort.removeMessage"),
              cancelLabel: t("common.cancel"),
              confirmLabel: t("discomfort.remove"),
              onConfirm: () => runAction(apply((previous) => ({ ...previous, discomforts: previous.discomforts.filter((entry) => entry.id !== item.id) }))),
            })}
          />
        </View>
      )) : <Text testID="discomfort-empty" style={[villageStyles.small, { color: colors.muted }]}>{t("discomfort.empty")}</Text>}
    </VillageCard></View>
  );
}

/** A toothbrush without a motor also wears out: the same three months as the brush head. */
export function ManualBrushSettings() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { extras, apply, ready } = useExtras();
  const now = useCurrentDayTimestamp();
  if (!ready) return null;
  const today = localDateKey(now);
  const since = extras.manualBrushOn;
  const left = since ? headDaysLeft(since, now) : null;
  const save = (day: string | null) => runAction(apply((previous) => ({ ...previous, manualBrushOn: day })));
  return (
    <View testID="manual-brush-settings"><VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("manualBrush.title")}</Text>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("manualBrush.text")}</Text>
      <Text style={[villageStyles.small, { color: colors.foreground, fontWeight: "700" }]}>{t("manualBrush.dayLabel")}</Text>
      <DateField testID="manual-brush-day" label={t("manualBrush.dayLabel")} value={since ?? ""} max={today} onChange={save} />
      {left !== null ? (
        <Text testID="manual-brush-left" style={[villageStyles.body, { color: colors.foreground, fontWeight: "700" }]}>
          {left > 0 ? t("manualBrush.next", { count: left }) : t("manualBrush.overdue")}
        </Text>
      ) : null}
      {since === today ? null : <VillageButton testID="manual-brush-today" secondary icon="brush" label={t("manualBrush.today")} onPress={() => save(today)} />}
      {since ? <VillageButton testID="manual-brush-stop" secondary label={t("manualBrush.stop")} onPress={() => save(null)} /> : null}
    </VillageCard></View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, paddingTop: 8 },
  check: { flex: 1, minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10 },
  copy: { flex: 1 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, fontSize: 16 },
  notice: { flexDirection: "row", gap: 8, borderWidth: 1, borderRadius: 14, padding: 10, borderColor: "#F2D588", backgroundColor: "#FFF8E8" },
  remove: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.7 },
});
