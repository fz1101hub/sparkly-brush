import { ParentGuard } from "@/components/parent-guard";
import { SnackDiaryCard } from "@/components/snack-diary";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** Four days of snacks for the dentist, in the parent area. */
export default function SnackDiaryScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="snack-diary-screen" eyebrow={t("booklet.title")} title={t("snacks.title")}>
        <SnackDiaryCard />
      </VillageScreen>
    </ParentGuard>
  );
}
