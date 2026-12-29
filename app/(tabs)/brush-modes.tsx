import { BrushModes } from "@/components/brush-modes";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The special brushings, for the child. */
export default function BrushModesScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="brush-modes-screen" eyebrow={t("tabs.today")} title={t("modes.title")}>
      <BrushModes />
    </VillageScreen>
  );
}
