import { useState } from "react";
import { StyleSheet, TextInput } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { ToothMap, type ToothMark } from "@/components/tooth-map";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useI18n } from "@/contexts/locale-context";
import { useVillage } from "@/contexts/village-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { isCalendarDay, localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { usualAge } from "@/lib/learning/tooth-ages";
import { TOOTH_NAMES, teethFor, type Dentition, type Tooth } from "@/lib/learning/tooth-names";
import { withGrownTooth, withLostTooth, withoutGrownTooth, withoutLostTooth } from "@/lib/village";

const TEETH = { primary: teethFor("primary"), permanent: teethFor("permanent") };

/**
 * The two maps of the mouse's house: the baby teeth that fell out and the adult teeth that came
 * through, each with its day. They go in the report for the dentist.
 */
export function TeethDiary() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale, formatDate } = useI18n();
  const village = useVillage();
  const today = localDateKey(useCurrentDayTimestamp());
  const [map, setMap] = useState<Dentition>("primary");
  const [selected, setSelected] = useState<Tooth | null>(null);
  const [thanks, setThanks] = useState<"mouse.thanks" | "teeth.welcome" | null>(null);
  const [day, setDay] = useState("");
  const [wrongDay, setWrongDay] = useState(false);
  const baby = map === "primary";
  const { lostTeeth, grownTeeth } = village.state;
  const recorded: readonly { id: string; day: string | null }[] = baby ? lostTeeth : grownTeeth;
  const marks: Record<string, ToothMark> = Object.fromEntries(recorded.map((tooth) => [tooth.id, baby ? "lost" as const : "grown" as const]));
  if (selected) marks[selected.id] ??= "selected";
  const known = selected ? recorded.find((tooth) => tooth.id === selected.id) : undefined;
  const dayText = (key: string) => formatDate(parseLocalDateKey(key), { day: "numeric", month: "long", year: "numeric" });
  // A baby tooth's place is taken by the adult tooth in the same position (molars by premolars).
  const next = baby && selected ? TEETH.permanent.find((tooth) => tooth.id === selected.id) : undefined;
  const nextGrown = next ? grownTeeth.find((tooth) => tooth.id === next.id) : undefined;
  const age = selected && !baby ? usualAge(selected) : next ? usualAge(next) : null;

  const record = (toothDay: string | null) => {
    if (!selected) return;
    setWrongDay(false);
    runAction(village
      .apply((state) => (baby ? withLostTooth(state, selected.id, toothDay ?? today) : withGrownTooth(state, selected.id, toothDay)))
      .then(() => {
        setDay("");
        setThanks(baby ? "mouse.thanks" : "teeth.welcome");
      }));
  };

  return (
    <>
      <ChoiceChips<Dentition>
        label={t("teeth.mapLabel")}
        testIDPrefix="teeth-map"
        value={map}
        onChange={(value) => {
          setMap(value);
          setSelected(null);
          setThanks(null);
          setWrongDay(false);
        }}
        options={[
          { value: "primary", label: t("teeth.baby") },
          { value: "permanent", label: t("teeth.grown") },
        ]}
      />
      <Text testID={baby ? "mouse-count" : "teeth-grown-count"} style={[villageStyles.title, { color: colors.foreground }]}>
        {baby ? t("mouse.count", { count: lostTeeth.length }) : t("teeth.grownCount", { count: grownTeeth.length })}
      </Text>
      <ToothMap
        dentition={map}
        colored
        marks={marks}
        onPress={(tooth) => {
          setSelected(tooth);
          setThanks(null);
          setWrongDay(false);
        }}
      />
      {selected ? (
        <VillageCard>
          <Text testID="teeth-selected" accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>
            {t("toothMap.toothLabel", {
              name: TOOTH_NAMES[locale][selected.type],
              arch: t(selected.arch === "upper" ? "toothMap.upper" : "toothMap.lower"),
              side: t(selected.side === "right" ? "toothMap.right" : "toothMap.left"),
            })}
          </Text>
          {known ? (
            <Text testID={baby ? "mouse-lost-on" : "teeth-grown-on"} style={[villageStyles.body, { color: colors.foreground }]}>
              {baby
                ? t("mouse.lostOn", { date: dayText(known.day ?? today) })
                : known.day ? t("teeth.grownOn", { date: dayText(known.day) }) : t("teeth.grownBefore")}
            </Text>
          ) : null}
          {baby && next && known && nextGrown ? (
            <Text testID="teeth-next" style={[villageStyles.small, { color: colors.foreground }]}>{t("teeth.nextGrown")}</Text>
          ) : age && (known ? baby : !baby) ? (
            <Text testID="teeth-next" style={[villageStyles.small, { color: colors.foreground }]}>
              {baby && next
                ? t("teeth.next", { name: TOOTH_NAMES[locale][next.type], from: age.from, to: age.to })
                : t("teeth.usualAge", { from: age.from, to: age.to })}
            </Text>
          ) : null}
          {known ? (
            <VillageButton
              secondary
              testID={baby ? "mouse-undo" : "teeth-undo"}
              icon="undo"
              label={t(baby ? "mouse.undo" : "teeth.undo")}
              onPress={() => {
                setThanks(null);
                runAction(village.apply((state) => (baby ? withoutLostTooth(state, selected.id) : withoutGrownTooth(state, selected.id))));
              }}
            />
          ) : (
            <>
              <VillageButton
                testID={baby ? "mouse-record" : "teeth-record"}
                icon="celebration"
                label={t(baby ? "mouse.record" : "teeth.record")}
                onPress={() => record(today)}
              />
              {baby ? null : (
                <VillageButton testID="teeth-record-before" secondary icon="history" label={t("teeth.recordBefore")} onPress={() => record(null)} />
              )}
            </>
          )}
          <Text style={[villageStyles.small, { color: colors.foreground }]}>{t("teeth.otherDay")}</Text>
          <TextInput
            testID="teeth-day"
            accessibilityLabel={t("teeth.otherDay")}
            value={day}
            onChangeText={setDay}
            placeholder={today}
            placeholderTextColor={colors.muted}
            maxLength={10}
            keyboardType="numbers-and-punctuation"
            style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
          />
          {wrongDay ? (
            <Text testID="teeth-day-error" accessibilityRole="alert" style={[villageStyles.small, { color: colors.error }]}>{t("booklet.invalidDay")}</Text>
          ) : null}
          <VillageButton
            testID="teeth-day-save"
            secondary
            icon="event"
            label={t("teeth.saveDay")}
            disabled={!day.trim()}
            onPress={() => {
              const clean = day.trim();
              if (isCalendarDay(clean) && clean <= localDateKey(Date.now())) record(clean);
              else setWrongDay(true);
            }}
          />
        </VillageCard>
      ) : (
        <Text style={[villageStyles.small, { color: colors.muted }]}>{t("mouse.hint")}</Text>
      )}
      {thanks ? (
        <VillageCard>
          <Text testID={thanks === "mouse.thanks" ? "mouse-thanks" : "teeth-welcome"} accessibilityRole="alert" style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>
            {t(thanks)}
          </Text>
        </VillageCard>
      ) : null}
      {recorded.length ? (
        <VillageCard>
          <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>
            {t(baby ? "mouse.listTitle" : "teeth.listTitle")}
          </Text>
          {[...recorded]
            .sort((first, second) => (second.day ?? "").localeCompare(first.day ?? ""))
            .map((entry) => {
              const tooth = TEETH[map].find((item) => item.id === entry.id);
              if (!tooth) return null;
              return (
                <Text key={tooth.id} style={[villageStyles.body, { color: colors.foreground }]}>
                  {t("mouse.listItem", {
                    date: entry.day ? dayText(entry.day) : t("teeth.noDay"),
                    name: TOOTH_NAMES[locale][tooth.type],
                    arch: t(tooth.arch === "upper" ? "toothMap.upper" : "toothMap.lower"),
                    side: t(tooth.side === "right" ? "toothMap.right" : "toothMap.left"),
                  })}
                </Text>
              );
            })}
        </VillageCard>
      ) : null}
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("teeth.note")}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, fontSize: 16 },
});
