import MaterialIcons from "@/components/app-icon";
import { useRouter, type Href } from "expo-router";
import { Pressable, StyleSheet } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { useBrush } from "@/contexts/brush-context";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useIsRtl } from "@/contexts/locale-look-context";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { discoveryOfDay } from "@/lib/milestones";
import { seasonAt, seasonEnd } from "@/lib/seasons";
import { speak } from "@/lib/speech";
import { inWeek, isSummaryTime, weekStart } from "@/lib/weekly";
import { forgottenZone } from "@/lib/handle-zones";
import { onHoliday } from "@/lib/bedtime";
import { isDiscoveryShown } from "@/lib/visible-features";
import { isEvening, localDateKey } from "@/lib/day-progress";

/**
 * Under the start button on Today: the discovery of the day during the guided first week
 * (voce 18) and the season with its special stickers (voce 15). The youngest hear it read aloud
 * when they tap it (voce 41).
 */
export function HomeMotivation({ ink }: { ink: string }) {
  const { t, formatDate, locale } = useI18n();
  const rtl = useIsRtl();
  const router = useRouter();
  const { extras, ready } = useExtras();
  const { history, demoMode } = useBrush();
  const today = useCurrentDayTimestamp();
  const now = useMinuteClock();
  if (!ready) return null;
  // The zone that got less time yesterday (voce 11, experimental): only the day after.
  const yesterday = localDateKey(new Date(new Date(today).getFullYear(), new Date(today).getMonth(), new Date(today).getDate() - 1, 12).getTime());
  const forgotten = extras.handleZones && extras.zoneSeconds?.day === yesterday ? forgottenZone(extras.zoneSeconds.seconds) : null;
  const summary = isSummaryTime(now) && !demoMode
    ? history.filter((session) => session.completed && inWeek(session, weekStart(now))).length
    : null;
  const discoveryToday = extras.discoveryStart ? discoveryOfDay(extras.discoveryStart, today) : null;
  const discovery = discoveryToday && isDiscoveryShown(discoveryToday.id, extras.hiddenFeatures) ? discoveryToday : null;
  // The season only adds stickers to the album.
  const season = extras.hiddenFeatures.includes("album") ? null : seasonAt(today);
  const little = extras.ageGroup === "under3" || extras.ageGroup === "3to6";
  const discoveryText = discovery ? `${t("discovery.title")}: ${t(`discovery.${discovery.id}`)}` : "";
  const seasonText = season
    ? t("season.banner", { season: t(`season.${season}`), date: formatDate(seasonEnd(season, today), { day: "numeric", month: "long" }) })
    : "";
  return (
    <>
      {discovery ? (
        <Pressable
          testID="home-discovery"
          accessibilityRole="button"
          accessibilityLabel={`${discoveryText}. ${t("discovery.open")}`}
          onPress={() => {
            if (little) speak(discoveryText, locale);
            router.push(discovery.route as Href);
          }}
          style={styles.row}
        >
          <MaterialIcons accessible={false} name="explore" size={20} color={ink} />
          <Text style={[styles.text, { color: ink, fontWeight: "800" }]}>{discoveryText}</Text>
        </Pressable>
      ) : null}
      {extras.calmMode ? (
        <Text testID="calm-schedule" accessibilityLabel={`${t("schedule.title")}: ${t(isEvening(now) ? "schedule.evening" : "schedule.morning")}`} style={[styles.schedule, { color: ink }]}>
          {(isEvening(now) ? ["🌙", "😁", "💦", "😴"] : ["😁", "💦", "🥣"]).join(rtl ? " ← " : " → ")}
        </Text>
      ) : null}
      {forgotten !== null ? (
        <Text testID="home-forgotten-zone" style={[styles.text, { color: ink }]}>😁 {t("zones.forgotten", { zone: t(ZONE_KEYS[forgotten]) })}</Text>
      ) : null}
      {onHoliday(extras.vacationUntil, localDateKey(today)) ? (
        <Text testID="home-holiday" style={[styles.text, { color: ink, fontWeight: "800" }]}>🏖️ {t("holiday.home")}</Text>
      ) : null}
      {summary !== null ? (
        <Text testID="home-summary" style={[styles.text, { color: ink, fontWeight: "800" }]}>
          {t("summary.home", { done: summary, total: 14 })}
        </Text>
      ) : null}
      {season ? (
        <Pressable
          testID="home-season"
          accessibilityRole="button"
          accessibilityLabel={seasonText}
          onPress={() => {
            if (little) speak(seasonText, locale);
            router.push("/(tabs)/album");
          }}
          style={styles.row}
        >
          <Text accessible={false} style={styles.emoji}>{season === "halloween" ? "🎃" : season === "christmas" ? "🎄" : "☀️"}</Text>
          <Text style={[styles.text, { color: ink }]}>{seasonText}</Text>
        </Pressable>
      ) : null}
    </>
  );
}

const ZONE_KEYS = ["timer.zone.upperRight", "timer.zone.upperLeft", "timer.zone.lowerLeft", "timer.zone.lowerRight"] as const;

const styles = StyleSheet.create({
  row: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingHorizontal: 8 },
  text: { fontFamily: "BrushlingsBody", fontSize: 14, lineHeight: 20, flexShrink: 1, textAlign: "center" },
  emoji: { fontSize: 18, lineHeight: 22 },
  schedule: { fontSize: 26, lineHeight: 34, textAlign: "center" },
});
