import { DesignText as Text } from "@/components/design-text";
import { villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";

/** The picture of the drawing is taken with the phone's camera, by the app. */
export function MonsterCamera(_props: { onTaken: (image: string) => void }) {
  const colors = useColors();
  const { t } = useI18n();
  return <Text testID="monster-app-only" style={[villageStyles.small, { color: colors.muted }]}>{t("monster.appOnly")}</Text>;
}
