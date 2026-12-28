import { VillageScreen } from "@/components/village-ui";
import { WorldTour } from "@/components/world-tour";
import { useI18n } from "@/contexts/locale-context";

/** The journey around the world, a city for every brushing. Free, also in the evening. */
export default function WorldTourScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="world-tour-screen" eyebrow={t("village.square.title")} title={t("tour.title")}>
      <WorldTour />
    </VillageScreen>
  );
}
