import MaterialIcons from "@/components/app-icon";
import { useRouter, type Href } from "expo-router";
import type { ComponentProps } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { EnergyPill, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBraces } from "@/contexts/braces-context";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useVillage } from "@/contexts/village-context";
import { useColors } from "@/hooks/use-colors";
import type { TranslationKey } from "@/lib/i18n";
import { QUIZ_QUESTIONS } from "@/lib/learning/quiz-content";
import { WAKE_TIME } from "@/lib/village";
import { isBuildingShown } from "@/lib/visible-features";

type Building = {
  id: string;
  icon: ComponentProps<typeof MaterialIcons>["name"];
  title: TranslationKey;
  text: string;
  actions: readonly { label: string; route: Href; testID: string }[];
};

/**
 * «Il villaggio del Brushling», at the top of the World tab: the activities away from the two
 * minutes of brushing. Quiz and tooth-name games cost energy that only brushing earns.
 */
export function VillageSection() {
  const colors = useColors();
  const router = useRouter();
  const { t } = useI18n();
  const { state, asleep } = useVillage();
  const braces = useBraces();
  const { hiddenFeatures } = useExtras().extras;
  const villageShown = !hiddenFeatures.includes("village");
  const cards = QUIZ_QUESTIONS.filter((question) => state.cards.includes(question.id)).length;
  const buildings = ([
    {
      id: "school",
      icon: "school",
      title: "village.school.title",
      text: t("village.school.text"),
      actions: [
        { label: t("village.school.quiz"), route: "/(tabs)/quiz", testID: "village-quiz" },
        { label: t("village.school.teeth"), route: "/(tabs)/tooth-names", testID: "village-tooth-names" },
        { label: t("licence.title"), route: "/(tabs)/licence", testID: "village-licence" },
        { label: t("tantrum.title"), route: "/(tabs)/tantrum", testID: "village-tantrum" },
        { label: t("riddle.title"), route: "/(tabs)/day-riddle", testID: "village-riddle" },
      ],
    },
    {
      id: "dentist",
      icon: "medical-services",
      title: "village.dentist.title",
      text: t(braces.active ? "village.dentist.textBraces" : "village.dentist.text"),
      actions: [
        { label: t("village.dentist.visit"), route: "/(tabs)/dentist-visit", testID: "village-visit" },
        { label: t("plush.title"), route: "/(tabs)/plush-dentist", testID: "village-plush" },
        { label: t("village.dentist.braces"), route: "/(tabs)/braces", testID: "village-braces" },
        { label: t("firstAid.title"), route: "/(tabs)/first-aid", testID: "village-first-aid" },
      ],
    },
    {
      id: "garden",
      icon: "local-florist",
      title: "village.garden.title",
      text: t("village.garden.text"),
      actions: [{ label: t("village.garden.open"), route: "/(tabs)/garden", testID: "village-garden" }],
    },
    {
      id: "lab",
      icon: "science",
      title: "village.lab.title",
      text: t("village.lab.text", { count: state.bubbles.length }),
      actions: [{ label: t("village.lab.open"), route: "/(tabs)/bubble-lab", testID: "village-lab" }],
    },
    {
      id: "square",
      icon: "fort",
      title: "village.square.title",
      text: t("village.square.text"),
      actions: [
        { label: t("village.square.open"), route: "/(tabs)/square", testID: "village-square" },
        { label: t("hunt.title"), route: "/(tabs)/treasure-hunt", testID: "village-hunt" },
        { label: t("visits.title"), route: "/(tabs)/creature-visits", testID: "village-visits" },
        { label: t("tour.title"), route: "/(tabs)/world-tour", testID: "village-tour" },
        { label: t("moon.title"), route: "/(tabs)/moon-trip", testID: "village-moon" },
      ],
    },
    {
      id: "library",
      icon: "local-library",
      title: "village.library.title",
      text: t("village.library.text"),
      actions: [
        { label: t("village.library.open"), route: "/(tabs)/library", testID: "village-library" },
        { label: t("theatre.title"), route: "/(tabs)/puppet-theatre", testID: "village-theatre" },
        { label: t("comic.title"), route: "/(tabs)/comics", testID: "village-comics" },
        { label: t("paper.title"), route: "/(tabs)/village-paper", testID: "village-paper" },
      ],
    },
    {
      id: "mouse",
      icon: "cottage",
      title: "village.mouse.title",
      text: t("village.mouse.text", { count: state.lostTeeth.length }),
      actions: [
        { label: t("village.mouse.open"), route: "/(tabs)/tooth-mouse", testID: "village-mouse" },
        { label: t("capsule.title"), route: "/(tabs)/time-capsule", testID: "village-capsule" },
      ],
    },
    {
      id: "museum",
      icon: "museum",
      title: "village.museum.title",
      text: t("village.museum.text", { count: cards, total: QUIZ_QUESTIONS.length }),
      actions: [{ label: t("village.museum.open"), route: "/(tabs)/museum", testID: "village-museum" }],
    },
    {
      id: "market",
      icon: "storefront",
      title: "village.market.title",
      text: t("village.market.text"),
      actions: [{ label: t("village.market.open"), route: "/(tabs)/habitat", testID: "village-market" }],
    },
  ] satisfies Building[]).filter((building) => isBuildingShown(building.id, hiddenFeatures));
  return (
    <View testID="village-section" style={styles.section}>
      {villageShown ? (
        <>
          <Text accessibilityRole="header" style={[styles.heading, { color: colors.foreground }]}>{t("village.title")}</Text>
          <Text style={[villageStyles.small, { color: colors.muted }]}>{t("village.intro")}</Text>
          <EnergyPill />
        </>
      ) : null}
      {asleep && villageShown ? (
        <View testID="village-sleeping" style={[styles.night, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}>
          <MaterialIcons accessible={false} name="nights-stay" size={24} color={colors.foreground} />
          <Text style={[villageStyles.small, styles.copy, { color: colors.foreground }]}>{t("village.asleep.banner", { time: WAKE_TIME })}</Text>
        </View>
      ) : null}
      {buildings.map((building) => (
        <VillageCard key={building.id}>
          <View style={villageStyles.row}>
            <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
              <MaterialIcons accessible={false} name={building.icon} size={26} color={colors.foreground} />
            </View>
            <View style={styles.copy}>
              <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t(building.title)}</Text>
              <Text style={[villageStyles.small, { color: colors.muted }]}>{building.text}</Text>
            </View>
          </View>
          <View style={villageStyles.row}>
            {building.actions.map((action) => (
              <View key={action.testID} style={styles.action}>
                <VillageButton testID={action.testID} label={action.label} onPress={() => router.push(action.route)} />
              </View>
            ))}
          </View>
        </VillageCard>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  heading: { fontSize: 24, lineHeight: 31, fontWeight: "900" },
  icon: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  copy: { flex: 1, minWidth: 160 },
  action: { flexGrow: 1, flexBasis: 140 },
  night: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 18, padding: 12 },
});
