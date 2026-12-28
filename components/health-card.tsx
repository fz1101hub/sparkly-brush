import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { HEALTH_FIELDS, healthRows, MAX_HEALTH_TEXT, type HealthCard, type HealthField } from "@/lib/health-card";

/** What a dentist must know at once, in the parent's words. */
export function HealthCardEditor() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { extras, apply, ready } = useExtras();
  const [draft, setDraft] = useState<Partial<Record<HealthField, string>>>({});
  const [saved, setSaved] = useState(false);
  if (!ready) return null;
  const change = (part: Partial<HealthCard>) => apply((previous) => ({ ...previous, healthCard: { ...previous.healthCard, ...part } }));
  return (
    <>
      <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("health.text")}</Text>
      <VillageCard>
        {HEALTH_FIELDS.map((field) => (
          <View key={field} style={styles.field}>
            <Text style={[villageStyles.body, styles.strong, { color: colors.foreground }]}>{t(`health.${field}`)}</Text>
            <TextInput
              testID={`health-${field}`}
              accessibilityLabel={t(`health.${field}`)}
              placeholder={t(`health.${field}Hint`)}
              placeholderTextColor={colors.muted}
              value={draft[field] ?? extras.healthCard[field]}
              onChangeText={(text) => {
                setSaved(false);
                setDraft((previous) => ({ ...previous, [field]: text }));
              }}
              maxLength={MAX_HEALTH_TEXT}
              multiline
              style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
            />
          </View>
        ))}
        <VillageButton
          testID="health-save"
          icon="check"
          label={t("health.save")}
          onPress={() => runAction(change(draft).then(() => {
            setDraft({});
            setSaved(true);
          }))}
        />
        {saved ? <Text testID="health-saved" accessibilityLiveRegion="polite" style={[villageStyles.body, { color: colors.foreground }]}>{t("health.saved")}</Text> : null}
      </VillageCard>
      <VillageCard>
        <View style={styles.row}>
          <Text style={[villageStyles.body, styles.copy, { color: colors.foreground }]}>{t("health.inFirstAid")}</Text>
          <Switch testID="health-first-aid" style={styles.switch} accessibilityLabel={t("health.inFirstAid")} value={extras.healthCard.inFirstAid} onValueChange={(inFirstAid) => runAction(change({ inFirstAid }))} />
        </View>
        <Text style={[villageStyles.small, { color: colors.muted }]}>{t("health.note")}</Text>
      </VillageCard>
    </>
  );
}

/** The same card for whoever opens the first-aid page, when the parent wants it there. */
export function HealthCardNote() {
  const colors = useColors();
  const { t } = useI18n();
  const { healthCard } = useExtras().extras;
  const rows = healthRows(healthCard);
  if (!healthCard.inFirstAid || !rows.length) return null;
  return (
    <View testID="first-aid-health"><VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("health.sayAtOnce")}</Text>
      {rows.map(({ field, text }) => (
        <Text key={field} style={[villageStyles.body, { color: colors.foreground }]}>
          <Text style={styles.strong}>{t(`health.${field}`)}: </Text>{text}
        </Text>
      ))}
    </VillageCard></View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  strong: { fontWeight: "800" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  copy: { flex: 1 },
  switch: { minHeight: 44, minWidth: 48 },
});
