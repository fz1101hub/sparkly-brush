import { CourageMedals } from "@/components/courage-medals";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The courage medals, for the child. */
export default function CourageScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="courage-screen" eyebrow={t("village.dentist.title")} title={t("courage.title")}>
      <CourageMedals />
    </VillageScreen>
  );
}
