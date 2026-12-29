import { useRouter } from "expo-router";

import { DentalBooklet } from "@/components/dental-booklet";
import { DentalExpenses } from "@/components/dental-expenses";
import { DentistQuestions, DiscomfortDiary } from "@/components/dental-notes";
import { ParentGuard } from "@/components/parent-guard";
import { VillageButton, VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The dental booklet (voce 64) with the questions, the discomforts and the expenses, in the parent area. */
export default function DentalBookletScreen() {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <ParentGuard>
      <VillageScreen testID="booklet-screen" eyebrow={t("tabs.family")} title={t("booklet.title")}>
        <VillageButton testID="booklet-cure" secondary icon="medication" label={t("cure.title")} onPress={() => router.push("/(tabs)/cure")} />
        <VillageButton testID="booklet-health" secondary icon="badge" label={t("health.title")} onPress={() => router.push("/(tabs)/health-card")} />
        <VillageButton testID="booklet-plaque" secondary icon="colorize" label={t("plaque.title")} onPress={() => router.push("/(tabs)/plaque-test")} />
        <VillageButton testID="booklet-snacks" secondary icon="restaurant" label={t("snacks.title")} onPress={() => router.push("/(tabs)/snack-diary")} />
        <DentistQuestions />
        <DiscomfortDiary />
        <DentalBooklet />
        <DentalExpenses />
      </VillageScreen>
    </ParentGuard>
  );
}
