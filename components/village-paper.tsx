import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrushling } from "@/contexts/brushling-context";
import { useCreatureName, useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useVillage } from "@/contexts/village-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { usePaperFacts } from "@/hooks/use-paper-facts";
import { getEvolution, getEvolutionIndex, localizeBrushling } from "@/lib/brushlings";
import { addDays, parseLocalDateKey } from "@/lib/day-progress";
import { canSharePostcard, sharePostcard } from "@/lib/postcard-capture";
import { canSharePdf, printSheet, shareSheet } from "@/lib/print";
import { creaturePicture } from "@/lib/puppet-theatre";
import { speak, stopSpeaking } from "@/lib/speech";
import { PAPER_ADS, PAPER_WEATHER, paperCorners, paperHtml, paperStories, paperWeeks, printedStories } from "@/lib/village-paper";
import { TOUR_CITIES } from "@/lib/world-tour";

/** «Il giornale del villaggio»: the page of the week, to read together or to send to the grandparents. */
export function VillagePaper() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale, formatDate } = useI18n();
  const { extras, ready } = useExtras();
  const village = useVillage();
  const { requireParent } = useParentGate();
  const { selected, stats: { level } } = useBrushling();
  const creature = useCreatureName(selected.id, getEvolution(localizeBrushling(selected, t), level).name);
  const child = useChildName();
  const weeks = paperWeeks(useMinuteClock());
  const [chosen, setChosen] = useState<string | null>(null);
  const week = chosen && weeks.includes(chosen) ? chosen : weeks[0];
  const facts = usePaperFacts(weeks[weeks.length - 1]);
  const stories = paperStories(week, facts);
  const page = useRef<View>(null);
  useFocusEffect(useCallback(() => stopSpeaking, []));
  if (!ready || !village.ready) return null;
  const day = (key: string, options: Intl.DateTimeFormatOptions) => formatDate(parseLocalDateKey(key), options);
  const range = (key: string) => `${day(key, { day: "numeric", month: "short" })} – ${day(addDays(key, 6), { day: "numeric", month: "short" })}`;
  const news = printedStories(stories, {
    child,
    creature,
    collector: t("mousePost.sign"),
    monster: extras.monster?.name || t("square.bossTitle"),
    city: (id) => TOUR_CITIES[locale][id],
    weekday: (key) => day(key, { weekday: "long" }),
  }, t);
  const { weather, ad } = paperCorners(week, PAPER_WEATHER[locale], PAPER_ADS[locale]);
  const name = t("paper.title");
  const editor = t("paper.editor", { creature });
  const html = () => paperHtml(
    { name, week: range(week), editor, stories: news, weatherTitle: t("paper.weather"), weather, adTitle: t("paper.ad"), ad },
    creaturePicture(selected.id, getEvolutionIndex(selected, level)),
    t("print.direction"),
    canSharePdf ? "page" : "pt",
  );
  const aloud = () => speak([name, ...news.flatMap((story) => [story.title, story.text]), t("paper.weather"), weather, t("paper.ad"), ad].join("\n"), locale);
  return (
    <>
      <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("paper.text")}</Text>
      <ChoiceChips<string>
        label={t("paper.which")}
        testIDPrefix="paper-week"
        value={week}
        onChange={(value) => {
          stopSpeaking();
          setChosen(value);
        }}
        options={weeks.map((value) => ({ value, label: range(value) }))}
      />
      <View ref={page} collapsable={false} testID="paper-page" style={styles.page}>
        <Text accessibilityRole="header" style={styles.name}>{name}</Text>
        <View style={styles.line}><Text style={styles.small}>{range(week)}</Text><Text style={styles.small}>{editor}</Text></View>
        {news.map((story, index) => (
          <View key={story.id} testID={`paper-${story.id}`} style={[styles.story, index > 0 && styles.next]}>
            <Text accessibilityRole="header" style={index ? styles.title : styles.headline}>{story.emoji} {story.title}</Text>
            <Text style={styles.text}>{story.text}</Text>
          </View>
        ))}
        {[["weather", t("paper.weather"), weather], ["ad", t("paper.ad"), ad]].map(([id, title, text]) => (
          <View key={id} testID={`paper-${id}`} style={styles.corner}>
            <Text style={styles.cornerTitle}>{title}</Text>
            <Text style={styles.text}>{text}</Text>
          </View>
        ))}
      </View>
      <VillageButton testID="paper-listen" icon="volume-up" label={t("paper.listen")} onPress={aloud} />
      {canSharePostcard ? <VillageButton testID="paper-share" secondary icon="share" label={t("paper.share")} onPress={() => requireParent(() => runAction(sharePostcard(page, name)))} /> : null}
      <VillageButton testID="paper-print" secondary icon="print" label={t("paper.print")} onPress={() => runAction(printSheet(html()))} />
      {canSharePdf ? <VillageButton testID="paper-pdf" secondary icon="picture-as-pdf" label={t("storyBook.pdf")} accessibilityLabel={`${t("storyBook.pdf")}: ${name}`} onPress={() => requireParent(() => runAction(shareSheet(html(), `${t("paper.fileName")}-${week}.pdf`, name)))} /> : null}
      <VillageCard><Text style={[villageStyles.small, { color: colors.muted }]}>{t("paper.note")}</Text></VillageCard>
    </>
  );
}

const styles = StyleSheet.create({
  // Newspaper paper in every theme: it leaves the app as an image.
  page: { backgroundColor: "#FBF7EA", borderRadius: 10, borderWidth: 1, borderColor: "#C9BE9C", padding: 18, gap: 12 },
  name: { color: "#17213A", fontSize: 28, lineHeight: 36, fontWeight: "900", textAlign: "center" },
  line: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6, borderTopWidth: 2, borderBottomWidth: 1, borderColor: "#17213A", paddingVertical: 5 },
  small: { color: "#3E475C", fontSize: 13, lineHeight: 19, fontWeight: "700" },
  story: { gap: 4 },
  next: { borderTopWidth: 1, borderColor: "#C9BE9C", paddingTop: 10 },
  headline: { color: "#17213A", fontSize: 25, lineHeight: 33, fontWeight: "900" },
  title: { color: "#17213A", fontSize: 18, lineHeight: 25, fontWeight: "800" },
  text: { color: "#17213A", fontSize: 16, lineHeight: 24 },
  corner: { borderWidth: 1.5, borderColor: "#17213A", borderRadius: 10, padding: 10, gap: 2, backgroundColor: "#F3ECD6" },
  cornerTitle: { color: "#17213A", fontSize: 14, lineHeight: 20, fontWeight: "800" },
});
