import { HealthCardEditor } from "@/components/health-card";
import { ParentGuard } from "@/components/parent-guard";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** Allergies, medicines and what to say before a treatment, in the parent area. */
export default function HealthCardScreen() {
  const { t } = useI18n();
  return (
    <ParentGuard>
      <VillageScreen testID="health-card-screen" eyebrow={t("tabs.family")} title={t("health.title")}>
        <HealthCardEditor />
      </VillageScreen>
    </ParentGuard>
  );
}
