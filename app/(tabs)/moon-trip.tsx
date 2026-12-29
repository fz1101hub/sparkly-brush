import { MoonTrip } from "@/components/moon-trip";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The rocket several families push together with their brushings. Free, also in the evening. */
export default function MoonTripScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="moon-trip-screen" eyebrow={t("village.square.title")} title={t("moon.title")}>
      <MoonTrip />
    </VillageScreen>
  );
}
