import type { Href } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useBrushingMoments } from "@/hooks/use-brushing-moments";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { useFamilyRecord } from "@/hooks/use-family-record";
import { usePaperFacts } from "@/hooks/use-paper-facts";
import { INSTRUMENT_EMOJI, newInstrument } from "@/lib/brush-band";
import { addDays, localDateKey, routineSlot } from "@/lib/day-progress";
import { visitorsOf } from "@/lib/creature-visits";
import { kmOf, moonTripRecord } from "@/lib/moon-trip";
import { dayRiddles, RIDDLE_TEXTS } from "@/lib/riddles";
import { reasonOf, skipJustOver, skipOver, skippedBrushings } from "@/lib/skip-diary";
import { cluesEarned } from "@/lib/treasure-hunt";
import { paperIsNew, paperStories, paperWeeks } from "@/lib/village-paper";
import { flagOf, stopAt, TOUR_CITIES, TOUR_LENGTH, tourOver } from "@/lib/world-tour";

type HomeLink = (testID: string, icon: "search" | "extension" | "lightbulb" | "waving-hand" | "flight" | "newspaper" | "nights-stay" | "rocket-launch", text: string, route: Href) => ReactNode;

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

/** On Today while the two weeks of «Stasera no» last: a reason to write down, and then what comes back most. */
function SkipLink({ link }: { link: HomeLink }) {
  const { t } = useI18n();
  const { skipDiary, protectedDays } = useExtras().extras;
  const today = localDateKey(useCurrentDayTimestamp());
  const moments = useBrushingMoments(skipDiary?.start ?? today);
  const hour = new Date(useMinuteClock()).getHours();
  if (!skipDiary) return null;
  const waiting = !skipOver(skipDiary, today) && skippedBrushings(skipDiary, moments, protectedDays, today, hour).some((brushing) => !reasonOf(skipDiary, brushing));
  if (!waiting && !skipJustOver(skipDiary, today)) return null;
  return <>{link("home-skip", "nights-stay", `${t("skip.title")} · ${t(waiting ? "skip.homeAsk" : "skip.homeOver")}`, "/(tabs)/skip-diary")}</>;
}

/** On Sunday evening and on Monday, when the week has something to tell. */
function PaperLink({ link }: { link: HomeLink }) {
  const { t } = useI18n();
  const now = useMinuteClock();
  const week = paperWeeks(now)[0];
  const facts = usePaperFacts(week);
  if (!paperIsNew(now) || !paperStories(week, facts).length) return null;
  return <>{link("home-paper", "newspaper", t("paper.home"), "/(tabs)/village-paper")}</>;
}

/** On Today while the rocket flies, and the day it lands. */
function MoonLink({ link }: { link: HomeLink }) {
  const { t, formatNumber } = useI18n();
  const today = localDateKey(useCurrentDayTimestamp());
  const trip = useFamilyRecord(moonTripRecord)?.trip;
  if (!trip || (trip.landedOn && trip.landedOn !== today)) return null;
  return <>{link("home-moon", "rocket-launch", `${t("moon.short")} · ${trip.landedOn ? t("moon.landed") : t("moon.at", { km: formatNumber(kmOf(trip)) })}`, "/(tabs)/moon-trip")}</>;
}

/** On Today: the clue to open, the question of the day or its answer, who came to visit, where the journey is, the paper just out. */
export function HomeSurprises({ link }: { link: HomeLink }) {
  const { t, locale } = useI18n();
  const { hunt, clue, riddle, answer, guest, village } = useWaiting();
  const { tour } = useExtras().extras;
  const reached = tour?.moments.length ?? 0;
  const place = reached ? `${flagOf(stopAt(reached - 1).country)} ${TOUR_CITIES[locale][stopAt(reached - 1).id]} · ` : "";
  return (
    <>
      <SkipLink link={link} />
      {village ? <PaperLink link={link} /> : null}
      {hunt ? link("home-hunt", "search", clue ? t("hunt.ready") : `${t("hunt.title")} · ${hunt.opened}/${hunt.clues.length}`, "/(tabs)/treasure-hunt") : null}
      {village && (answer || !riddle.open) ? link("home-riddle", answer ? "lightbulb" : "extension", answer ? t("riddle.ready") : RIDDLE_TEXTS[locale][riddle.id].question, "/(tabs)/day-riddle") : null}
      {village && guest ? link("home-visit", "waving-hand", t("visits.home", { name: guest.name }), "/(tabs)/creature-visits") : null}
      {village && tour && !tourOver(tour) ? link("home-tour", "flight", `${t("tour.short")} · ${place}${reached}/${TOUR_LENGTH}`, "/(tabs)/world-tour") : null}
      {village ? <MoonLink link={link} /> : null}
    </>
  );
}

/** In the reward of a brushing: what it has just opened. */
export function BrushingOpened({ ink, panel }: { ink: string; panel: string }) {
  const { t, locale, formatNumber } = useI18n();
  const { clue, answer, village } = useWaiting();
  const moon = useFamilyRecord(moonTripRecord);
  const { tour, band } = useExtras().extras;
  const now = useMinuteClock();
  const moment = `${localDateKey(now)} ${routineSlot(now)}`;
  const reached = village && tour?.moments[tour.moments.length - 1] === moment ? stopAt(tour.moments.length - 1) : null;
  const joined = band.since !== null && band.plays[band.plays.length - 1] === moment ? newInstrument(band.plays.length) : null;
  // The minutes just brushed are already on the rocket: its crew counted something today.
  const rocket = village && moon?.trip?.crews[0].seconds && moon.trip.crews[0].updatedOn === moment.slice(0, 10) && (moon.trip.landedOn ?? moment).slice(0, 10) === moment.slice(0, 10) ? moon.trip : null;
  const lines = [
    ...(clue ? [`🔎 ${t("hunt.ready")}`] : []),
    ...(village && answer ? [`💡 ${t("riddle.ready")}`] : []),
    ...(reached ? [`${flagOf(reached.country)} ${t("tour.arrived", { city: TOUR_CITIES[locale][reached.id] })} «${reached.hello}»`] : []),
    ...(rocket ? [rocket.landedOn ? `🌕 ${t("moon.landed")}` : `🚀 ${t("moon.reward", { km: formatNumber(kmOf(rocket)) })}`] : []),
    ...(joined ? [`${INSTRUMENT_EMOJI[joined]} ${t("band.joined", { instrument: t(`band.instrument.${joined}`) })}`] : []),
  ];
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
