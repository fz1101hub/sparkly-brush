import { DayShare } from "@/components/day-share";
import { ParentGuard } from "@/components/parent-guard";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The day told to the other parent's phone, in the parent area. */
export default function DayShareScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="day-share-screen" eyebrow={t("tabs.family")} title={t("dayShare.title")}>
        <DayShare />
      </VillageScreen>
    </ParentGuard>
  );
}
