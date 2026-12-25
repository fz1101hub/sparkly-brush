import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";

const POINTS = ["privacy.data", "privacy.permissions", "privacy.sharing", "privacy.phoneBackup", "privacy.delete"] as const;

/** What happens to the family's data, in plain words and offline: the stores ask for it in the app too. */
export function PrivacyCard() {
  const colors = useColors();
  const { t } = useI18n();
  return (
    <View testID="privacy-card" style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>{t("privacy.title")}</Text>
      {POINTS.map((key) => (
        <Text key={key} style={[styles.text, { color: colors.muted }]}>{t(key, { action: t("wipe.button") })}</Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 24, padding: 16, gap: 8, marginTop: 14 },
  title: { fontFamily: "BrushlingsDisplay", fontSize: 20, lineHeight: 26 },
  text: { fontFamily: "BrushlingsBody", fontSize: 14, lineHeight: 20 },
});
