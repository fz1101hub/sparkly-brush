import { ParentGuard } from "@/components/parent-guard";
import { SkipDiaryCard } from "@/components/skip-diary";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** Why the brushings of two weeks were skipped, in the parent area. */
export default function SkipDiaryScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="skip-diary-screen" eyebrow={t("tabs.family")} title={t("skip.title")}>
        <SkipDiaryCard />
      </VillageScreen>
    </ParentGuard>
  );
}
