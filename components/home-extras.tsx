import MaterialIcons from "@/components/app-icon";
import { useRouter, type Href } from "expo-router";
import type { ComponentProps } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CureToday } from "@/components/cures";
import { DesignText as Text } from "@/components/design-text";
import { HomeMotivation } from "@/components/home-motivation";
import { HomeSurprises } from "@/components/waiting-surprises";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useVillage } from "@/contexts/village-context";
import { useChildName } from "@/hooks/use-child-name";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { isBirthday } from "@/lib/birthday";
import { isBackwardsDay } from "@/lib/brush-modes";
import { courageMedals, newMedals } from "@/lib/courage";
import { localDateKey } from "@/lib/day-progress";
import { daysToVisit, headDaysLeft } from "@/lib/dental-care";
import { checkupSoon, nextCheckup, visitToConfirm } from "@/lib/dental-plan";
import { habitStars } from "@/lib/habit";
import type { TranslationKey } from "@/lib/i18n";
import { extraStepOf } from "@/lib/session-tips";
import { waitingCapsule } from "@/lib/time-capsule";
import { isEssential } from "@/lib/visible-features";
import { usualYear, yearSeason, yearsToTell } from "@/lib/year-recap";

const DENTIST_SHOWN_DAYS = 14;
/** The brushings are enough to know that there is a year to look at. */
const NO_TEETH = { lostTeeth: [], grownTeeth: [] };

/**
 * Under the start button on Today: the surprise extra step of the day (voce 56) and, in the two
 * weeks before it, the countdown to the dentist visit with a link to get ready (voce 32). Also the
 * birthday, the stars of the pacifier calendar, a visit to confirm, a medal for going to the
 * dentist's, a check-up to book, a manual toothbrush three months old, the times of a cure, a time
 * capsule to open, the special brushings, the treasure hunt, the riddle, a visiting creature and, at the turn of the year, the year gone by.
 */
export function HomeExtras({ ink }: { ink: string }) {
  const { t, formatDate } = useI18n();
  const router = useRouter();
  const { extras } = useExtras();
  const today = useCurrentDayTimestamp();
  const todayKey = localDateKey(today);
  const step = extraStepOf(today);
  const done = extras.extraStepDays.includes(todayKey);
  const visitIn = extras.dentistVisit ? daysToVisit(extras.dentistVisit.day, today) : null;
  const newBrush = extras.manualBrushOn !== null && headDaysLeft(extras.manualBrushOn, today) <= 0;
  const checkup = checkupSoon(nextCheckup(extras, todayKey), todayKey);
  const { habit } = extras;
  const { lostTeeth } = useVillage().state;
  const capsule = waitingCapsule(extras.capsules, lostTeeth, extras.birthday, todayKey) !== null;
  const surprise = isBackwardsDay(todayKey) && !extras.backwardsOff && !extras.calmMode;
  const medal = newMedals(courageMedals(extras.dentalRecords, todayKey), extras.courageSeen).length > 0;
  // «Oggi visita dal dentista! · 16:30»
  const visitText = visitIn === null ? "" : `${visitIn === 0 ? t("dentist.homeToday") : t("dentist.homeCard", { count: visitIn })}${visitIn <= 1 && extras.dentistVisit?.time ? ` · ${extras.dentistVisit.time}` : ""}`;
  const name = useChildName();
  const link = (testID: string, icon: ComponentProps<typeof MaterialIcons>["name"], text: string, route: Href) => (
    <Pressable testID={testID} accessibilityRole="button" onPress={() => router.push(route)} style={[styles.row, styles.button]}>
      <MaterialIcons accessible={false} name={icon} size={20} color={ink} />
      <Text style={[styles.text, { color: ink, fontWeight: "800" }]}>{text}</Text>
    </Pressable>
  );
  return (
    <View style={styles.stack}>
      {isBirthday(extras.birthday, todayKey) ? link("home-birthday", "cake", name ? t("birthday.home", { name }) : t("birthday.doneShort"), "/(tabs)/birthday") : null}
      <View testID="home-extra-step" style={styles.row}>
        <MaterialIcons accessible={false} name={done ? "check-circle" : "auto-awesome"} size={20} color={ink} />
        <Text style={[styles.text, { color: ink }]}>
          {t("extraStep.title")}: {t(`extraStep.step.${step}` as TranslationKey)}
        </Text>
      </View>
      <CureToday ink={ink} />
      {isEssential(extras.hiddenFeatures) ? null : link("home-brush-modes", surprise ? "celebration" : "record-voice-over", surprise ? t("backwards.home") : t("modes.title"), "/(tabs)/brush-modes")}
      <HomeSurprises link={link} />
      {capsule ? link("home-capsule", "mark-email-unread", t("capsule.home"), "/(tabs)/time-capsule") : null}
      {visitIn !== null && visitIn <= DENTIST_SHOWN_DAYS ? (
        <Pressable
          testID="home-dentist"
          accessibilityRole="button"
          accessibilityLabel={`${visitText} ${t("dentist.prepare")}`}
          onPress={() => router.push("/(tabs)/dentist-visit")}
          style={[styles.row, styles.button]}
        >
          <MaterialIcons accessible={false} name="event" size={20} color={ink} />
          <Text style={[styles.text, { color: ink, fontWeight: "800" }]}>
            {visitText} · {t("dentist.prepare")}
          </Text>
        </Pressable>
      ) : null}
      {extras.dentistVisit && visitToConfirm(extras.dentistVisit, todayKey)
        ? link("home-visit-confirm", "event", t("checkup.confirm", { date: formatDate(new Date(`${extras.dentistVisit.day}T12:00:00`), { day: "numeric", month: "long" }) }), "/(tabs)/parent")
        : null}
      {medal ? link("home-courage", "military-tech", t("courage.home"), "/(tabs)/courage") : null}
      {checkup ? link("home-checkup", "event", t("checkup.home"), "/(tabs)/parent") : null}
      {newBrush ? link("home-manual-brush", "brush", t("manualBrush.home"), "/(tabs)/settings?group=brushing") : null}
      {habit && !habit.doneOn ? link("home-habit", "star", t("habit.home", { count: habitStars(habit) }), "/(tabs)/habit") : null}
      {yearSeason(todayKey) && yearsToTell(extras, NO_TEETH, todayKey).includes(usualYear(todayKey)) ? link("home-year", "celebration", t("year.title"), "/(tabs)/year") : null}
      <HomeMotivation ink={ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 4, alignItems: "center" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingHorizontal: 8 },
  button: { minHeight: 44 },
  text: { fontFamily: "BrushlingsBody", fontSize: 14, lineHeight: 20, flexShrink: 1, textAlign: "center" },
});
