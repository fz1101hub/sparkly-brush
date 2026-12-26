import { useLocalSearchParams } from "expo-router";

import { NewPhoneGuide } from "@/components/new-phone-guide";
import { ParentGuard } from "@/components/parent-guard";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** «Passa al telefono nuovo», in the parent area; `?side=new` from the first screens of the app. */
export default function NewPhoneScreen() {
  const { t } = useI18n();
  const { side } = useLocalSearchParams<{ side?: string }>();
  const initialSide = side === "new" ? "new" : "old";
  return (
    <ParentGuard>
      <VillageScreen testID="new-phone-screen" eyebrow={t("tabs.family")} title={t("newPhone.title")}>
        {/* The tab stays mounted: opened again from another place, it starts from that side. */}
        <NewPhoneGuide key={initialSide} initialSide={initialSide} />
      </VillageScreen>
    </ParentGuard>
  );
}
