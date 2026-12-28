import { MyMonster } from "@/components/my-monster";
import { VillageScreen } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";

/** The child's own monster, drawn on paper. */
export default function MyMonsterScreen() {
  const { t } = useI18n();
  return (
    <VillageScreen testID="my-monster-screen" eyebrow={t("tabs.rewards")} title={t("monster.title")}>
      <MyMonster />
    </VillageScreen>
  );
}
