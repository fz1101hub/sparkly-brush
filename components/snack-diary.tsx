import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import MaterialIcons from "@/components/app-icon";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { addDays, dayDifference, localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { newNoteId } from "@/lib/dental-notes";
import { confirmDestructive } from "@/lib/dialogs";
import { DIARY_DAYS, diaryEnd, SNACK_KINDS, SNACK_MOMENTS, snackMomentAt, snacksByDay, type SnackKind, type SnackMoment } from "@/lib/snack-diary";

/** Four days of what is eaten and drunk, to take to the dentist. */
export function SnackDiaryCard() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { extras, apply, ready } = useExtras();
  const today = localDateKey(useCurrentDayTimestamp());
  const [chosen, setChosen] = useState<string | null>(null);
  const [picked, setMoment] = useState<SnackMoment | null>(null);
  const hour = new Date(useMinuteClock()).getHours();
  const moment = picked ?? snackMomentAt(hour);
  if (!ready) return null;
  const diary = extras.snackDiary;
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  const start = () => runAction(apply((previous) => ({ ...previous, snackDiary: { start: today, snacks: [] } })));
  if (!diary) {
    return (
      <>
        <Text style={body}>{t("snacks.text")}</Text>
        <VillageButton testID="snacks-start" icon="play-arrow" label={t("snacks.start")} onPress={start} />
        <Text style={small}>{t("snacks.note")}</Text>
      </>
    );
  }
  const over = today > diaryEnd(diary);
  const days = Array.from({ length: DIARY_DAYS }, (_, index) => addDays(diary.start, index)).filter((day) => day <= today);
  const day = chosen && days.includes(chosen) ? chosen : days[days.length - 1];
  const name = (key: string) => formatDate(parseLocalDateKey(key), { weekday: "short", day: "numeric" });
  const add = (kind: SnackKind) => runAction(apply((previous) => (previous.snackDiary
    ? { ...previous, snackDiary: { ...previous.snackDiary, snacks: [...previous.snackDiary.snacks, { id: newNoteId(), day, moment, kind }] } }
    : previous)));
  return (
    <>
      <Text testID="snacks-progress" style={title}>
        {over ? t("snacks.done") : t("snacks.day", { day: dayDifference(diary.start, today) + 1, total: DIARY_DAYS })}
      </Text>
      <VillageCard>
        <ChoiceChips<string> label={t("snacks.which")} testIDPrefix="snacks-day" value={day} onChange={setChosen} options={days.map((value) => ({ value, label: name(value) }))} />
        <Text style={[body, styles.strong]}>{t("snacks.when")}</Text>
        <ChoiceChips<SnackMoment> label={t("snacks.when")} testIDPrefix="snacks-moment" value={moment} onChange={setMoment} options={SNACK_MOMENTS.map((value) => ({ value, label: t(`snacks.moment.${value}`) }))} />
        <Text style={[body, styles.strong]}>{t("snacks.what")}</Text>
        <View style={styles.kinds}>
          {SNACK_KINDS.map((kind) => (
            <VillageButton key={kind} testID={`snacks-add-${kind}`} secondary icon="add" label={t(`snacks.kind.${kind}`)} onPress={() => add(kind)} />
          ))}
        </View>
      </VillageCard>
      {snacksByDay(diary).map((group) => (
        <VillageCard key={group.day}>
          <Text accessibilityRole="header" style={title}>{name(group.day)}</Text>
          {group.moments.map((part) => (
            <View key={part.moment} style={styles.moment}>
              <Text style={[body, styles.strong]}>{t(`snacks.moment.${part.moment}`)}</Text>
              <View style={styles.kinds}>
                {part.snacks.map((snack) => (
                  <Pressable
                    key={snack.id}
                    testID="snack"
                    accessibilityRole="button"
                    accessibilityLabel={`${t(`snacks.kind.${snack.kind}`)}: ${t("common.delete")}`}
                    onPress={() => runAction(apply((previous) => (previous.snackDiary
                      ? { ...previous, snackDiary: { ...previous.snackDiary, snacks: previous.snackDiary.snacks.filter((item) => item.id !== snack.id) } }
                      : previous)))}
                    style={({ pressed }) => [styles.snack, { borderColor: colors.border }, pressed && styles.pressed]}
                  >
                    <Text style={[villageStyles.small, { color: colors.foreground }]}>{t(`snacks.kind.${snack.kind}`)}</Text>
                    <MaterialIcons accessible={false} name="close" size={18} color={colors.muted} />
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </VillageCard>
      ))}
      <VillageButton
        testID="snacks-again"
        secondary
        icon="restart-alt"
        label={t("snacks.again")}
        onPress={() => confirmDestructive({ title: t("snacks.again"), message: t("snacks.againText"), cancelLabel: t("common.cancel"), confirmLabel: t("snacks.again"), onConfirm: start })}
      />
      <Text style={small}>{t("snacks.note")}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: "800" },
  kinds: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  moment: { gap: 6 },
  snack: { minHeight: 44, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6 },
  pressed: { opacity: 0.8 },
});
