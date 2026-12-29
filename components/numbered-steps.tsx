import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { villageStyles } from "@/components/village-ui";
import { useColors } from "@/hooks/use-colors";

/** What to do or what happens, one numbered line after the other. */
export function NumberedSteps({ testID, steps }: { testID: string; steps: readonly string[] }) {
  const colors = useColors();
  return (
    <View testID={testID} accessibilityLiveRegion="polite" style={styles.steps}>
      {steps.map((step, index) => (
        <View key={step} style={styles.row}>
          <View style={[styles.number, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.numberText, { color: colors.foreground }]}>{index + 1}</Text>
          </View>
          <Text style={[villageStyles.body, styles.copy, { color: colors.foreground }]}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { gap: 12 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  copy: { flex: 1 },
  number: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  numberText: { fontSize: 15, lineHeight: 20, fontWeight: "900" },
});
