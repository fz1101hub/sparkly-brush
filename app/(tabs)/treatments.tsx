import { Treatments } from "@/components/treatments";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** «Che cosa mi fa la dentista?», from the dentist's house. */
export default function TreatmentsScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="treatments-screen" eyebrow={t("village.dentist.title")} title={t("treatment.title")}>
      <Treatments />
    </VillageScreen>
  );
}
