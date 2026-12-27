import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { BrushlingAvatar } from "@/components/brushling-avatar";
import { CelebrationBurst } from "@/components/celebration-burst";
import { DesignText as Text } from "@/components/design-text";
import { ParentGuard } from "@/components/parent-guard";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrushling } from "@/contexts/brushling-context";
import { useCreatureName, useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { getEvolution } from "@/lib/brushlings";
import { localDateKey } from "@/lib/day-progress";
import { confirmDestructive } from "@/lib/dialogs";
import { HABIT_KINDS, HABIT_STAGES, habitProposal, habitStars, markHabitDay, newHabit, type Habit, type HabitKind, type HabitStage } from "@/lib/habit";

const SHOWN_DAYS = 28;

/** The calendar of the active child; without one, the grown-ups start it here. */
export function HabitCalendar() {
  const { extras, ready } = useExtras();
  if (!ready) return null;
  return extras.habit ? <Calendar habit={extras.habit} /> : <ParentGuard><StartHabit /></ParentGuard>;
}

function StageChips({ value, onChange }: { value: HabitStage; onChange: (stage: HabitStage) => void }) {
  const { t } = useI18n();
  return (
    <ChoiceChips<HabitStage>
      label={t("habit.stageLabel")}
      testIDPrefix="habit-stage"
      value={value}
      onChange={onChange}
      options={HABIT_STAGES.map((stage) => ({ value: stage, label: t(`habit.stage.${stage}`) }))}
    />
  );
}

function StartHabit() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t } = useI18n();
  const { apply } = useExtras();
  const today = localDateKey(useCurrentDayTimestamp());
  const [kind, setKind] = useState<HabitKind>("pacifier");
  const [stage, setStage] = useState<HabitStage>("sleep");
  const label = [villageStyles.body, styles.strong, { color: colors.foreground }];
  return (
    <VillageCard>
      <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("habit.intro")}</Text>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("habit.advice")}</Text>
      <Text style={label}>{t("habit.kindLabel")}</Text>
      <ChoiceChips<HabitKind>
        label={t("habit.kindLabel")}
        testIDPrefix="habit-kind"
        value={kind}
        onChange={setKind}
        options={HABIT_KINDS.map((value) => ({ value, label: t(`habit.kind.${value}`) }))}
      />
      <Text style={label}>{t("habit.stageLabel")}</Text>
      <StageChips value={stage} onChange={setStage} />
      <VillageButton testID="habit-start" icon="star" label={t("habit.start")} onPress={() => runAction(apply((previous) => ({ ...previous, habit: previous.habit ?? newHabit(kind, stage, today) })))} />
    </VillageCard>
  );
}

function Calendar({ habit }: { habit: Habit }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const { extras, apply } = useExtras();
  const { selected, stats } = useBrushling();
  const name = useCreatureName(selected.id, getEvolution(selected, stats.level).name);
  const now = useCurrentDayTimestamp();
  const today = localDateKey(now);
  const [parents, setParents] = useState(false);
  const change = (next: (habit: Habit) => Habit | null) => runAction(apply((previous) => (previous.habit ? { ...previous, habit: next(previous.habit) } : previous)));
  const stars = habitStars(habit);
  const answer = habit.days.find((item) => item.day === today);
  const proposal = habitProposal(habit);
  const body = [villageStyles.body, { color: colors.foreground }];
  // From the first day of the calendar, at most the last four weeks.
  const days = Array.from({ length: SHOWN_DAYS }, (_, index) => {
    const at = new Date(now);
    return localDateKey(new Date(at.getFullYear(), at.getMonth(), at.getDate() - (SHOWN_DAYS - 1 - index), 12).getTime());
  }).filter((day) => day >= habit.startedOn);
  const remove = () => confirmDestructive({
    title: t("habit.removeTitle"),
    message: t("habit.removeMessage"),
    cancelLabel: t("common.cancel"),
    confirmLabel: t("habit.remove"),
    onConfirm: () => change(() => null),
  });
  return (
    <>
      <VillageCard style={styles.center}>
        <CelebrationBurst active={habit.doneOn !== null && !extras.calmMode} />
        <BrushlingAvatar creature={selected} level={stats.level} size={130} framed={false} />
        {habit.doneOn ? (
          <>
            <Text testID="habit-done" accessibilityRole="header" style={[villageStyles.title, styles.centered, { color: colors.foreground }]}>🎉 {t("habit.doneTitle")}</Text>
            <Text style={[body, styles.centered]}>{t("habit.doneText", { name })}</Text>
          </>
        ) : (
          <Text testID="habit-now" style={[body, styles.centered, styles.strong]}>{t(`habit.kind.${habit.kind}`)}: {t(`habit.stage.${habit.stage}`)}</Text>
        )}
        <Text testID="habit-stars" style={[styles.stars, { color: colors.foreground }]}>⭐ {t("habit.stars", { count: stars })}</Text>
      </VillageCard>

      {habit.doneOn ? null : (
        <VillageCard>
          <Text style={[body, styles.strong]}>{t("habit.today")}</Text>
          <View style={villageStyles.row}>
            <VillageButton testID="habit-good" secondary={answer?.star !== true} icon="star" label={t("habit.good")} onPress={() => change((current) => markHabitDay(current, today, true))} />
            <VillageButton testID="habit-hard" secondary icon="favorite" label={t("habit.hard")} onPress={() => change((current) => markHabitDay(current, today, false))} />
          </View>
          {answer ? <Text testID="habit-reply" accessibilityLiveRegion="polite" style={body}>{answer.star ? t("habit.goodReply", { name }) : t("habit.hardReply")}</Text> : null}
          {proposal ? (
            <View testID="habit-proposal" style={[styles.proposal, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}>
              <Text style={[body, styles.strong]}>{proposal === "party" ? t("habit.party") : t("habit.nextStep", { stage: t(`habit.stage.${proposal}`) })}</Text>
              <VillageButton
                testID="habit-go-on"
                icon={proposal === "party" ? "celebration" : "arrow-forward"}
                label={t(proposal === "party" ? "habit.celebrate" : "habit.goNext")}
                onPress={() => change((current) => (proposal === "party" ? { ...current, doneOn: today } : { ...current, stage: proposal }))}
              />
            </View>
          ) : null}
        </VillageCard>
      )}

      <View role="list" style={styles.days}>
        {days.map((day) => {
          const mark = habit.days.find((item) => item.day === day);
          const date = formatDate(new Date(`${day}T12:00:00`), { day: "numeric", month: "long" });
          return (
            <View
              key={day}
              testID={`habit-day-${day}`}
              accessible
              role="listitem"
              accessibilityLabel={t(mark ? (mark.star ? "habit.dayStar" : "habit.dayHard") : "habit.dayNone", { date })}
              style={[styles.day, { borderColor: day === today ? colors.primary : colors.border, backgroundColor: mark?.star ? "#FFF8E1" : colors.surface }]}
            >
              <Text style={styles.mark}>{mark ? (mark.star ? "⭐" : "🤗") : " "}</Text>
              <Text style={[styles.dayNumber, { color: mark?.star ? "#17213A" : colors.foreground }]}>{formatDate(new Date(`${day}T12:00:00`), { day: "numeric" })}</Text>
            </View>
          );
        })}
      </View>

      <VillageButton testID="habit-parents" secondary icon="lock" label={t("habit.parents")} onPress={() => setParents(!parents)} />
      {parents ? (
        <ParentGuard>
          <VillageCard>
            <Text style={[villageStyles.small, { color: colors.muted }]}>{t("habit.advice")}</Text>
            {habit.doneOn ? null : (
              <>
                <Text style={[body, styles.strong]}>{t("habit.changeStage")}</Text>
                <StageChips value={habit.stage} onChange={(stage) => change((current) => ({ ...current, stage }))} />
              </>
            )}
            <VillageButton testID="habit-remove" secondary icon="delete-outline" label={t("habit.remove")} onPress={remove} />
          </VillageCard>
        </ParentGuard>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center" },
  centered: { textAlign: "center" },
  strong: { fontWeight: "800" },
  stars: { fontSize: 26, lineHeight: 34, fontWeight: "900", textAlign: "center" },
  proposal: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 10 },
  days: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  day: { width: 52, minHeight: 60, borderRadius: 14, borderWidth: 1.5, alignItems: "center", justifyContent: "center", paddingVertical: 4 },
  mark: { fontSize: 22, lineHeight: 28 },
  dayNumber: { fontSize: 14, lineHeight: 20, fontWeight: "700" },
});
