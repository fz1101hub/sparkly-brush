import { useLocalSearchParams } from "expo-router";

import { SiblingsTogether } from "@/components/siblings-together";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** «Tutti insieme» (voce 46): one timer, a session for each child and grown-up; `?guest=1` for a friend. */
export default function SiblingsScreen() {
  const { t } = useI18n();
  const guest = useLocalSearchParams<{ guest?: string }>().guest === "1";
  return (
    <VillageScreen testID="siblings-screen" eyebrow={t("tabs.family")} title={t(guest ? "guest.name" : "together.siblings.title")}>
      <SiblingsTogether guest={guest} />
    </VillageScreen>
  );
}
