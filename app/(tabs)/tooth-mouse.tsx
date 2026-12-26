import { DesignText as Text } from "@/components/design-text";
import { TeethDiary } from "@/components/teeth-diary";
import { VillageCard, VillageScreen, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";

/**
 * «Casa del topolino» (the tooth fairy, the petite souris, the Ratoncito Pérez…): the child marks
 * the baby teeth that fall out, which the mouse thanks for, and the new ones that come through.
 * Free, also in the evening.
 */
export default function ToothMouseScreen() {
  const colors = useColors();
  const { t } = useI18n();
  return (
    <VillageScreen testID="tooth-mouse-screen" eyebrow={t("village.title")} title={t("village.mouse.title")}>
      <VillageCard>
        <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("mouse.intro")}</Text>
      </VillageCard>
      <TeethDiary />
    </VillageScreen>
  );
}
