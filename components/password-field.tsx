import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { MAX_PASSWORD_LENGTH } from "@/lib/backup-lock";

/** The switch above a group of password fields; hidden letters are how passwords are mistyped. */
export function ShowPassword({ value, onChange }: { value: boolean; onChange: (shown: boolean) => void }) {
  const colors = useColors();
  const { t } = useI18n();
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: colors.foreground, flex: 1 }]}>{t("lock.show")}</Text>
      <Switch testID="password-show" style={{ minHeight: 44, minWidth: 48 }} accessibilityLabel={t("lock.show")} value={value} onValueChange={onChange} />
    </View>
  );
}

export const useShownPassword = () => useState(true);

export function PasswordField({ testID, label, value, onChange, shown, onSubmit, editable = true }: {
  testID: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  shown: boolean;
  onSubmit?: () => void;
  editable?: boolean;
}) {
  const colors = useColors();
  return (
    <View style={styles.stack}>
      <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        editable={editable}
        secureTextEntry={!shown}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        maxLength={MAX_PASSWORD_LENGTH}
        style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, fontSize: 16 },
});
