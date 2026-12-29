import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey } from "@/lib/day-progress";
import { GROWTH_WINDOW_DAYS, growthProposal, growthWaitDay } from "@/lib/session-growth";
import { sessionLengthKey } from "@/lib/session-tips";

/** Parent area: after two regular weeks the app proposes the next session length; the parent decides. */
export function SessionGrowthCard() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { extras, apply, ready } = useExtras();
  const today = useCurrentDayTimestamp();
  const proposal = ready ? growthProposal(extras, today) : null;
  if (!proposal) return null;
  return (
    <View testID="session-growth" style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.foreground }]}>{t("growth.title")}</Text>
      <Text style={[styles.text, { color: colors.foreground }]}>
        {t("growth.text", {
          days: proposal.days,
          total: GROWTH_WINDOW_DAYS,
          from: t(sessionLengthKey(proposal.from)),
          to: t(sessionLengthKey(proposal.to)),
        })}
      </Text>
      <VillageButton
        testID="session-growth-accept"
        icon="trending-up"
        label={t("growth.accept", { to: t(sessionLengthKey(proposal.to)) })}
        onPress={() => runAction(apply((previous) => ({
          ...previous,
          sessionSeconds: proposal.to,
          sessionSecondsSince: localDateKey(Date.now()),
          growthWaitUntil: null,
        })))}
      />
      <VillageButton
        testID="session-growth-later"
        secondary
        label={t("growth.later")}
        onPress={() => runAction(apply((previous) => ({ ...previous, growthWaitUntil: growthWaitDay(Date.now()) })))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1.5, borderRadius: 22, padding: 18, gap: 12 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: "800" },
  text: { fontSize: 15, lineHeight: 22 },
});
