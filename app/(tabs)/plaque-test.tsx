import { ParentGuard } from "@/components/parent-guard";
import { PlaqueTests } from "@/components/plaque-tests";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The plaque-disclosing tablets, in the parent area. */
export default function PlaqueTestScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="plaque-test-screen" eyebrow={t("booklet.title")} title={t("plaque.title")}>
        <PlaqueTests />
      </VillageScreen>
    </ParentGuard>
  );
}
