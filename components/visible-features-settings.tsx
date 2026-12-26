import { StyleSheet, Switch, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { HIDEABLE_FEATURES, isEssential, withFeature } from "@/lib/visible-features";

/** What the child sees: every extra activity can be hidden, all together with «versione essenziale». */
export function VisibleFeaturesSettings() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { extras, apply, ready } = useExtras();
  if (!ready) return null;
  const essential = isEssential(extras.hiddenFeatures);
  return (
    <View testID="visible-features" style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>{t("visible.title")}</Text>
      <Text style={[styles.text, { color: colors.muted }]}>{t("visible.text")}</Text>
      {HIDEABLE_FEATURES.map((feature) => (
        <View key={feature} style={styles.row}>
          <View style={styles.copy}>
            <Text style={[styles.label, { color: colors.foreground }]}>{t(`visible.${feature}`)}</Text>
            <Text style={[styles.text, { color: colors.muted }]}>{t(`visible.${feature}Hint`)}</Text>
          </View>
          <Switch
            testID={`visible-${feature}`}
            style={styles.switch}
            accessibilityLabel={t(`visible.${feature}`)}
            value={!extras.hiddenFeatures.includes(feature)}
            onValueChange={(shown) => runAction(apply((previous) => ({
              ...previous,
              hiddenFeatures: withFeature(previous.hiddenFeatures, feature, shown),
            })))}
          />
        </View>
      ))}
      <VillageButton
        testID="visible-essential"
        secondary
        icon={essential ? "visibility" : "visibility-off"}
        label={t(essential ? "visible.showAll" : "visible.essential")}
        onPress={() => runAction(apply((previous) => ({ ...previous, hiddenFeatures: essential ? [] : [...HIDEABLE_FEATURES] })))}
      />
      <Text testID="visible-status" accessibilityLiveRegion="polite" style={[styles.text, { color: colors.muted }]}>
        {t(essential ? "visible.essentialOn" : "visible.nothingLost")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 22, padding: 18, gap: 12 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: "800" },
  text: { fontSize: 14, lineHeight: 21 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  copy: { flex: 1, gap: 2 },
  switch: { minHeight: 44, minWidth: 48 },
});
