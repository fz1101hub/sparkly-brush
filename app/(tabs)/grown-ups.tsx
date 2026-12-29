import { GrownUpsCenter } from "@/components/grown-ups-center";
import { ParentGuard } from "@/components/parent-guard";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** «I grandi di casa»: the parents' own brushings, in the parent area. */
export default function GrownUpsScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="grown-ups-screen" eyebrow={t("tabs.family")} title={t("grownUps.title")}>
        <GrownUpsCenter />
      </VillageScreen>
    </ParentGuard>
  );
}
