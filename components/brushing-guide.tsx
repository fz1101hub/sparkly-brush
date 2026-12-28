import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";

import { DesignText as Text } from "@/components/design-text";
import { NumberedSteps } from "@/components/numbered-steps";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { FLOSS_STEPS, GUIDE_STEPS, REFUSAL_STEPS } from "@/lib/brushing-guide";
import { AGE_GROUPS, type AgeGroup } from "@/lib/dental-care";
import type { TranslationKey } from "@/lib/i18n";
import { SPEECH_LANGUAGE } from "@/lib/learning/tooth-names";
import { speak, stopSpeaking } from "@/lib/speech";

/** For the grown-ups, grandparents and babysitters included: it opens at the child's age, when known. */
export function BrushingGuide() {
  const colors = useColors();
  const { t, locale } = useI18n();
  const router = useRouter();
  const { ageGroup } = useExtras().extras;
  const [chosen, setChosen] = useState<AgeGroup | null>(null);
  const age = chosen ?? ageGroup ?? "3to6";
  useFocusEffect(useCallback(() => stopSpeaking, []));
  const steps = (group: string, count: number) => Array.from({ length: count }, (_, index) => t(`brushGuide.${group}.${index + 1}` as TranslationKey));
  const byAge = steps(age, GUIDE_STEPS[age]);
  const title = [villageStyles.title, { color: colors.foreground }];
  return (
    <>
      <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("brushGuide.text")}</Text>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("brushGuide.age")}</Text>
        <ChoiceChips<AgeGroup>
          label={t("brushGuide.age")}
          testIDPrefix="brush-guide"
          value={age}
          onChange={(next) => {
            stopSpeaking();
            setChosen(next);
          }}
          options={AGE_GROUPS.map((value) => ({ value, label: t(`age.${value}`) }))}
        />
        <NumberedSteps testID="brush-guide-steps" steps={byAge} />
        <VillageButton testID="brush-guide-listen" secondary icon="volume-up" label={t("quiz.listen")} onPress={() => speak(byAge.join(" "), SPEECH_LANGUAGE[locale])} />
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("brushGuide.flossTitle")}</Text>
        <NumberedSteps testID="brush-guide-floss" steps={steps("floss", FLOSS_STEPS)} />
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("brushGuide.refusalTitle")}</Text>
        <NumberedSteps testID="brush-guide-refusal" steps={steps("refusal", REFUSAL_STEPS)} />
        <VillageButton testID="brush-guide-tantrum" secondary icon="theater-comedy" label={t("tantrum.title")} onPress={() => router.push("/(tabs)/tantrum")} />
      </VillageCard>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("brushGuide.note")}</Text>
    </>
  );
}
