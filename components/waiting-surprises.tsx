import type { Href } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useBrushingMoments } from "@/hooks/use-brushing-moments";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { addDays, localDateKey } from "@/lib/day-progress";
import { visitorsOf } from "@/lib/creature-visits";
import { dayRiddles, RIDDLE_TEXTS } from "@/lib/riddles";
import { cluesEarned } from "@/lib/treasure-hunt";

type HomeLink = (testID: string, icon: "search" | "extension" | "lightbulb" | "waving-hand", text: string, route: Href) => ReactNode;

function useWaiting() {
  const { extras } = useExtras();
  const today = localDateKey(useCurrentDayTimestamp());
  const { hunt } = extras;
  const riddle = dayRiddles(today, useBrushingMoments(addDays(today, -1))).today;
  const moments = useBrushingMoments(hunt?.startedOn ?? today);
  return {
    hunt: hunt && !hunt.foundOn ? hunt : null,
    clue: hunt !== null && !hunt.foundOn && cluesEarned(hunt, moments) > hunt.opened,
    riddle,
    answer: riddle.open && !extras.riddleWins.includes(today),
    guest: visitorsOf(extras.visits, today)[0] ?? null,
    // They belong to the village: hidden with it. A hunt was prepared by a grown-up and stays.
    village: !extras.hiddenFeatures.includes("village"),
  };
}

/** On Today: the clue to open, the question of the day or its answer, and who came to visit. */
export function HomeSurprises({ link }: { link: HomeLink }) {
  const { t, locale } = useI18n();
  const { hunt, clue, riddle, answer, guest, village } = useWaiting();
  return (
    <>
      {hunt ? link("home-hunt", "search", clue ? t("hunt.ready") : `${t("hunt.title")} · ${hunt.opened}/${hunt.clues.length}`, "/(tabs)/treasure-hunt") : null}
      {village && (answer || !riddle.open) ? link("home-riddle", answer ? "lightbulb" : "extension", answer ? t("riddle.ready") : RIDDLE_TEXTS[locale][riddle.id].question, "/(tabs)/day-riddle") : null}
      {village && guest ? link("home-visit", "waving-hand", t("visits.home", { name: guest.name }), "/(tabs)/creature-visits") : null}
    </>
  );
}

/** In the reward of a brushing: what it has just opened. */
export function BrushingOpened({ ink, panel }: { ink: string; panel: string }) {
  const { t } = useI18n();
  const { clue, answer, village } = useWaiting();
  const lines = [...(clue ? [`🔎 ${t("hunt.ready")}`] : []), ...(village && answer ? [`💡 ${t("riddle.ready")}`] : [])];
  if (!lines.length) return null;
  return (
    <View testID="brushing-opened" style={[styles.panel, { backgroundColor: panel }]}>
      {lines.map((line) => <Text key={line} style={[styles.text, { color: ink }]}>{line}</Text>)}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: 16, padding: 12, gap: 4 },
  text: { fontSize: 15, lineHeight: 21, fontWeight: "800" },
});
