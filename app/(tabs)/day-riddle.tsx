import { DayRiddles } from "@/components/day-riddle";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The question in the morning, the answer after the evening brushing. Free, also in the evening. */
export default function DayRiddlesScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="day-riddle-screen" eyebrow={t("village.school.title")} title={t("riddle.title")}>
      <DayRiddles />
    </VillageScreen>
  );
}
