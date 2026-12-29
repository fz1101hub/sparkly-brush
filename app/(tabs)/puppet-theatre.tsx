import { PuppetTheatre } from "@/components/puppet-theatre";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** Finger puppets to cut out and short scenes to act. Free, also in the evening. */
export default function PuppetTheatreScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="puppet-theatre-screen" eyebrow={t("village.library.title")} title={t("theatre.title")}>
      <PuppetTheatre />
    </VillageScreen>
  );
}
