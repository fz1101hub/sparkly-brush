import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CelebrationBurst } from "@/components/celebration-burst";
import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrushling } from "@/contexts/brushling-context";
import { useCreatureName, useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useBrushingMoments } from "@/hooks/use-brushing-moments";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { useVoiceLanguages } from "@/hooks/use-voice-languages";
import { getEvolution, getEvolutionIndex, localizeBrushling } from "@/lib/brushlings";
import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { confirmDestructive } from "@/lib/dialogs";
import { canSharePdf, printSheet, shareSheet } from "@/lib/print";
import { creaturePicture } from "@/lib/puppet-theatre";
import { findVoice, speak, stopSpeaking } from "@/lib/speech";
import { passportHtml } from "@/lib/tour-passport";
import { alreadyDone } from "@/lib/treasure-hunt";
import { customOf, flagOf, stopAt, TOUR_CITIES, TOUR_CUSTOM_TEXTS, TOUR_LENGTH, tourOver, type WorldTour as Tour } from "@/lib/world-tour";
import { TOUR_NAMES } from "@/lib/world-tour-names";

/** «Il giro del mondo in 80 spazzolate»: where the creature is, and the passport with its stamps. */
export function WorldTour() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { extras, apply, ready } = useExtras();
  const today = localDateKey(useCurrentDayTimestamp());
  const moments = useBrushingMoments(today);
  if (!ready) return null;
  const { tour } = extras;
  const leave = () => runAction(apply((previous) => ({
    ...previous,
    tour: { round: previous.tour ? previous.tour.round + 1 : 1, startedOn: today, before: alreadyDone(today, moments, previous), moments: [] },
  })));
  if (!tour) {
    return (
      <VillageCard>
        <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("tour.text")}</Text>
        <VillageButton testID="tour-start" icon="flight-takeoff" label={t("tour.start")} onPress={leave} />
      </VillageCard>
    );
  }
  return <Journey key={tour.round} tour={tour} onAgain={leave} />;
}

function Journey({ tour, onAgain }: { tour: Tour; onAgain: () => void }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale, formatDate } = useI18n();
  const { apply } = useExtras();
  const { requireParent } = useParentGate();
  const { selected, stats: { level } } = useBrushling();
  const creature = useCreatureName(selected.id, getEvolution(localizeBrushling(selected, t), level).name);
  const child = useChildName();
  const [chosen, setChosen] = useState<number | null>(null);
  useFocusEffect(useCallback(() => stopSpeaking, []));
  const reached = tour.moments.length;
  const over = tourOver(tour);
  const shown = chosen !== null && chosen < reached ? chosen : reached - 1;
  const cities = TOUR_CITIES[locale];
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const date = (index: number, options: Intl.DateTimeFormatOptions) => formatDate(parseLocalDateKey(tour.moments[index].slice(0, 10)), options);
  const passport = () => passportHtml(
    { title: t("tour.passportOf", { creature }), by: child, count: t("tour.progress", { number: reached, total: TOUR_LENGTH }) },
    tour.moments.map((_, index) => ({ country: stopAt(index).country, city: cities[stopAt(index).id], day: date(index, { day: "numeric", month: "numeric", year: "2-digit" }) })),
    creaturePicture(selected.id, getEvolutionIndex(selected, level)),
    t("print.direction"),
    canSharePdf ? "page" : "pt",
  );
  const stop = () => requireParent(() => confirmDestructive({
    title: t("tour.stop"),
    message: t("tour.stopText"),
    cancelLabel: t("common.cancel"),
    confirmLabel: t("tour.stop"),
    onConfirm: () => runAction(apply((previous) => ({ ...previous, tour: null }))),
  }));
  const again = () => confirmDestructive({
    title: t("tour.again"),
    message: t("tour.againText"),
    cancelLabel: t("common.cancel"),
    confirmLabel: t("tour.again"),
    onConfirm: onAgain,
  });
  return (
    <>
      <CelebrationBurst active={over} />
      <Text testID="tour-progress" style={title}>{t("tour.progress", { number: reached, total: TOUR_LENGTH })}</Text>
      {reached ? <StopCard key={shown} index={shown} when={date(shown, { weekday: "long", day: "numeric", month: "long" })} /> : null}
      <Text testID="tour-next" accessibilityLiveRegion="polite" style={body}>{over ? `🎉 ${t("tour.over", { creature })}` : reached ? t("tour.next") : t("tour.packed", { creature })}</Text>
      {over ? <VillageButton testID="tour-again" icon="flight-takeoff" label={t("tour.again")} onPress={again} /> : null}
      {reached ? (
        <VillageCard>
          <Text accessibilityRole="header" style={title}>{t("tour.passport")}</Text>
          <View style={styles.stamps}>
            {tour.moments.map((moment, index) => {
              const { id, country } = stopAt(index);
              const active = index === shown;
              return (
                <Pressable
                  key={moment}
                  testID="tour-stamp"
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${index + 1}. ${cities[id]}`}
                  onPress={() => {
                    stopSpeaking();
                    setChosen(index);
                  }}
                  style={({ pressed }) => [styles.stamp, { borderColor: active ? colors.primary : colors.border, borderWidth: active ? 3 : 1.5 }, pressed && styles.pressed]}
                >
                  <Text style={styles.flag}>{flagOf(country)}</Text>
                  <Text style={[styles.city, { color: colors.foreground }]}>{cities[id]}</Text>
                </Pressable>
              );
            })}
          </View>
          <VillageButton testID="tour-print" icon="print" label={t("tour.print")} onPress={() => runAction(printSheet(passport()))} />
          {canSharePdf ? <VillageButton testID="tour-pdf" secondary icon="picture-as-pdf" label={t("storyBook.pdf")} accessibilityLabel={`${t("storyBook.pdf")}: ${t("tour.passport")}`} onPress={() => requireParent(() => runAction(shareSheet(passport(), `${t("tour.fileName")}.pdf`, t("tour.print"))))} /> : null}
        </VillageCard>
      ) : null}
      {over ? null : <VillageButton testID="tour-stop" secondary icon="close" label={t("tour.stop")} onPress={stop} />}
    </>
  );
}

function StopCard({ index, when }: { index: number; when: string }) {
  const colors = useColors();
  const { t, locale } = useI18n();
  const languages = useVoiceLanguages();
  const { id, country, language, hello, read, voice } = stopAt(index);
  const tag = voice ? findVoice(languages, voice) : null;
  const custom = customOf(id);
  const city = TOUR_CITIES[locale][id];
  const names = TOUR_NAMES[locale];
  const body = [villageStyles.body, { color: colors.foreground }];
  return (
    <View testID="tour-stop-card"><VillageCard>
      <View style={styles.place}>
        <Text accessible={false} style={styles.big}>{flagOf(country)}</Text>
        <View style={styles.copy}>
          <Text accessibilityRole="header" testID="tour-city" style={[villageStyles.title, { color: colors.foreground }]}>{city}</Text>
          <Text style={[villageStyles.small, { color: colors.muted }]}>{names.countries[country]} · {when}</Text>
        </View>
      </View>
      <Text testID="tour-hello" style={[styles.hello, { color: colors.foreground }]}>👋 {hello}{read ? ` (${read})` : ""}</Text>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("tour.language", { language: names.languages[language] })}</Text>
      {tag ? <VillageButton testID="tour-listen" secondary icon="volume-up" label={t("quiz.listen")} accessibilityLabel={`${t("quiz.listen")}: ${hello}`} onPress={() => speak(hello, tag)} /> : null}
      {custom ? (
        <>
          <Text testID="tour-custom" style={body}>🦷 {TOUR_CUSTOM_TEXTS[locale][custom]}</Text>
          <VillageButton testID="tour-custom-listen" secondary icon="volume-up" label={t("tour.listenCustom")} onPress={() => speak(TOUR_CUSTOM_TEXTS[locale][custom], locale)} />
        </>
      ) : null}
    </VillageCard></View>
  );
}

const styles = StyleSheet.create({
  place: { flexDirection: "row", alignItems: "center", gap: 14 },
  copy: { flex: 1 },
  big: { fontSize: 48, lineHeight: 60 },
  hello: { fontSize: 24, lineHeight: 34, fontWeight: "800" },
  stamps: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  stamp: { width: 96, minHeight: 78, borderRadius: 14, alignItems: "center", justifyContent: "center", padding: 4 },
  flag: { fontSize: 26, lineHeight: 34 },
  city: { fontSize: 12, lineHeight: 16, fontWeight: "700", textAlign: "center" },
  pressed: { opacity: 0.8 },
});
