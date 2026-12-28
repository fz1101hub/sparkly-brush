import { ToothbrushLicence } from "@/components/licence";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The toothbrush licence, for the child; each skill is confirmed by a grown-up. */
export default function LicenceScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="licence-screen" eyebrow={t("village.school.title")} title={t("licence.title")}>
      <ToothbrushLicence />
    </VillageScreen>
  );
}
