import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { SETTINGS_GROUPS, type SettingsGroup } from "@/lib/settings-groups";

const ICONS: Record<SettingsGroup, ComponentProps<typeof MaterialIcons>["name"]> = {
  child: "face",
  brushing: "timer",
  reminders: "notifications",
  app: "tune",
};

/** The four groups at the top of the settings. */
export function SettingsGroups({ value, onChange }: { value: SettingsGroup; onChange: (group: SettingsGroup) => void }) {
  const colors = useColors();
  const { t } = useI18n();
  return (
    <View style={styles.stack}>
      <View accessibilityRole="tablist" accessibilityLabel={t("settingsGroups.label")} style={styles.row}>
        {SETTINGS_GROUPS.map((group) => {
          const selected = group === value;
          const ink = selected ? colors.primaryText : colors.foreground;
          return (
            <Pressable
              key={group}
              testID={`settings-group-${group}`}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              aria-selected={selected}
              onPress={() => onChange(group)}
              style={({ pressed }) => [
                styles.tab,
                { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border },
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons accessible={false} name={ICONS[group]} size={22} color={ink} />
              <Text style={[styles.label, { color: ink }]}>{t(`settingsGroups.${group}`)}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.hint, { color: colors.muted }]}>{t(`settingsGroups.${value}Hint`)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tab: {
    // As wide as its label: a long one takes the whole row on a narrow phone.
    flexGrow: 1,
    minWidth: "45%",
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  label: { fontSize: 15, lineHeight: 21, fontWeight: "800", flexShrink: 1 },
  hint: { fontSize: 14, lineHeight: 21 },
  pressed: { opacity: 0.8 },
});
