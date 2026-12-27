import { BrushingGuide } from "@/components/brushing-guide";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** For the grown-ups, without the parent gate: a babysitter needs it too. */
export default function BrushingGuideScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="brush-guide-screen" eyebrow={t("tabs.family")} title={t("brushGuide.title")}>
      <BrushingGuide />
    </VillageScreen>
  );
}
