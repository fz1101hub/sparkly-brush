import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import { TextInput } from "@/components/app-text-input";
import { DesignText as Text } from "@/components/design-text";
import { SiblingsTogether } from "@/components/siblings-together";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useGrownUps } from "@/contexts/grown-ups-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { localDateKey } from "@/lib/day-progress";
import { confirmDestructive } from "@/lib/dialogs";
import { MAX_PROFILE_NAME_LENGTH } from "@/lib/family-profiles";
import { companionOf, grownUpChallenge, historyOf, MAX_GROWN_UPS, streakOf, withGrownUp, withoutGrownUp } from "@/lib/grown-ups";
import { challengeProgress, CHALLENGE_TARGETS, inWeek, weekStart } from "@/lib/weekly";

const SHOWN_SESSIONS = 8;

/** The grown-ups' own page: who they are, their timer, their week and their latest brushings. */
export function GrownUpsCenter() {
  const colors = useColors();
  const { t, formatDate } = useI18n();
  const runAction = useAsyncAction();
  const { data, apply, ready } = useGrownUps();
  const today = useCurrentDayTimestamp();
  const [name, setName] = useState("");
  const [refused, setRefused] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
  const person = data.people.find((item) => item.id === shown) ?? data.people[0];
  const history = person ? historyOf(data, person.id) : [];
  const start = weekStart(today);
  const week = history.filter((session) => inWeek(session, start));
  const challenge = grownUpChallenge(start);
  const target = CHALLENGE_TARGETS[challenge];

  const add = () => {
    if (!withGrownUp(data, name, Date.now())) {
      setRefused(true);
      return;
    }
    setRefused(false);
    runAction(apply((previous) => withGrownUp(previous, name, Date.now()) ?? previous).then(() => setName("")));
  };

  return (
    <>
      <VillageCard>
        <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("grownUps.intro")}</Text>
      </VillageCard>
      {data.people.length ? (
        <VillageCard>
          <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("grownUps.timerTitle")}</Text>
          <SiblingsTogether grownUpsOnly />
        </VillageCard>
      ) : null}
      {person ? (
        <VillageCard>
          {data.people.length > 1 ? (
            <ChoiceChips
              label={t("grownUps.choose")}
              testIDPrefix="grown-up"
              value={person.id}
              onChange={setShown}
              options={data.people.map((item) => ({ value: item.id, label: item.name }))}
            />
          ) : null}
          <Text testID="grown-up-name" accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{person.name}</Text>
          <Text testID="grown-up-week" style={[villageStyles.body, { color: colors.foreground }]}>
            {t("grownUps.week", { count: week.length, days: new Set(week.map((session) => localDateKey(session.startedAt))).size })}
          </Text>
          <Text testID="grown-up-streak" style={[villageStyles.body, { color: colors.foreground }]}>
            {t("grownUps.streak", { count: streakOf(history, today) })}
          </Text>
          <Text testID="grown-up-challenge" style={[villageStyles.body, { color: colors.foreground }]}>
            {t("grownUps.challenge", {
              text: t(`challenge.${challenge}`, { target }),
              progress: challengeProgress(challenge, history, [], start),
              target,
            })}
          </Text>
          <Text accessibilityRole="header" style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>{t("grownUps.historyTitle")}</Text>
          {history.length ? history.slice(0, SHOWN_SESSIONS).map((session) => (
            <Text key={session.id} style={[villageStyles.small, { color: colors.foreground }]}>
              {t("grownUps.historyItem", {
                date: formatDate(session.startedAt, { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }),
                seconds: session.durationSeconds,
              })}
            </Text>
          )) : <Text testID="grown-up-empty" style={[villageStyles.small, { color: colors.muted }]}>{t("grownUps.empty")}</Text>}
          <VillageButton
            testID="grown-up-remove"
            secondary
            icon="person-remove"
            label={t("grownUps.remove", { name: person.name })}
            onPress={() => confirmDestructive({
              title: t("grownUps.removeTitle", { name: person.name }),
              message: t("grownUps.removeMessage"),
              cancelLabel: t("common.cancel"),
              confirmLabel: t("grownUps.remove", { name: person.name }),
              onConfirm: () => runAction(apply((previous) => withoutGrownUp(previous, person.id))),
            })}
          />
        </VillageCard>
      ) : null}
      <VillageCard>
        <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("grownUps.addTitle")}</Text>
        {data.people.length < MAX_GROWN_UPS ? (
          <>
            <TextInput
              testID="grown-up-input"
              accessibilityLabel={t("grownUps.name")}
              placeholder={t("grownUps.name")}
              placeholderTextColor={colors.muted}
              value={name}
              maxLength={MAX_PROFILE_NAME_LENGTH}
              onChangeText={setName}
              style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.background }]}
            />
            {refused ? (
              <Text testID="grown-up-refused" accessibilityRole="alert" style={[villageStyles.small, { color: colors.error }]}>{t("grownUps.refused")}</Text>
            ) : null}
            <VillageButton testID="grown-up-add" icon="person-add" label={t("grownUps.add")} disabled={!ready || !name.trim()} onPress={add} />
          </>
        ) : (
          <Text testID="grown-up-full" style={[villageStyles.body, { color: colors.foreground }]}>{t("grownUps.full", { max: MAX_GROWN_UPS })}</Text>
        )}
      </VillageCard>
      {data.people.length ? (
        <VillageCard>
          <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("grownUps.togetherTitle")}</Text>
          <Text style={[villageStyles.small, { color: colors.foreground }]}>{t("grownUps.companionText")}</Text>
          {data.people.length > 1 ? (
            <ChoiceChips
              label={t("grownUps.companion")}
              testIDPrefix="grown-up-companion"
              value={companionOf(data)?.id ?? ""}
              onChange={(companion) => runAction(apply((previous) => ({ ...previous, companion })))}
              options={data.people.map((item) => ({ value: item.id, label: item.name }))}
            />
          ) : null}
          <View style={styles.row}>
            <Text style={[villageStyles.body, { color: colors.foreground, flex: 1 }]}>{t("grownUps.boss")}</Text>
            <Switch
              testID="grown-ups-boss"
              style={styles.switch}
              accessibilityLabel={t("grownUps.boss")}
              value={data.joinBoss}
              onValueChange={(joinBoss) => runAction(apply((previous) => ({ ...previous, joinBoss })))}
            />
          </View>
          <Text style={[villageStyles.small, { color: colors.muted }]}>{t("grownUps.bossHint")}</Text>
        </VillageCard>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, fontSize: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  switch: { minHeight: 44, minWidth: 48 },
});
