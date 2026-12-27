import MaterialIcons from "@/components/app-icon";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { NumberedSteps } from "@/components/numbered-steps";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import type { TranslationKey } from "@/lib/i18n";
import { SPEECH_LANGUAGE } from "@/lib/learning/tooth-names";
import { speak, stopSpeaking } from "@/lib/speech";
import { TREATMENTS, type TreatmentId } from "@/lib/treatments";

/** «Che cosa mi fa la dentista?»: the child chooses what will be done and hears it told. */
export function Treatments() {
  const colors = useColors();
  const { t, locale } = useI18n();
  const [id, setId] = useState<TreatmentId>("cleaning");
  useFocusEffect(useCallback(() => stopSpeaking, []));
  const treatment = TREATMENTS.find((item) => item.id === id)!;
  const steps = Array.from({ length: treatment.steps }, (_, index) => t(`treatment.${id}.${index + 1}` as TranslationKey));
  return (
    <>
      <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("treatment.text")}</Text>
      <VillageCard>
        <ChoiceChips<TreatmentId>
          label={t("treatment.title")}
          testIDPrefix="treatment"
          value={id}
          onChange={(next) => {
            stopSpeaking();
            setId(next);
          }}
          options={TREATMENTS.map((item) => ({ value: item.id, label: t(`treatment.name.${item.id}`) }))}
        />
        <View style={styles.picture}>
          <MaterialIcons accessible={false} name={treatment.icon} size={64} color={colors.foreground} />
        </View>
        <NumberedSteps testID="treatment-steps" steps={steps} />
        <VillageButton testID="treatment-listen" secondary icon="volume-up" label={t("quiz.listen")} onPress={() => speak(steps.join(" "), SPEECH_LANGUAGE[locale])} />
      </VillageCard>
      <VillageCard>
        <Text testID="treatment-pause" style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>✋ {t("treatment.pause")}</Text>
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("treatment.parentsTitle")}</Text>
        <Text style={[villageStyles.small, { color: colors.muted }]}>{t("treatment.parents")}</Text>
        {id === "xray" ? <Text testID="treatment-xray-note" style={[villageStyles.small, { color: colors.muted }]}>{t("treatment.xrayParents")}</Text> : null}
      </VillageCard>
    </>
  );
}

const styles = StyleSheet.create({ picture: { alignItems: "center", paddingVertical: 4 } });
