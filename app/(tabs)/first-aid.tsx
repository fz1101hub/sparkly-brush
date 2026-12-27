import { FirstAid } from "@/components/first-aid";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** «Pronto soccorso dei denti»: never behind the parent gate, a babysitter needs it at once. */
export default function FirstAidScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="first-aid-screen" eyebrow={t("tabs.family")} title={t("firstAid.title")}>
      <FirstAid />
    </VillageScreen>
  );
}
