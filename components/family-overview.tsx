import MaterialIcons, { type IconName } from "@/components/app-icon";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrush } from "@/contexts/brush-context";
import { useFamily } from "@/contexts/family-context";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { getBrushStorage } from "@/lib/brush-storage";
import type { BrushSession } from "@/lib/brush-types";
import { parseLocalDateKey } from "@/lib/day-progress";
import { showMessage } from "@/lib/dialogs";
import { getExtrasStorage, type Extras } from "@/lib/extras";
import { brushSoon, childOverview, WEEK_BRUSHINGS } from "@/lib/family-overview";
import { errorText } from "@/lib/localized-error";
import { weekStart } from "@/lib/weekly";

type Saved = { sessions: BrushSession[]; extras: Extras };

/** Every child on one page, read from what is saved for each: the active child does not change. */
export function FamilyOverview() {
  const colors = useColors();
  const router = useRouter();
  const { t, formatDate } = useI18n();
  const family = useFamily();
  const brush = useBrush();
  const now = useMinuteClock();
  const [saved, setSaved] = useState<Record<string, Saved | "failed">>({});
  const { profiles, active } = family;
  useFocusEffect(useCallback(() => {
    let shown = true;
    for (const { id } of profiles) {
      void Promise.all([getBrushStorage(id).loadSessionsSince(weekStart(Date.now())), getExtrasStorage(id).load()])
        .then(([sessions, extras]): Saved => ({ sessions, extras }), () => "failed" as const)
        .then((value) => {
          if (shown) setSaved((previous) => ({ ...previous, [id]: value }));
        });
    }
    return () => {
      shown = false;
    };
  }, [profiles]));
  const blocked = family.busy || brush.isActive || brush.hasPendingManualSession || brush.isSavingManualSession || brush.manualStartPending;
  const open = (id: string) => {
    if (id === active.id) {
      router.push("/");
      return;
    }
    void family.switchProfile(id).catch((error: unknown) => showMessage(t("familyPicker.title"), errorText(error, t)));
  };
  const line = (testID: string, icon: IconName, text: string, strong = false) => (
    <View testID={testID} style={styles.row}>
      <MaterialIcons accessible={false} name={icon} size={20} color={colors.foreground} />
      <Text style={[villageStyles.body, styles.copy, { color: colors.foreground }, strong && styles.strong]}>{text}</Text>
    </View>
  );
  return (
    <>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("overview.text")}</Text>
      {profiles.map(({ id, name }) => {
        const child = saved[id];
        const view = child && child !== "failed" ? childOverview(child.sessions, child.extras, now) : null;
        const date = (day: string) => formatDate(parseLocalDateKey(day), { weekday: "short", day: "numeric", month: "long" });
        return (
          <View key={id} testID={`overview-${id}`}><VillageCard>
            <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{name}</Text>
            {child === "failed" ? <Text testID={`overview-failed-${id}`} style={[villageStyles.body, { color: colors.foreground }]}>{t("common.actionFailedMessage")}</Text> : null}
            {view ? (
              <>
                {line(`overview-morning-${id}`, view.morning ? "check-circle" : "radio-button-unchecked", t(view.morning ? "overview.morningDone" : "overview.morningMissing"))}
                {line(`overview-evening-${id}`, view.evening ? "check-circle" : "radio-button-unchecked", t(view.evening ? "overview.eveningDone" : "overview.eveningMissing"))}
                {line(`overview-week-${id}`, "date-range", t("overview.week", { done: view.week, total: WEEK_BRUSHINGS }))}
                {view.visit
                  ? line(`overview-visit-${id}`, "event", `${t("overview.visit", { date: date(view.visit.day) })}${view.visit.time ? ` · ${view.visit.time}` : ""}`, view.visit.inDays <= 7)
                  : view.confirmVisit
                    ? line(`overview-visit-${id}`, "event", t("checkup.confirm", { date: date(view.confirmVisit) }), true)
                    : line(`overview-visit-${id}`, "event", t(view.bookVisit ? "overview.bookVisit" : "overview.noVisit"), view.bookVisit)}
                {view.brushDaysLeft === null
                  ? line(`overview-brush-${id}`, "brush", t("overview.brushUnknown"))
                  : line(`overview-brush-${id}`, "brush", view.brushDaysLeft > 0 ? t("overview.brushIn", { count: view.brushDaysLeft }) : t("overview.brushNow"), brushSoon(view))}
              </>
            ) : null}
            <VillageButton
              testID={`overview-open-${id}`}
              secondary
              icon="arrow-forward"
              label={t("overview.open", { name })}
              disabled={blocked && id !== active.id}
              onPress={() => open(id)}
            />
          </VillageCard></View>
        );
      })}
      {blocked ? <Text style={[villageStyles.small, { color: colors.muted }]}>{t("family.switch.error.sessionActive")}</Text> : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  copy: { flex: 1 },
  strong: { fontWeight: "800" },
});
