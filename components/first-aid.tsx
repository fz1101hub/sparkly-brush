import MaterialIcons from "@/components/app-icon";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { useUsefulNumbers } from "@/hooks/use-useful-numbers";
import { showMessage } from "@/lib/dialogs";
import { EMERGENCY_SIGNS, FIRST_AID_CARDS, leftToRight, phoneLink, type FirstAidCard } from "@/lib/first-aid";
import type { TranslationKey } from "@/lib/i18n";
import { SPEECH_LANGUAGE } from "@/lib/learning/tooth-names";
import { phoneEmergencyNumber } from "@/lib/phone-region";
import { speak, stopSpeaking } from "@/lib/speech";

/**
 * What to do in the first minutes after a knock on the teeth. Open to whoever is with the child,
 * without the parent gate and without internet.
 */
export function FirstAid() {
  const colors = useColors();
  const router = useRouter();
  const { t, locale } = useI18n();
  const { known, ready } = useUsefulNumbers();
  // The one that cannot wait comes first.
  const [card, setCard] = useState<FirstAidCard>("permanentOut");
  useFocusEffect(useCallback(() => stopSpeaking, []));

  const { steps: count } = FIRST_AID_CARDS.find((item) => item.id === card)!;
  const steps = Array.from({ length: count }, (_, index) => t(`firstAid.${card}.${index + 1}` as TranslationKey));
  const emergency = phoneEmergencyNumber();
  const numbers = [
    { id: "dentist", number: known.dentist, label: t("firstAid.callDentist") },
    { id: "doctor", number: known.doctor, label: t("firstAid.callDoctor") },
  ].filter(({ number }) => number);
  const call = (number: string) => {
    // A tablet cannot call: the number is said, to dial it on another phone.
    void Linking.openURL(phoneLink(number)!).catch(() => showMessage(t("firstAid.title"), t("firstAid.callFailed", { number: leftToRight(number) })));
  };
  const choose = (next: FirstAidCard) => {
    stopSpeaking();
    setCard(next);
  };
  const body = [villageStyles.body, { color: colors.foreground }];
  return (
    <>
      <Text style={body}>{t("firstAid.text")}</Text>
      <View testID="first-aid-emergency" style={styles.emergency}>
        <Text accessibilityRole="header" style={[villageStyles.title, styles.dark]}>{t("firstAid.emergencyTitle")}</Text>
        <Text style={[villageStyles.body, styles.dark]}>{t("firstAid.emergencyText")}</Text>
        {EMERGENCY_SIGNS.map((sign) => (
          <View key={sign} style={styles.row}>
            <MaterialIcons accessible={false} name="warning" size={20} color={RED} />
            <Text style={[villageStyles.body, styles.copy, styles.dark]}>{t(`firstAid.sign.${sign}`)}</Text>
          </View>
        ))}
        {emergency ? <VillageButton testID="first-aid-emergency-call" icon="call" label={t("firstAid.callEmergency", { number: emergency })} onPress={() => call(emergency)} /> : null}
      </View>

      <VillageCard>
        <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("firstAid.what")}</Text>
        <ChoiceChips<FirstAidCard>
          label={t("firstAid.what")}
          testIDPrefix="first-aid"
          value={card}
          onChange={choose}
          options={FIRST_AID_CARDS.map(({ id }) => ({ value: id, label: t(`firstAid.card.${id}`) }))}
        />
        <View testID="first-aid-steps" accessibilityLiveRegion="polite" style={styles.steps}>
          {steps.map((step, index) => (
            <View key={step} style={styles.row}>
              <View style={[styles.number, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.numberText, { color: colors.foreground }]}>{index + 1}</Text>
              </View>
              <Text style={[...body, styles.copy]}>{step}</Text>
            </View>
          ))}
        </View>
        {card === "permanentOut" || card === "babyOut" ? <Text style={[villageStyles.small, { color: colors.foreground, fontWeight: "700" }]}>{t("firstAid.unsure")}</Text> : null}
        <VillageButton testID="first-aid-listen" secondary icon="volume-up" label={t("quiz.listen")} onPress={() => speak(steps.join(" "), SPEECH_LANGUAGE[locale])} />
      </VillageCard>

      {ready ? (
        <VillageCard>
          {numbers.map(({ id, number, label }) => (
            <VillageButton key={id} testID={`first-aid-call-${id}`} icon="call" label={`${label}: ${leftToRight(number)}`} onPress={() => call(number)} />
          ))}
          {known.dentist ? null : (
            <>
              <Text testID="first-aid-no-number" style={[villageStyles.small, { color: colors.muted }]}>{t("firstAid.noNumbers")}</Text>
              <VillageButton testID="first-aid-write-numbers" secondary icon="edit" label={t("firstAid.writeNumbers")} onPress={() => router.push("/(tabs)/parent")} />
            </>
          )}
        </VillageCard>
      ) : null}
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("firstAid.note")}</Text>
    </>
  );
}

// Red in every theme, with its own dark text.
const RED = "#A3243F";
const styles = StyleSheet.create({
  emergency: { borderWidth: 2, borderColor: RED, backgroundColor: "#FFF1F3", borderRadius: 22, padding: 16, gap: 10 },
  dark: { color: "#3A0D18" },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  copy: { flex: 1 },
  steps: { gap: 12 },
  number: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  numberText: { fontSize: 15, lineHeight: 20, fontWeight: "900" },
});
