import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey } from "@/lib/day-progress";
import { newNoteId } from "@/lib/dental-notes";
import { CHECKUP_MONTHS, nextCheckup, visitToConfirm, type CheckupMonths } from "@/lib/dental-plan";

/**
 * After a visit the app proposes when the next one is, counting the months the dentist said.
 * `onDay`: writes a day in the form of the next visit; an empty one clears it.
 */
export function NextCheckup({ onDay }: { onDay: (day: string) => void }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { extras, apply } = useExtras();
  const [saving, setSaving] = useState(false);
  const today = localDateKey(useCurrentDayTimestamp());
  const { dentistVisit, checkupMonths } = extras;
  const date = (day: string) => formatDate(new Date(`${day}T12:00:00`), { day: "numeric", month: "long", year: "numeric" });
  const due = nextCheckup(extras, today);
  const hasVisit = extras.dentalRecords.some((record) => record.kind === "visit" && record.day <= today);
  const settle = (done: boolean) => {
    setSaving(true);
    const id = newNoteId();
    runAction(apply((previous) => (previous.dentistVisit ? {
      ...previous,
      dentistVisit: null,
      dentalRecords: done ? [...previous.dentalRecords, { id, kind: "visit", day: previous.dentistVisit.day, note: "" }] : previous.dentalRecords,
    } : previous)).then(() => onDay("")).finally(() => setSaving(false)));
  };
  const text = [styles.text, { color: colors.foreground }];
  return (
    <View style={styles.stack}>
      {dentistVisit && visitToConfirm(dentistVisit, today) ? (
        <View testID="visit-confirm" style={[styles.box, { borderColor: colors.border, backgroundColor: colors.primarySoft }]}>
          <Text style={[text, styles.strong]}>{t("checkup.confirm", { date: date(dentistVisit.day) })}</Text>
          <View style={styles.row}>
            <VillageButton testID="visit-confirm-yes" icon="check" label={t("checkup.confirmYes")} disabled={saving} onPress={() => settle(true)} />
            <VillageButton testID="visit-confirm-no" secondary label={t("checkup.confirmNo")} disabled={saving} onPress={() => settle(false)} />
          </View>
        </View>
      ) : null}
      <Text style={[text, styles.strong]}>{t("checkup.every")}</Text>
      <ChoiceChips<CheckupMonths | 0>
        label={t("checkup.every")}
        testIDPrefix="checkup-months"
        value={checkupMonths ?? 0}
        onChange={(months) => runAction(apply((previous) => ({ ...previous, checkupMonths: months || null })))}
        options={[{ value: 0, label: t("checkup.none") }, ...CHECKUP_MONTHS.map((months) => ({ value: months, label: t("checkup.months", { count: months }) }))]}
      />
      {checkupMonths && !dentistVisit && !hasVisit ? <Text testID="checkup-need-visit" style={[styles.text, { color: colors.muted }]}>{t("checkup.needVisit")}</Text> : null}
      {due ? (
        <>
          <Text testID="checkup-due" style={text}>{t(due < today ? "checkup.overdue" : "checkup.next", { date: date(due) })}</Text>
          <VillageButton testID="checkup-use" secondary icon="event" label={t("checkup.use")} onPress={() => onDay(due < today ? today : due)} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  box: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 10 },
  text: { fontSize: 15, lineHeight: 22 },
  strong: { fontWeight: "700" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
});
