import { VillageScreen } from "@/components/village-ui";
import { YearRecap } from "@/components/year-recap";
import { useI18n } from "@/contexts/locale-context";

/** «Il vostro anno di sorrisi», for the child too: no grown-ups' lock. */
export default function YearScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="year-screen" eyebrow={t("tabs.family")} title={t("year.title")}>
      <YearRecap />
    </VillageScreen>
  );
}
