import { DentalBooklet } from "@/components/dental-booklet";
import { DentalExpenses } from "@/components/dental-expenses";
import { DentistQuestions, DiscomfortDiary } from "@/components/dental-notes";
import { ParentGuard } from "@/components/parent-guard";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The dental booklet (voce 64) with the questions, the discomforts and the expenses, in the parent area. */
export default function DentalBookletScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="booklet-screen" eyebrow={t("tabs.family")} title={t("booklet.title")}>
        <DentistQuestions />
        <DiscomfortDiary />
        <DentalBooklet />
        <DentalExpenses />
      </VillageScreen>
    </ParentGuard>
  );
}
