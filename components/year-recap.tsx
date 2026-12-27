import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrushling } from "@/contexts/brushling-context";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useVillage } from "@/contexts/village-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { albumView } from "@/lib/album";
import { CREATURE_EMOJI } from "@/lib/avatar";
import { localDateKey } from "@/lib/day-progress";
import { canSharePostcard, sharePostcard } from "@/lib/postcard-capture";
import { canSharePdf, printHtml, sharePdf } from "@/lib/print";
import { recapLines, usualYear, yearRecap, yearRecapHtml, yearsToTell } from "@/lib/year-recap";

/** «Il vostro anno di sorrisi»: to look at together, to print or to send to the grandparents. */
export function YearRecap() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { extras, ready } = useExtras();
  const village = useVillage();
  const { selectedId, stats } = useBrushling();
  const name = useChildName();
  const today = localDateKey(useCurrentDayTimestamp());
  const [chosen, setChosen] = useState<number | null>(null);
  const card = useRef<View>(null);
  if (!ready || !village.ready) return null;
  const years = yearsToTell(extras, village.state, today);
  if (!years.length) return <VillageCard><Text testID="year-empty" style={[villageStyles.body, { color: colors.foreground }]}>{t("year.empty")}</Text></VillageCard>;
  const usual = years.includes(usualYear(today)) ? usualYear(today) : years[0];
  const year = chosen !== null && years.includes(chosen) ? chosen : usual;
  const stickers = year === usual && !extras.hiddenFeatures.includes("album")
    ? albumView(stats.completedSessions, extras.album, extras.bossWins.length, extras.birthday !== null).ownedCount
    : null;
  const month = (key: string) => {
    const [y, m] = key.split("-").map(Number);
    return formatDate(new Date(y, m - 1, 15), { month: "long" });
  };
  const lines = recapLines(yearRecap(extras, village.state, year, today), stickers, t, month);
  const headline = name ? t("year.headline", { name, year: String(year) }) : `${t("year.title")} · ${year}`;
  const html = () => yearRecapHtml(headline, lines, t("year.thanks"), t("print.direction"));
  return (
    <>
      {years.length > 1 ? (
        <ChoiceChips<number> label={t("year.choose")} testIDPrefix="year" value={year} onChange={setChosen} options={years.map((value) => ({ value, label: String(value) }))} />
      ) : null}
      <View ref={card} collapsable={false} testID="year-card" style={styles.card}>
        <Text accessible={false} style={styles.emoji}>{CREATURE_EMOJI[selectedId]} ✨</Text>
        <Text accessibilityRole="header" testID="year-headline" style={styles.title}>{headline}</Text>
        {lines.map((line) => (
          <View key={line.id} testID={`year-${line.id}`} style={styles.line}>
            <Text accessible={false} style={styles.lineEmoji}>{line.emoji}</Text>
            <Text style={styles.text}>{line.text}</Text>
          </View>
        ))}
        <Text style={[styles.text, styles.thanks]}>{t("year.thanks")}</Text>
      </View>
      {canSharePostcard ? (
        <VillageButton testID="year-share" icon="share" label={t("year.share")} onPress={() => runAction(sharePostcard(card, t("year.title")))} />
      ) : null}
      <VillageButton testID="year-print" secondary icon="print" label={t("year.print")} onPress={() => runAction(printHtml(html()))} />
      {canSharePdf ? (
        <VillageButton testID="year-pdf" secondary icon="picture-as-pdf" label={t("year.pdf")} onPress={() => runAction(sharePdf(html(), `${t("year.fileName")}-${year}.pdf`, t("year.title")))} />
      ) : null}
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("year.note")}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  // The same light card in every theme, like the grandparents' postcard: it leaves the app.
  card: { borderWidth: 3, borderColor: "#E8BE38", backgroundColor: "#FFF9E3", borderRadius: 26, padding: 20, gap: 12 },
  emoji: { fontSize: 44, lineHeight: 56, textAlign: "center" },
  title: { color: "#17213A", fontSize: 24, lineHeight: 32, fontWeight: "900", textAlign: "center" },
  line: { flexDirection: "row", alignItems: "center", gap: 12 },
  lineEmoji: { fontSize: 26, lineHeight: 34 },
  text: { color: "#17213A", fontSize: 17, lineHeight: 25, flexShrink: 1 },
  thanks: { textAlign: "center", fontWeight: "800" },
});
