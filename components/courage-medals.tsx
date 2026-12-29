import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrushling } from "@/contexts/brushling-context";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { CREATURE_EMOJI } from "@/lib/avatar";
import { courageMedals, newMedals } from "@/lib/courage";
import { localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { printHtml } from "@/lib/print";
import { certificateHtml } from "@/lib/reports";

/** The medals for the days at the dentist's, the newest first. The parents' notes stay in the booklet. */
export function CourageMedals() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const router = useRouter();
  const { t, formatDate } = useI18n();
  const { extras, apply, ready } = useExtras();
  const { selectedId } = useBrushling();
  const name = useChildName();
  const today = localDateKey(useCurrentDayTimestamp());
  const medals = courageMedals(extras.dentalRecords, today);
  const fresh = newMedals(medals, extras.courageSeen);
  const date = (day: string) => formatDate(parseLocalDateKey(day), { day: "numeric", month: "long", year: "numeric" });
  const body = [villageStyles.body, { color: colors.foreground }];
  if (!ready) return null;
  return (
    <>
      {fresh.length ? (
        <View testID="courage-new" style={styles.fresh}>
          <Text accessible={false} style={styles.big}>🏅</Text>
          <Text accessibilityRole="header" style={[villageStyles.title, styles.dark, styles.center]}>{name ? t("courage.new", { name }) : t("courage.newAlone")}</Text>
          <Text style={[villageStyles.body, styles.dark, styles.center]}>{t("courage.why")}</Text>
          <Text style={[villageStyles.body, styles.dark, styles.center]}>{t("courage.tell")}</Text>
          <VillageButton
            testID="courage-thanks"
            icon="celebration"
            label={t("courage.thanks")}
            onPress={() => runAction(apply((previous) => ({ ...previous, courageSeen: [...previous.courageSeen, ...fresh] })))}
          />
        </View>
      ) : null}
      <VillageCard>
        {medals.length ? <Text testID="courage-count" accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("courage.count", { count: medals.length })}</Text> : null}
        {medals.length ? [...medals].reverse().map((day) => (
          <Text key={day} testID={`courage-${day}`} style={body}>🏅 {date(day)}</Text>
        )) : <Text testID="courage-empty" style={body}>{t("courage.empty")}</Text>}
        {medals.length ? (
          <VillageButton
            testID="courage-print"
            secondary
            icon="print"
            label={t("courage.print")}
            onPress={() => runAction(printHtml(certificateHtml("courage", name, `🏅 ${CREATURE_EMOJI[selectedId]}`, date(medals[medals.length - 1]), t)))}
          />
        ) : null}
        <VillageButton testID="courage-treatments" secondary icon="help-outline" label={t("treatment.title")} onPress={() => router.push("/(tabs)/treatments")} />
      </VillageCard>
    </>
  );
}

const styles = StyleSheet.create({
  // Gold in every theme, with its own dark text.
  fresh: { borderWidth: 2, borderColor: "#E8BE38", backgroundColor: "#FFF4C9", borderRadius: 22, padding: 18, gap: 10, alignItems: "center" },
  big: { fontSize: 72, lineHeight: 86 },
  dark: { color: "#17213A" },
  center: { textAlign: "center" },
});
