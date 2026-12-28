import { CureEditor } from "@/components/cures";
import { ParentGuard } from "@/components/parent-guard";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** What the dentist prescribed for a few days, with its reminders, in the parent area. */
export default function CureScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="cure-screen" eyebrow={t("tabs.family")} title={t("cure.title")}>
        <CureEditor />
      </VillageScreen>
    </ParentGuard>
  );
}
