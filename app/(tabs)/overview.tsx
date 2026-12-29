import { FamilyOverview } from "@/components/family-overview";
import { ParentGuard } from "@/components/parent-guard";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** «Tutti i bambini»: today, the next visit and the toothbrush of each child, in the parent area. */
export default function OverviewScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="overview-screen" eyebrow={t("tabs.family")} title={t("overview.title")}>
        <FamilyOverview />
      </VillageScreen>
    </ParentGuard>
  );
}
