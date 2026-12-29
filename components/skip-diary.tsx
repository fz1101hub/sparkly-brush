import { useRouter, type Href } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useBrushingMoments } from "@/hooks/use-brushing-moments";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { dayDifference, localDateKey, parseLocalDateKey } from "@/lib/day-progress";
import { confirmDestructive } from "@/lib/dialogs";
import type { TranslationKey } from "@/lib/i18n";
import { REASON_EMOJI, reasonOf, SKIP_DAYS, SKIP_REASONS, skipOver, skippedBrushings, skipSettled, skipSummary, withReason, type SkipDiary, type SkippedBrushing, type SkipReason } from "@/lib/skip-diary";

/** Where each remedy leads; the ones without a place of their own are only advice. */
const REMEDY_LINKS: Partial<Record<SkipReason, { label: TranslationKey; route: Href }>> = {
  tired: { label: "settingsGroups.reminders", route: "/(tabs)/settings?group=reminders" },
  rush: { label: "settingsGroups.reminders", route: "/(tabs)/settings?group=reminders" },
  play: { label: "modes.title", route: "/(tabs)/brush-modes" },
  hurts: { label: "discomfort.title", route: "/(tabs)/dental-booklet" },
  away: { label: "holiday.title", route: "/(tabs)/settings?group=brushing" },
};

/** The latest ones first: these are the ones still remembered. */
const SHOWN = 8;

/** «Stasera no»: two weeks of reasons, then the one that comes back most and one thing to try. */
export function SkipDiaryCard() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { extras, apply, ready } = useExtras();
  const today = localDateKey(useCurrentDayTimestamp());
  if (!ready) return null;
  const { skipDiary } = extras;
  const start = () => runAction(apply((previous) => ({ ...previous, skipDiary: { start: today, reasons: [] } })));
  if (skipDiary) return <Diary key={skipDiary.start} diary={skipDiary} today={today} onAgain={start} />;
  return (
    <>
      <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("skip.text")}</Text>
      <VillageButton testID="skip-start" icon="play-arrow" label={t("skip.start")} onPress={start} />
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("skip.note")}</Text>
    </>
  );
}

function Diary({ diary, today, onAgain }: { diary: SkipDiary; today: string; onAgain: () => void }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const router = useRouter();
  const { t, formatDate } = useI18n();
  const { extras, apply } = useExtras();
  const moments = useBrushingMoments(diary.start);
  const hour = new Date(useMinuteClock()).getHours();
  const skipped = skippedBrushings(diary, moments, extras.protectedDays, today, hour);
  const [all, setAll] = useState(false);
  const over = skipOver(diary, today);
  const { counts, main } = skipSummary(diary, skipped);
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  const name = ({ day, moment }: SkippedBrushing) => `${formatDate(parseLocalDateKey(day), { weekday: "long", day: "numeric", month: "long" })} · ${t(`skip.${moment}`)}`;
  const choose = (brushing: SkippedBrushing, reason: SkipReason) => runAction(apply((previous) => (
    previous.skipDiary?.start === diary.start ? { ...previous, skipDiary: withReason(previous.skipDiary, brushing, reason) } : previous
  )));
  const close = () => confirmDestructive({
    title: t("skip.close"),
    message: t("skip.closeText"),
    cancelLabel: t("common.cancel"),
    confirmLabel: t("common.delete"),
    onConfirm: () => runAction(apply((previous) => ({ ...previous, skipDiary: null }))),
  });
  const link = main ? REMEDY_LINKS[main] : undefined;
  return (
    <>
      <Text testID="skip-progress" style={title}>{over ? t("skip.over") : t("snacks.day", { day: dayDifference(diary.start, today) + 1, total: SKIP_DAYS })}</Text>
      {over ? (
        <View testID="skip-result"><VillageCard>
          {counts.map(({ reason, count }) => <Text key={reason} testID={`skip-count-${reason}`} style={body}>{REASON_EMOJI[reason]} {t(`skip.reason.${reason}`)} · {count}</Text>)}
          {main ? (
            <>
              <Text accessibilityRole="header" style={title}>💡 {t("skip.try")}</Text>
              <Text testID="skip-remedy" style={body}>{t(`skip.remedy.${main}`)}</Text>
              {link ? <VillageButton testID="skip-remedy-open" icon="arrow-forward" label={t(link.label)} onPress={() => router.push(link.route)} /> : null}
            </>
          ) : <Text testID="skip-no-pattern" style={body}>{skipped.length || skipSettled(diary, today) ? t("skip.noPattern") : `🎉 ${t("skip.none")}`}</Text>}
        </VillageCard></View>
      ) : null}
      {skipped.length ? <Text style={body}>{t("skip.ask")}</Text> : over ? null : <VillageCard><Text testID="skip-empty" style={body}>{t("skip.empty")}</Text></VillageCard>}
      {(all ? skipped : skipped.slice(0, SHOWN)).map((brushing) => (
        <View key={`${brushing.day} ${brushing.moment}`} testID={`skipped-${brushing.day}-${brushing.moment}`}><VillageCard>
          <Text accessibilityRole="header" style={[body, styles.strong]}>{name(brushing)}</Text>
          <ChoiceChips<SkipReason | "">
            label={name(brushing)}
            testIDPrefix={`skip-${brushing.day}-${brushing.moment}`}
            value={reasonOf(diary, brushing) ?? ""}
            onChange={(reason) => (reason ? choose(brushing, reason) : undefined)}
            options={SKIP_REASONS.map((value) => ({ value, label: `${REASON_EMOJI[value]} ${t(`skip.reason.${value}`)}` }))}
          />
        </VillageCard></View>
      ))}
      {!all && skipped.length > SHOWN ? <VillageButton testID="skip-older" secondary icon="expand-more" label={t("skip.older")} onPress={() => setAll(true)} /> : null}
      {over ? <VillageButton testID="skip-again" icon="replay" label={t("skip.again")} onPress={onAgain} /> : null}
      <VillageButton testID="skip-close" secondary icon="delete-outline" label={t("skip.close")} onPress={close} />
      <Text style={small}>{t("skip.note")}</Text>
    </>
  );
}

const styles = StyleSheet.create({ strong: { fontWeight: "800" } });
