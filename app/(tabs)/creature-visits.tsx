import { CreatureVisits } from "@/components/creature-visits";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The creatures of friends in the village, and one's own sent to them. Free, also in the evening. */
export default function CreatureVisitsScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="creature-visits-screen" eyebrow={t("village.square.title")} title={t("visits.title")}>
      <CreatureVisits />
    </VillageScreen>
  );
}
