import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { DateField } from "@/components/date-time-field";
import { DesignText as Text } from "@/components/design-text";
import { NumberedSteps } from "@/components/numbered-steps";
import { ToothMap } from "@/components/tooth-map";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useVillage } from "@/contexts/village-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { newNoteId } from "@/lib/dental-notes";
import { fdiNumber, toothFromFdi, type Dentition } from "@/lib/learning/tooth-names";
import { comparePlaque, nextPlaqueTest } from "@/lib/plaque";
import { placeLabel } from "@/lib/tooth-label";

const STEPS = 6;

/** The disclosing tablets: how to use them, the coloured teeth on the map, the test before next to this one. */
export function PlaqueTests() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale, formatDate } = useI18n();
  const { extras, apply, ready } = useExtras();
  const { dentition } = useVillage().state;
  const today = localDateKey(useCurrentDayTimestamp());
  const [map, setMap] = useState<Dentition>(dentition);
  const [teeth, setTeeth] = useState<number[]>([]);
  const [day, setDay] = useState<string | null>(null);
  if (!ready) return null;
  const tests = extras.plaqueTests;
  const compared = comparePlaque(tests);
  const next = nextPlaqueTest(tests);
  const date = (key: string) => formatDate(parseLocalDateKey(key), { day: "numeric", month: "long", year: "numeric" });
  const marks = Object.fromEntries(teeth.flatMap((number) => {
    const found = toothFromFdi(number)!;
    return found.dentition === map ? [[found.tooth.id, "stained" as const]] : [];
  }));
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  return (
    <>
      <Text style={body}>{t("plaque.text")}</Text>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("plaque.how")}</Text>
        <NumberedSteps testID="plaque-steps" steps={Array.from({ length: STEPS }, (_, index) => t(`plaque.step.${(index + 1) as 1 | 2 | 3 | 4 | 5 | 6}`))} />
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("plaque.mark")}</Text>
        <ChoiceChips<Dentition>
          label={t("teeth.mapLabel")}
          testIDPrefix="plaque-map"
          value={map}
          onChange={setMap}
          options={[{ value: "primary", label: t("teeth.baby") }, { value: "permanent", label: t("toothNames.permanent") }]}
        />
        <Text style={small}>{t("plaque.markHint")}</Text>
        <ToothMap
          dentition={map}
          colored={false}
          marks={marks}
          onPress={(tooth) => {
            const number = fdiNumber(tooth, map);
            setTeeth((previous) => (previous.includes(number) ? previous.filter((item) => item !== number) : [...previous, number]));
          }}
        />
        <Text testID="plaque-count" accessibilityLiveRegion="polite" style={[body, styles.strong]}>{t("plaque.count", { count: teeth.length })}</Text>
        <DateField testID="plaque-day" label={t("plaque.day")} value={day ?? today} max={today} onChange={setDay} />
        <VillageButton
          testID="plaque-save"
          icon="check"
          label={t("plaque.save")}
          onPress={() => runAction(apply((previous) => ({ ...previous, plaqueTests: [...previous.plaqueTests, { id: newNoteId(), day: day ?? today, teeth }] })).then(() => {
            setTeeth([]);
            setDay(null);
          }))}
        />
      </VillageCard>
      {tests.length ? (
        <VillageCard>
          <Text accessibilityRole="header" style={title}>{t("plaque.results")}</Text>
          {compared ? (
            <Text testID="plaque-compare" style={[body, styles.strong]}>{t("plaque.compare", { before: compared.before, now: compared.now })}</Text>
          ) : null}
          {compared?.again.length ? (
            <Text testID="plaque-again" style={body}>{t("plaque.again", { teeth: compared.again.map((tooth) => placeLabel(tooth, locale, t)).join("; ") })}</Text>
          ) : null}
          {next ? <Text testID="plaque-next" style={body}>{t("plaque.next", { date: date(next) })}</Text> : null}
          {[...tests].reverse().map((test) => (
            <View key={test.id} style={styles.row}>
              <Text testID="plaque-test" style={[body, styles.copy]}>{date(test.day)}: {t("plaque.count", { count: test.teeth.length })}</Text>
              <VillageButton
                testID={`plaque-remove-${test.id}`}
                secondary
                icon="delete-outline"
                label={t("common.delete")}
                accessibilityLabel={`${t("common.delete")}: ${date(test.day)}`}
                onPress={() => runAction(apply((previous) => ({ ...previous, plaqueTests: previous.plaqueTests.filter((item) => item.id !== test.id) })))}
              />
            </View>
          ))}
        </VillageCard>
      ) : null}
      <Text style={small}>{t("plaque.note")}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: "800" },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10 },
  copy: { flex: 1, minWidth: 160 },
});
