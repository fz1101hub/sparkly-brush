import MaterialIcons from "@/components/app-icon";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DateField } from "@/components/date-time-field";
import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useOptionalFamily } from "@/contexts/family-context-value";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey } from "@/lib/day-progress";
import { newNoteId } from "@/lib/dental-notes";
import { expensesCsv, MAX_EXPENSE_NOTE, MAX_EXPENSES, parseAmount, yearTotals } from "@/lib/dental-plan";
import { confirmDestructive } from "@/lib/dialogs";
import { getExtrasStorage } from "@/lib/extras";
import { phoneCurrency } from "@/lib/phone-region";
import { shareTextFile } from "@/lib/print";

/** What was paid at the dentist's, added up by year of payment. No tax rules: they differ by country. */
export function DentalExpenses() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate, formatNumber } = useI18n();
  const { extras, apply } = useExtras();
  const family = useOptionalFamily();
  const today = localDateKey(useCurrentDayTimestamp());
  const [amount, setAmount] = useState("");
  const [chosenDay, setDay] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [chosenCurrency, setCurrency] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [saving, setSaving] = useState(false);
  const { dentalExpenses } = extras;
  const full = dentalExpenses.length >= MAX_EXPENSES;
  // The one of the last expense: the phone only guesses it, and on holiday it changes.
  const currency = chosenCurrency ?? dentalExpenses.at(-1)?.currency ?? phoneCurrency();
  const money = (cents: number, code: string) => formatNumber(cents / 100, { style: "currency", currency: code });
  const add = () => {
    const cents = parseAmount(amount, currency);
    setInvalid(cents === null);
    if (cents === null) return;
    setSaving(true);
    const expense = { id: newNoteId(), day: chosenDay ?? today, cents, currency, note };
    runAction(apply((previous) => ({ ...previous, dentalExpenses: [...previous.dentalExpenses, expense] })).then(() => {
      setAmount("");
      setNote("");
      setDay(null);
      setCurrency(null);
    }).finally(() => setSaving(false)));
  };
  const share = async () => {
    const children = family?.profiles ?? [];
    const others = children.filter((child) => child.id !== family?.active.id);
    const rows = [
      ...dentalExpenses.map((expense) => ({ ...expense, child: family?.active.name ?? "" })),
      ...(await Promise.all(others.map(async (child) => (
        (await getExtrasStorage(child.id).load()).dentalExpenses.map((expense) => ({ ...expense, child: child.name }))
      )))).flat(),
    ];
    const header = [t("expenses.csvDay"), t("expenses.csvChild"), t("expenses.csvAmount"), t("expenses.csvCurrency"), t("expenses.csvNote")];
    await shareTextFile(expensesCsv(rows, header), `${t("expenses.csvFile")}-${today}.csv`, "text/csv", t("expenses.title"));
  };
  const input = [styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }];
  return (
    <View testID="dental-expenses"><VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("expenses.title")}</Text>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("expenses.text")}</Text>
      {full ? <Text style={[villageStyles.small, { color: colors.foreground }]}>{t("expenses.full", { max: MAX_EXPENSES })}</Text> : (
        <>
          <Text style={[styles.label, { color: colors.foreground }]}>{t("expenses.amount")}</Text>
          <TextInput
            testID="expense-amount"
            accessibilityLabel={t("expenses.amount")}
            value={amount}
            onChangeText={(text) => {
              setAmount(text);
              setInvalid(false);
            }}
            placeholder={t("expenses.amountPlaceholder")}
            placeholderTextColor={colors.muted}
            keyboardType="decimal-pad"
            maxLength={16}
            style={input}
          />
          {invalid ? <Text testID="expense-invalid" accessibilityRole="alert" style={[villageStyles.small, { color: colors.error }]}>{t("expenses.invalid")}</Text> : null}
          <Text style={[styles.label, { color: colors.foreground }]}>{t("expenses.csvCurrency")}</Text>
          <TextInput
            code
            testID="expense-currency"
            accessibilityLabel={t("expenses.csvCurrency")}
            value={currency}
            onChangeText={(text) => setCurrency(text.toUpperCase().replace(/[^A-Z]/g, ""))}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={3}
            style={[input, styles.currency]}
          />
          <Text style={[styles.label, { color: colors.foreground }]}>{t("expenses.day")}</Text>
          <DateField testID="expense-day" label={t("expenses.day")} value={chosenDay ?? today} max={today} onChange={setDay} />
          <Text style={[styles.label, { color: colors.foreground }]}>{t("expenses.note")}</Text>
          <TextInput
            testID="expense-note"
            accessibilityLabel={t("expenses.note")}
            value={note}
            onChangeText={setNote}
            placeholder={t("expenses.notePlaceholder")}
            placeholderTextColor={colors.muted}
            maxLength={MAX_EXPENSE_NOTE}
            style={input}
          />
          <VillageButton testID="expense-add" icon="add" label={t("expenses.add")} disabled={saving || !amount.trim() || currency.length !== 3} onPress={add} />
        </>
      )}
      {yearTotals(dentalExpenses).map(({ year, currency: code, cents }) => (
        <Text key={`${year}-${code}`} testID={`expense-total-${year}-${code}`} style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>
          {t("expenses.total", { year, amount: money(cents, code) })}
        </Text>
      ))}
      {dentalExpenses.length ? [...dentalExpenses].reverse().map((expense) => {
        const line = `${money(expense.cents, expense.currency)} · ${formatDate(new Date(`${expense.day}T12:00:00`), { day: "numeric", month: "long", year: "numeric" })}`;
        return (
          <View key={expense.id} testID={`expense-${expense.id}`} style={[styles.row, { borderColor: colors.border }]}>
            <View style={styles.copy}>
              <Text style={[villageStyles.body, { color: colors.foreground }]}>{line}</Text>
              {expense.note ? <Text style={[villageStyles.small, { color: colors.muted }]}>{expense.note}</Text> : null}
            </View>
            <Pressable
              testID="expense-remove"
              accessibilityRole="button"
              accessibilityLabel={`${t("expenses.remove")}: ${line}`}
              onPress={() => confirmDestructive({
                title: t("expenses.removeTitle"),
                message: line,
                cancelLabel: t("common.cancel"),
                confirmLabel: t("expenses.remove"),
                onConfirm: () => runAction(apply((previous) => ({ ...previous, dentalExpenses: previous.dentalExpenses.filter((item) => item.id !== expense.id) }))),
              })}
              style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
            >
              <MaterialIcons accessible={false} name="delete-outline" size={22} color="#B33A55" />
            </Pressable>
          </View>
        );
      }) : <Text testID="expenses-empty" style={[villageStyles.small, { color: colors.muted }]}>{t("expenses.empty")}</Text>}
      <VillageButton testID="expenses-csv" secondary icon="table-chart" label={t("expenses.csv")} onPress={() => runAction(share())} />
    </VillageCard></View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, fontSize: 16 },
  currency: { width: 96 },
  row: { flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, paddingTop: 8 },
  copy: { flex: 1 },
  remove: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.7 },
});
