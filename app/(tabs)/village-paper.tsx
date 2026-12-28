import { VillageScreen } from "@/components/village-ui";
import { VillagePaper } from "@/components/village-paper";
import { useI18n } from "@/contexts/locale-context";

/** The page of the week, made from what really happened. Free, also in the evening. */
export default function VillagePaperScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="village-paper-screen" eyebrow={t("village.library.title")} title={t("paper.title")}>
      <VillagePaper />
    </VillageScreen>
  );
}
