import { useEffect, useState } from "react";
import { Share, StyleSheet, Switch, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DirectionView } from "@/components/direction-view";
import { DesignText as Text } from "@/components/design-text";
import { PasswordField, ShowPassword, useShownPassword } from "@/components/password-field";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useColors } from "@/hooks/use-colors";
import {
  createBackupLock,
  isPasswordOf,
  keepBackupLock,
  loadBackupLock,
  MAX_HINT_LENGTH,
  MIN_PASSWORD_LENGTH,
  passwordChecked,
  passwordCheckDue,
  passwordProblem,
  removeBackupLock,
  showCode,
  type BackupLock,
} from "@/lib/backup-lock";
import { recoverySheetHtml } from "@/lib/backup-lock-sheet";
import { confirmDestructive } from "@/lib/dialogs";
import { familyBackupAvailable } from "@/lib/family-backup";
import type { TranslationKey } from "@/lib/i18n";
import { printHtml } from "@/lib/print";

/** In the browser there is no family file, but the browser tests try the whole path. */
const available = familyBackupAvailable || process.env.EXPO_PUBLIC_E2E === "1";

/** `code`: the new password is ready but not in use until its recovery code is somewhere safe. */
type Step = { kind: "idle" } | { kind: "form" } | { kind: "code"; next: BackupLock } | { kind: "seeCode" };

/**
 * The optional password of the family file, made so that forgetting it is not a disaster: a
 * recovery code is handed over before the password starts, the parent is asked now and then to try
 * it, and this phone can always change it (see lib/backup-lock.ts).
 */
export function BackupLockCard() {
  const colors = useColors();
  const { t } = useI18n();
  const { requireParent } = useParentGate();
  const [lock, setLock] = useState<BackupLock | null | undefined>(undefined);
  const [damaged, setDamaged] = useState(false);
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const [message, setMessage] = useState<TranslationKey | null>(null);

  useEffect(() => {
    let active = true;
    // Unreadable: the card says so and lets the parent choose again, or no file could ever be made.
    void loadBackupLock().then((record) => { if (active) setLock(record.current); }, () => {
      if (!active) return;
      setLock(null);
      setDamaged(true);
    });
    return () => { active = false; };
  }, []);

  if (!available || lock === undefined) return null;
  const go = (next: Step) => {
    setMessage(null);
    setStep(next);
  };
  const keep = async (next: BackupLock) => {
    try {
      setLock((await keepBackupLock(next)).current);
      setDamaged(false);
      go({ kind: "idle" });
      setMessage("lock.activated");
    } catch {
      setMessage("lock.failed");
    }
  };
  const remove = () => confirmDestructive({
    title: t("lock.removeTitle"),
    message: t("lock.removeMessage"),
    cancelLabel: t("common.cancel"),
    confirmLabel: t("lock.remove"),
    onConfirm: () => void removeBackupLock().then((record) => {
      setLock(record.current);
      setDamaged(false);
    }, () => setMessage("lock.failed")),
  });

  return (
    <View testID="backup-lock"><VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("lock.title")}</Text>
      <Text style={[villageStyles.small, { color: lock || damaged ? colors.foreground : colors.muted }]}>{t(damaged ? "lock.damaged" : lock ? "lock.on" : "lock.text")}</Text>
      {step.kind === "form" ? (
        <PasswordForm previous={lock} onReady={(next) => go({ kind: "code", next })} onCancel={() => go({ kind: "idle" })} />
      ) : step.kind === "code" ? (
        <RecoveryCode code={step.next.code!} onDone={() => void keep(step.next)} onCancel={() => go({ kind: "idle" })} />
      ) : step.kind === "seeCode" && lock?.code ? (
        <RecoveryCode code={lock.code} onCancel={() => go({ kind: "idle" })} />
      ) : lock ? (
        <>
          {lock.envelope.hint ? <Text style={[villageStyles.small, { color: colors.foreground }]}>{t("lock.hintIs", { hint: lock.envelope.hint })}</Text> : null}
          <PasswordCheck lock={lock} onChecked={setLock} />
          {lock.code
            ? <VillageButton testID="lock-see-code" secondary icon="vpn-key" label={t("lock.showCode")} onPress={() => requireParent(() => go({ kind: "seeCode" }))} />
            : <Text testID="lock-no-code" style={[villageStyles.small, { color: colors.foreground }]}>{t("lock.noCode")}</Text>}
          <VillageButton testID="lock-change" secondary icon="edit" label={t("lock.change")} onPress={() => requireParent(() => go({ kind: "form" }))} />
          <VillageButton testID="lock-remove" secondary icon="lock-open" label={t("lock.remove")} onPress={() => requireParent(remove)} />
        </>
      ) : (
        <>
          <VillageButton testID="lock-set" secondary icon="lock" label={t("lock.set")} onPress={() => requireParent(() => go({ kind: "form" }))} />
          {damaged ? <VillageButton testID="lock-remove" secondary icon="lock-open" label={t("lock.remove")} onPress={() => requireParent(remove)} /> : null}
        </>
      )}
      {message ? <Text testID="lock-message" accessibilityLiveRegion="polite" style={[villageStyles.small, { color: colors.foreground }]}>{t(message)}</Text> : null}
    </VillageCard></View>
  );
}

function PasswordForm({ previous, onReady, onCancel }: { previous: BackupLock | null; onReady: (lock: BackupLock) => void; onCancel: () => void }) {
  const colors = useColors();
  const { t } = useI18n();
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [hint, setHint] = useState("");
  const [shown, setShown] = useShownPassword();
  const [percent, setPercent] = useState<number | null>(null);
  const [problem, setProblem] = useState<TranslationKey | null>(null);
  const small = [villageStyles.small, { color: colors.muted }];
  const next = async () => {
    const wrong = passwordProblem(password, repeated, hint);
    if (wrong) {
      setProblem(`lock.problem.${wrong}`);
      return;
    }
    setProblem(null);
    setPercent(0);
    try {
      // The code already printed stays good: only the password changes.
      onReady(await createBackupLock(password, hint, Date.now(), previous?.code ?? null, (done) => setPercent(Math.floor(done * 20) * 5)));
    } catch {
      setPercent(null);
      setProblem("lock.failed");
    }
  };
  return (
    <View testID="lock-form" style={styles.stack}>
      {previous ? <Text style={small}>{t("lock.changeNote")}</Text> : null}
      <Text style={small}>{t("lock.passwordTip")}</Text>
      <PasswordField testID="lock-password" label={t("lock.password", { min: MIN_PASSWORD_LENGTH })} value={password} onChange={setPassword} shown={shown} />
      <PasswordField testID="lock-repeat" label={t("lock.repeat")} value={repeated} onChange={setRepeated} shown={shown} />
      <ShowPassword value={shown} onChange={setShown} />
      <Text style={[styles.label, { color: colors.foreground }]}>{t("lock.hint")}</Text>
      <TextInput
        testID="lock-hint"
        accessibilityLabel={t("lock.hint")}
        value={hint}
        onChangeText={setHint}
        maxLength={MAX_HINT_LENGTH}
        style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
      />
      <Text style={small}>{t("lock.hintNote")}</Text>
      {problem ? <Text testID="lock-problem" accessibilityRole="alert" style={[villageStyles.small, { color: colors.error }]}>{t(problem, { min: MIN_PASSWORD_LENGTH })}</Text> : null}
      {percent !== null ? <Text testID="lock-working" style={[villageStyles.small, { color: colors.foreground }]}>{t("lock.working", { percent })}</Text> : null}
      <VillageButton testID="lock-continue" label={t("lock.continue")} disabled={percent !== null} onPress={() => void next()} />
      <VillageButton testID="lock-cancel" secondary label={t("common.cancel")} disabled={percent !== null} onPress={onCancel} />
    </View>
  );
}

/** With `onDone` the password waits for the parent to say that the code is safe. */
function RecoveryCode({ code, onDone, onCancel }: { code: string; onDone?: () => void; onCancel: () => void }) {
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const shown = showCode(code);
  const print = () => {
    setFailed(false);
    void printHtml(recoverySheetHtml(code, formatDate(Date.now(), { day: "numeric", month: "long", year: "numeric" }), t)).catch(() => setFailed(true));
  };
  return (
    <View testID="lock-code-panel" style={styles.stack}>
      <Text accessibilityRole="header" style={[styles.label, { color: colors.foreground }]}>{t("lock.codeTitle")}</Text>
      <DirectionView direction="ltr">
        <Text testID="lock-code" selectable accessibilityLabel={t("lock.codeSpoken", { code: [...code].join(" ") })} style={[styles.code, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}>{shown}</Text>
      </DirectionView>
      <Text style={[villageStyles.small, { color: colors.foreground }]}>{t("lock.codeText")}</Text>
      <VillageButton testID="lock-print" secondary icon="print" label={t("lock.print")} onPress={print} />
      <VillageButton testID="lock-share" secondary icon="share" label={t("lock.share")} onPress={() => void Share.share({ message: t("lock.shareMessage", { code: shown }) }).catch(() => setFailed(true))} />
      {failed ? <Text accessibilityRole="alert" style={[villageStyles.small, { color: colors.error }]}>{t("lock.failed")}</Text> : null}
      {onDone ? (
        <>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.foreground, flex: 1 }]}>{t("lock.saved")}</Text>
            <Switch testID="lock-code-saved" style={{ minHeight: 44, minWidth: 48 }} accessibilityLabel={t("lock.saved")} value={saved} onValueChange={setSaved} />
          </View>
          <VillageButton testID="lock-activate" icon="lock" label={t("lock.activate")} disabled={!saved} onPress={onDone} />
        </>
      ) : null}
      <VillageButton testID="lock-code-close" secondary label={t(onDone ? "common.cancel" : "timePicker.done")} onPress={onCancel} />
    </View>
  );
}

/** Every two months: a password never typed is a password forgotten. */
function PasswordCheck({ lock, onChecked }: { lock: BackupLock; onChecked: (lock: BackupLock | null) => void }) {
  const colors = useColors();
  const { t } = useI18n();
  const [due] = useState(() => passwordCheckDue(lock, Date.now()));
  const [password, setPassword] = useState("");
  const [shown, setShown] = useShownPassword();
  const [percent, setPercent] = useState<number | null>(null);
  const [result, setResult] = useState<TranslationKey | null>(null);
  if (!due) return null;
  if (result === "lock.checkOk") return <Text testID="lock-check-ok" accessibilityLiveRegion="polite" style={[villageStyles.small, { color: colors.success }]}>{t(result)}</Text>;
  const check = async () => {
    setResult(null);
    setPercent(0);
    try {
      const right = await isPasswordOf(lock, password, (done) => setPercent(Math.floor(done * 20) * 5));
      if (right) onChecked((await passwordChecked(Date.now())).current);
      setResult(right ? "lock.checkOk" : "lock.checkWrong");
    } catch {
      setResult("lock.failed");
    } finally {
      setPercent(null);
    }
  };
  return (
    <View testID="lock-check" style={[styles.check, { borderColor: colors.primary }]}>
      <Text style={[styles.label, { color: colors.foreground }]}>{t("lock.checkTitle")}</Text>
      <Text style={[villageStyles.small, { color: colors.foreground }]}>{t("lock.checkText")}</Text>
      <PasswordField testID="lock-check-password" label={t("unlock.password")} value={password} onChange={setPassword} shown={shown} />
      <ShowPassword value={shown} onChange={setShown} />
      {percent !== null ? <Text style={[villageStyles.small, { color: colors.foreground }]}>{t("lock.working", { percent })}</Text> : null}
      {result ? <Text testID="lock-check-wrong" accessibilityRole="alert" style={[villageStyles.small, { color: colors.error }]}>{t(result)}</Text> : null}
      <VillageButton testID="lock-check-try" label={t("lock.check")} disabled={!password.trim() || percent !== null} onPress={() => void check()} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, fontSize: 16 },
  code: { borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 20, lineHeight: 30, fontWeight: "800", textAlign: "center" },
  check: { borderWidth: 2, borderRadius: 16, padding: 12, gap: 8 },
});
