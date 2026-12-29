import { HomeVoicesEditor } from "@/components/home-voices-editor";
import { ParentGuard } from "@/components/parent-guard";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** «Storie con la vostra voce»: the parents read the library's stories here, page by page. */
export default function HomeVoicesScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="home-voices-screen" eyebrow={t("tabs.family")} title={t("homeVoices.title")}>
        <HomeVoicesEditor />
      </VillageScreen>
    </ParentGuard>
  );
}
