import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useUsefulNumbers } from "@/hooks/use-useful-numbers";
import { MAX_PHONE_LENGTH, phoneNumber } from "@/lib/first-aid";

/** The numbers of the first-aid page. The dentist's is the same as in the reports. */
export function UsefulNumbers() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { extras, apply, ready } = useExtras();
  const { others } = useUsefulNumbers();
  /** What is being written; null: the saved number is shown. */
  const [dentist, setDentist] = useState<string | null>(null);
  const [doctor, setDoctor] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [invalid, setInvalid] = useState<string | null>(null);
  if (!ready) return null;
  const save = () => {
    // Better now than when the number is needed.
    const wrong = [["dentist", dentist], ["doctor", doctor]].find(([, text]) => text?.trim() && !phoneNumber(text));
    setInvalid(wrong?.[0] ?? null);
    if (wrong) return;
    runAction(apply((previous) => ({
      ...previous,
      clinic: { ...previous.clinic, phone: dentist ?? previous.clinic.phone },
      doctorPhone: doctor ?? previous.doctorPhone,
    })).then(() => {
      setDentist(null);
      setDoctor(null);
      setSaved(true);
    }));
  };
  const fields = [
    { id: "dentist", label: t("numbers.dentist"), value: dentist ?? extras.clinic.phone, other: others.dentist, change: setDentist },
    { id: "doctor", label: t("numbers.doctor"), value: doctor ?? extras.doctorPhone, other: others.doctor, change: setDoctor },
  ];
  return (
    <View testID="useful-numbers"><VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("numbers.title")}</Text>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("numbers.text")}</Text>
      {fields.map(({ id, label, value, other, change }) => (
        <View key={id} style={styles.field}>
          <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
          <TextInput
            code
            testID={`number-${id}`}
            accessibilityLabel={label}
            value={value}
            onChangeText={(text) => {
              setSaved(false);
              setInvalid(null);
              change(text);
            }}
            // The number used while this one is empty: a brother's or a sister's.
            placeholder={other}
            placeholderTextColor={colors.muted}
            keyboardType="phone-pad"
            autoComplete="off"
            maxLength={MAX_PHONE_LENGTH}
            style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
          />
          {invalid === id ? <Text testID="number-invalid" accessibilityRole="alert" style={[villageStyles.small, { color: colors.error }]}>{t("numbers.invalid")}</Text> : null}
        </View>
      ))}
      <VillageButton testID="numbers-save" icon="save" label={t("numbers.save")} disabled={dentist === null && doctor === null} onPress={save} />
      {saved ? <Text testID="numbers-saved" accessibilityLiveRegion="polite" style={[villageStyles.small, { color: colors.success }]}>{t("numbers.saved")}</Text> : null}
    </VillageCard></View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, fontSize: 17 },
});
