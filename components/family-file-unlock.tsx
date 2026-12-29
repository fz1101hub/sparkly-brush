import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { PasswordField, ShowPassword, useShownPassword } from "@/components/password-field";
import { VillageButton } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { readCode, type BackupLock, type LockedFamilyFile } from "@/lib/backup-lock";
import { unlockFamilyFile } from "@/lib/family-backup";
import type { FamilyBackupFile } from "@/lib/family-backup-format";
import type { TranslationKey } from "@/lib/i18n";

/**
 * A family file closed by a password this phone does not know. Forgetting it is expected: the
 * other ways in are one tap away, with an honest word on when there is none.
 */
export function FamilyFileUnlock({ file, onOpen }: { file: LockedFamilyFile; onOpen: (backup: FamilyBackupFile, lock: BackupLock) => void }) {
  const colors = useColors();
  const { t } = useI18n();
  const [password, setPassword] = useState("");
  const [shown, setShown] = useShownPassword();
  const [code, setCode] = useState("");
  const [forgot, setForgot] = useState(false);
  const [percent, setPercent] = useState<number | null>(null);
  const [problem, setProblem] = useState<TranslationKey | null>(null);
  const busy = percent !== null;

  const open = async (secret: { password: string } | { code: string }, wrong: TranslationKey) => {
    setProblem(null);
    setPercent(0);
    try {
      const opened = await unlockFamilyFile(file, secret, (done) => setPercent(Math.floor(done * 20) * 5));
      if (opened) onOpen(opened.backup, opened.lock);
      else setProblem(wrong);
    } catch {
      setProblem("familyBackup.failed");
    } finally {
      setPercent(null);
    }
  };
  const openWithPassword = () => {
    if (password.trim() && !busy) void open({ password }, "unlock.wrong");
  };
  const openWithCode = () => {
    const read = readCode(code);
    if (read) void open({ code: read }, "unlock.codeOther");
    else setProblem("unlock.codeMistyped");
  };

  return (
    <View testID="family-unlock" style={styles.stack}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>{t("unlock.title")}</Text>
      {file.lock.hint ? <Text testID="family-unlock-hint" style={[styles.text, { color: colors.foreground }]}>{t("lock.hintIs", { hint: file.lock.hint })}</Text> : null}
      <PasswordField testID="family-unlock-password" label={t("unlock.password")} value={password} onChange={setPassword} shown={shown} onSubmit={openWithPassword} editable={!busy} />
      <ShowPassword value={shown} onChange={setShown} />
      <VillageButton testID="family-unlock-open" icon="lock-open" label={t("unlock.open")} disabled={busy || !password.trim()} onPress={openWithPassword} />
      {percent !== null ? <Text testID="family-unlock-working" style={[styles.text, { color: colors.foreground }]}>{t("lock.working", { percent })}</Text> : null}
      {problem ? <Text testID="family-unlock-problem" accessibilityRole="alert" style={[styles.text, { color: colors.error }]}>{t(problem)}</Text> : null}
      {forgot ? (
        <View style={styles.stack}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>{t("unlock.forgot")}</Text>
          <Text style={[styles.text, { color: colors.foreground }]}>{t("unlock.wayCode")}</Text>
          <TextInput
            code
            testID="family-unlock-code"
            accessibilityLabel={t("unlock.code")}
            value={code}
            onChangeText={setCode}
            editable={!busy}
            placeholder="0000-0000-0000-0000-0000-0000"
            placeholderTextColor={colors.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={40}
            style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
          />
          <VillageButton testID="family-unlock-open-code" secondary icon="vpn-key" label={t("unlock.openCode")} disabled={busy || !code.trim()} onPress={openWithCode} />
          <Text style={[styles.text, { color: colors.foreground }]}>{t("unlock.wayPhone", { backup: t("family.nav.backup") })}</Text>
          <Text style={[styles.text, { color: colors.muted }]}>{t("unlock.honest")}</Text>
        </View>
      ) : <VillageButton testID="family-unlock-forgot" secondary label={t("unlock.forgot")} onPress={() => setForgot(true)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  title: { fontSize: 16, lineHeight: 23, fontWeight: "800" },
  text: { fontSize: 14, lineHeight: 21 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, fontSize: 16 },
});
