import { FamilyQuizEditor } from "@/components/family-quiz-editor";
import { ParentGuard } from "@/components/parent-guard";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** «Il quiz di casa»: the parents write its questions here; the children play them in the quiz. */
export default function FamilyQuizScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="family-quiz-screen" eyebrow={t("tabs.family")} title={t("familyQuiz.title")}>
        <FamilyQuizEditor />
      </VillageScreen>
    </ParentGuard>
  );
}
