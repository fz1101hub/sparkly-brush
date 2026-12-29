import { TimeCapsules } from "@/components/time-capsule";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** Messages to open at the next lost tooth or birthday. */
export default function TimeCapsuleScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="time-capsule-screen" eyebrow={t("village.mouse.title")} title={t("capsule.title")}>
      <TimeCapsules />
    </VillageScreen>
  );
}
