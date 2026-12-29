import MaterialIcons from "@/components/app-icon";
import { useRouter } from "expo-router";
import { type ComponentProps, useState } from "react";
import { View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, VillageScreen, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useVillage } from "@/contexts/village-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useBack } from "@/hooks/use-back";
import { useColors } from "@/hooks/use-colors";
import { openQuestions } from "@/lib/dental-notes";
import type { TranslationKey } from "@/lib/i18n";

const STEPS: readonly { icon: ComponentProps<typeof MaterialIcons>["name"]; title: TranslationKey; text: TranslationKey }[] = [
  { icon: "weekend", title: "visit.step1.title", text: "visit.step1.text" },
  { icon: "airline-seat-recline-extra", title: "visit.step2.title", text: "visit.step2.text" },
  { icon: "light-mode", title: "visit.step3.title", text: "visit.step3.text" },
  { icon: "search", title: "visit.step4.title", text: "visit.step4.text" },
  { icon: "auto-awesome", title: "visit.step5.title", text: "visit.step5.text" },
  { icon: "emoji-events", title: "visit.step6.title", text: "visit.step6.text" },
];

/** «Prepara la visita»: what happens at the dentist, step by step, to take the fear away. Free. */
export default function DentistVisitScreen() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const goBack = useBack("/(tabs)/collection");
  const { t } = useI18n();
  const router = useRouter();
  const village = useVillage();
  // For the grown-up who comes along: the page is behind the parent gate.
  const waiting = openQuestions(useExtras().extras.dentistQuestions).length;
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const last = step === STEPS.length - 1;
  return (
    <VillageScreen testID="visit-screen" eyebrow={t("village.dentist.title")} title={t("visit.title")}>
      <VillageCard>
        <Text style={[villageStyles.small, { color: colors.muted }]}>{t("visit.progress", { current: step + 1, total: STEPS.length })}</Text>
        <View style={{ alignItems: "center", paddingVertical: 8 }}>
          <MaterialIcons accessible={false} name={current.icon} size={72} color={colors.foreground} />
        </View>
        <Text testID="visit-step-title" accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>
          {t(current.title)}
        </Text>
        <Text style={[villageStyles.body, { color: colors.foreground }]}>{t(current.text)}</Text>
        {last ? (
          <VillageButton
            testID="visit-done"
            icon="check"
            label={t("visit.done")}
            onPress={() => {
              runAction(village.update({ visits: village.state.visits + 1 }));
              // Tabs stay mounted: next time the story starts again from the waiting room.
              setStep(0);
              goBack();
            }}
          />
        ) : (
          <VillageButton testID="visit-next" icon="arrow-forward" label={t("quiz.next")} onPress={() => setStep(step + 1)} />
        )}
        {step > 0 ? <VillageButton secondary label={t("visit.previous")} onPress={() => setStep(step - 1)} /> : null}
      </VillageCard>
      <VillageButton testID="visit-treatments" secondary icon="help-outline" label={t("treatment.title")} onPress={() => router.push("/(tabs)/treatments")} />
      <VillageButton testID="visit-plush" secondary icon="toys" label={t("plush.title")} onPress={() => router.push("/(tabs)/plush-dentist")} />
      <VillageButton testID="visit-courage" secondary icon="military-tech" label={t("courage.title")} onPress={() => router.push("/(tabs)/courage")} />
      {waiting ? (
        <VillageButton testID="visit-questions" secondary icon="help-outline" label={t("questions.toAsk", { count: waiting })} onPress={() => router.push("/(tabs)/dental-booklet")} />
      ) : null}
    </VillageScreen>
  );
}
