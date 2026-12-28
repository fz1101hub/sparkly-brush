import { Tantrum } from "@/components/tantrum";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The creature that does not want to brush. Free, also in the evening. */
export default function TantrumScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="tantrum-screen" eyebrow={t("village.school.title")} title={t("tantrum.title")}>
      <Tantrum />
    </VillageScreen>
  );
}
