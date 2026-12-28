import { TreasureHunt } from "@/components/treasure-hunt";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** A surprise hidden in the house, a clue for every brushing. Free, also in the evening. */
export default function TreasureHuntScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="treasure-hunt-screen" eyebrow={t("village.square.title")} title={t("hunt.title")}>
      <TreasureHunt />
    </VillageScreen>
  );
}
