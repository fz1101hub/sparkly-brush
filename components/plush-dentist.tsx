import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import MaterialIcons from "@/components/app-icon";
import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { cleanLine, newNoteId } from "@/lib/dental-notes";
import {
  MAX_PLUSH_NAME, MAX_PLUSH_TEETH, PLUSH_ADVICE, PLUSH_EMOJI, PLUSH_FINDINGS, PLUSH_KINDS, plushReportHtml,
  type PlushAdvice, type PlushFinding, type PlushKind, type PlushVisit,
} from "@/lib/plush-dentist";
import { printHtml } from "@/lib/print";

/** The child is the dentist of the toys: teeth counted, what was seen, what to prescribe, the report. */
export function PlushDentist() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { extras, apply, ready } = useExtras();
  const child = useChildName();
  const today = localDateKey(useCurrentDayTimestamp());
  const [name, setName] = useState("");
  const [kind, setKind] = useState<PlushKind>("bear");
  const [teeth, setTeeth] = useState(0);
  const [findings, setFindings] = useState<readonly PlushFinding[]>([]);
  const [advice, setAdvice] = useState<readonly PlushAdvice[]>([]);
  if (!ready) return null;
  const clean = cleanLine(name, MAX_PLUSH_NAME);
  const date = (day: string) => formatDate(parseLocalDateKey(day), { day: "numeric", month: "long", year: "numeric" });
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const save = () => {
    const visit: PlushVisit = { id: newNoteId(), day: today, name: clean, kind, teeth, findings: [...findings], advice: [...advice] };
    runAction(apply((previous) => ({ ...previous, plushVisits: [...previous.plushVisits, visit] })).then(() => {
      setName("");
      setTeeth(0);
      setFindings([]);
      setAdvice([]);
    }));
  };
  const check = <T extends string>(testID: string, value: T, label: string, chosen: readonly T[], onChange: (next: readonly T[]) => void) => {
    const checked = chosen.includes(value);
    return (
      <Pressable
        key={value}
        testID={testID}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        aria-checked={checked}
        onPress={() => onChange(checked ? chosen.filter((item) => item !== value) : [...chosen, value])}
        style={({ pressed }) => [styles.check, pressed && styles.pressed]}
      >
        <MaterialIcons accessible={false} name={checked ? "check-box" : "check-box-outline-blank"} size={24} color={colors.primary} />
        <Text style={[body, styles.copy]}>{label}</Text>
      </Pressable>
    );
  };
  return (
    <>
      <Text style={body}>{t("plush.text")}</Text>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>1. {t("plush.who")}</Text>
        <ChoiceChips<PlushKind> label={t("plush.who")} testIDPrefix="plush-kind" value={kind} onChange={setKind} options={PLUSH_KINDS.map((value) => ({ value, label: `${PLUSH_EMOJI[value]} ${t(`plush.kind.${value}`)}` }))} />
        <TextInput
          testID="plush-name"
          accessibilityLabel={t("plush.name")}
          placeholder={t("plush.name")}
          placeholderTextColor={colors.muted}
          value={name}
          onChangeText={setName}
          maxLength={MAX_PLUSH_NAME}
          style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
        />
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>2. {t("plush.count")}</Text>
        <Text testID="plush-teeth" accessibilityLiveRegion="polite" style={[styles.number, { color: colors.foreground }]}>🦷 {teeth}</Text>
        <View style={villageStyles.row}>
          <VillageButton testID="plush-tooth-add" icon="add" label={t("plush.oneMore")} disabled={teeth >= MAX_PLUSH_TEETH} onPress={() => setTeeth(teeth + 1)} />
          <VillageButton testID="plush-tooth-reset" secondary icon="restart-alt" label={t("plush.fromZero")} disabled={teeth === 0} onPress={() => setTeeth(0)} />
        </View>
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>3. {t("plush.findings")}</Text>
        {PLUSH_FINDINGS.map((finding) => check(`plush-finding-${finding}`, finding, t(`plush.finding.${finding}`), findings, setFindings))}
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>4. {t("plush.advice")}</Text>
        {PLUSH_ADVICE.map((item) => check(`plush-advice-${item}`, item, t(`plush.advice.${item}`), advice, setAdvice))}
        <VillageButton testID="plush-save" icon="check" label={t("plush.save")} disabled={!clean} onPress={save} />
        {clean ? null : <Text style={[villageStyles.small, { color: colors.muted }]}>{t("plush.nameFirst")}</Text>}
      </VillageCard>
      {[...extras.plushVisits].reverse().map((visit) => (
        <View key={visit.id} testID="plush-visit"><VillageCard>
          <Text accessibilityRole="header" style={title}>{PLUSH_EMOJI[visit.kind]} {visit.name}</Text>
          <Text style={[villageStyles.small, { color: colors.muted }]}>{date(visit.day)} · {t("plush.teethCount", { count: visit.teeth })}</Text>
          <View style={villageStyles.row}>
            <VillageButton testID={`plush-print-${visit.id}`} icon="print" label={t("plush.print")} accessibilityLabel={`${t("plush.print")}: ${visit.name}`} onPress={() => runAction(printHtml(plushReportHtml(visit, child, date(visit.day), t)))} />
            <VillageButton
              testID={`plush-remove-${visit.id}`}
              secondary
              icon="delete-outline"
              label={t("common.delete")}
              accessibilityLabel={`${t("common.delete")}: ${visit.name}`}
              onPress={() => runAction(apply((previous) => ({ ...previous, plushVisits: previous.plushVisits.filter((item) => item.id !== visit.id) })))}
            />
          </View>
        </VillageCard></View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  number: { fontSize: 40, lineHeight: 52, fontWeight: "900", textAlign: "center" },
  check: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10 },
  copy: { flex: 1 },
  pressed: { opacity: 0.8 },
});
