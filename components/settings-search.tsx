import MaterialIcons from "@/components/app-icon";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { searchSettings, type SettingsEntry, type SettingsSection } from "@/lib/settings-search";
import type { SettingsGroup } from "@/lib/settings-groups";

/** «vacanza» or «PIN»: straight to the right place, here or on another page. */
export function SettingsSearch({ hidden, onOpen }: { hidden: readonly string[]; onOpen: (group: SettingsGroup, section: SettingsSection) => void }) {
  const colors = useColors();
  const router = useRouter();
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const results = searchSettings(query, t).filter((entry) => !hidden.includes(entry.id));
  const open = (entry: SettingsEntry) => {
    setQuery("");
    if ("route" in entry) router.push(entry.route);
    else onOpen(entry.group, entry.section);
  };
  return (
    <View style={styles.stack}>
      <View style={[styles.field, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <MaterialIcons accessible={false} name="search" size={22} color={colors.muted} />
        <TextInput
          testID="settings-search"
          accessibilityLabel={t("find.label")}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => { if (results.length === 1) open(results[0]); }}
          placeholder={t("find.placeholder")}
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          maxLength={40}
          style={[styles.input, { color: colors.foreground }]}
        />
        {query ? (
          <Pressable testID="settings-search-clear" accessibilityRole="button" accessibilityLabel={t("find.clear")} onPress={() => setQuery("")} style={styles.clear}>
            <MaterialIcons accessible={false} name="close" size={22} color={colors.foreground} />
          </Pressable>
        ) : null}
      </View>
      {query.trim() ? (
        <View style={[styles.results, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text testID="settings-search-count" accessibilityLiveRegion="polite" style={[styles.small, { color: colors.muted }]}>
            {results.length ? t("find.count", { count: results.length }) : t("find.none")}
          </Text>
          {results.map((entry) => {
            const place = "route" in entry ? t("find.elsewhere") : t(`settingsGroups.${entry.group}`);
            return (
              <Pressable
                key={entry.id}
                testID={`settings-result-${entry.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${t(entry.title)}, ${place}`}
                onPress={() => open(entry)}
                style={({ pressed }) => [styles.result, { borderColor: colors.border }, pressed && styles.pressed]}
              >
                <View style={styles.copy}>
                  <Text style={[styles.title, { color: colors.foreground }]}>{t(entry.title)}</Text>
                  <Text style={[styles.small, { color: colors.muted }]}>{place}</Text>
                </View>
                <MaterialIcons accessible={false} name="chevron-right" size={24} color={colors.muted} />
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  field: { minHeight: 52, borderWidth: 1, borderRadius: 16, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12 },
  input: { flex: 1, minWidth: 0, minHeight: 48, fontSize: 16 },
  clear: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  results: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  result: { minHeight: 52, borderTopWidth: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
  copy: { flex: 1 },
  title: { fontSize: 16, lineHeight: 22, fontWeight: "800" },
  small: { fontSize: 14, lineHeight: 20 },
  pressed: { opacity: 0.75 },
});
