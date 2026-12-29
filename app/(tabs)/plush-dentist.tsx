import { PlushDentist } from "@/components/plush-dentist";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The child is the dentist of the toys. */
export default function PlushDentistScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="plush-dentist-screen" eyebrow={t("village.dentist.title")} title={t("plush.title")}>
      <PlushDentist />
    </VillageScreen>
  );
}
