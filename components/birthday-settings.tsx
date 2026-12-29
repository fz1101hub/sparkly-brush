import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { BIRTHDAY_YEAR } from "@/lib/birthday";

const two = (value: number) => String(value).padStart(2, "0");

/** Month and day of the child's birthday, chosen by tapping: the year is not asked. */
export function BirthdaySettings() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { extras, apply, ready } = useExtras();
  const [changing, setChanging] = useState(false);
  const [month, setMonth] = useState(0);
  if (!ready) return null;
  const { birthday } = extras;
  const save = (next: string | null) => runAction(apply((previous) => ({ ...previous, birthday: next })).then(() => setChanging(false)));
  const label = [styles.label, { color: colors.foreground }];
  return (
    <View testID="birthday-settings"><VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("birthday.title")}</Text>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("birthday.text")}</Text>
      {birthday && !changing ? (
        <>
          <Text testID="birthday-set" style={label}>🎂 {formatDate(new Date(`${BIRTHDAY_YEAR}-${birthday}T12:00:00`), { day: "numeric", month: "long" })}</Text>
          <View style={villageStyles.row}>
            <VillageButton
              testID="birthday-change"
              secondary
              icon="edit"
              label={t("familyQuiz.change")}
              accessibilityLabel={`${t("familyQuiz.change")}: ${t("birthday.title")}`}
              onPress={() => {
                setMonth(Number(birthday.slice(0, 2)));
                setChanging(true);
              }}
            />
            <VillageButton testID="birthday-remove" secondary icon="delete-outline" label={t("homeVoices.remove")} accessibilityLabel={`${t("homeVoices.remove")}: ${t("birthday.title")}`} onPress={() => save(null)} />
          </View>
        </>
      ) : (
        <>
          <Text style={label}>{t("birthday.month")}</Text>
          <ChoiceChips<number>
            label={t("birthday.month")}
            testIDPrefix="birthday-month"
            value={month}
            onChange={setMonth}
            options={Array.from({ length: 12 }, (_, index) => ({ value: index + 1, label: formatDate(new Date(BIRTHDAY_YEAR, index, 15), { month: "long" }) }))}
          />
          {month ? (
            <>
              <Text style={label}>{t("birthday.day")}</Text>
              <ChoiceChips<number>
                label={t("birthday.day")}
                testIDPrefix="birthday-day"
                value={birthday && Number(birthday.slice(0, 2)) === month ? Number(birthday.slice(3)) : 0}
                onChange={(day) => save(`${two(month)}-${two(day)}`)}
                options={Array.from({ length: new Date(BIRTHDAY_YEAR, month, 0).getDate() }, (_, index) => ({ value: index + 1, label: formatDate(new Date(BIRTHDAY_YEAR, month - 1, index + 1), { day: "numeric" }) }))}
              />
            </>
          ) : null}
          {changing ? <VillageButton testID="birthday-cancel" secondary label={t("common.cancel")} onPress={() => setChanging(false)} /> : null}
        </>
      )}
    </VillageCard></View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 15, lineHeight: 22, fontWeight: "700" },
});
