import { FamilyStoriesEditor } from "@/components/family-stories-editor";
import { ParentGuard } from "@/components/parent-guard";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** «Le storie di casa»: the parents write here the stories the children find in the library. */
export default function FamilyStoriesScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="family-stories-screen" eyebrow={t("tabs.family")} title={t("familyStories.title")}>
        <FamilyStoriesEditor />
      </VillageScreen>
    </ParentGuard>
  );
}
