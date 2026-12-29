import { useState } from "react";
import { Share, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useParentGate } from "@/contexts/parent-gate-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useBrushingMoments } from "@/hooks/use-brushing-moments";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { addDays, localDateKey } from "@/lib/day-progress";
import { dayRiddles, RIDDLE_TEXTS, type DayRiddle } from "@/lib/riddles";
import { speak } from "@/lib/speech";

/** The question of the day, its answer after the evening brushing, and yesterday's. */
export function DayRiddles() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale } = useI18n();
  const { extras, ready } = useExtras();
  const { requireParent } = useParentGate();
  const day = localDateKey(useCurrentDayTimestamp());
  const { today, yesterday } = dayRiddles(day, useBrushingMoments(addDays(day, -1)));
  const [shown, setShown] = useState<string | null>(null);
  if (!ready) return null;
  const send = async () => {
    const text = t("riddle.message", { question: RIDDLE_TEXTS[locale][today.id].question });
    try {
      await Share.share({ message: text });
    } catch {
      // No share window here (some browsers): the message is shown, to be copied by hand.
      setShown(text);
    }
  };
  return (
    <>
      <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("riddle.text")}</Text>
      <Riddle key={today.day} riddle={today} testID="riddle-today" title={t("riddle.today")} waits={t("riddle.waits")} />
      {today.open ? null : <VillageButton testID="riddle-send" secondary icon="share" label={t("riddle.send")} onPress={() => requireParent(() => runAction(send()))} />}
      {shown ? <Text testID="riddle-message" selectable style={[villageStyles.small, { color: colors.muted }]}>{shown}</Text> : null}
      <Riddle key={yesterday.day} riddle={yesterday} testID="riddle-yesterday" title={t("riddle.yesterday")} waits={t("riddle.waitsYesterday")} />
      {extras.riddleWins.length ? <Text testID="riddle-wins" style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>🏅 {t("riddle.wins", { total: extras.riddleWins.length })}</Text> : null}
    </>
  );
}

function Riddle({ riddle, title, waits, testID }: { riddle: DayRiddle; title: string; waits: string; testID: string }) {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale } = useI18n();
  const { extras, apply } = useExtras();
  const [answered, setAnswered] = useState(false);
  const { question, answer } = RIDDLE_TEXTS[locale][riddle.id];
  const won = extras.riddleWins.includes(riddle.day);
  const body = [villageStyles.body, { color: colors.foreground }];
  const said = answered || won;
  return (
    <View testID={testID}><VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>🧩 {title}</Text>
      <Text testID={`${testID}-question`} style={body}>{question}</Text>
      <VillageButton testID={`${testID}-listen`} secondary icon="volume-up" label={t("quiz.listen")} accessibilityLabel={`${t("quiz.listen")}: ${title}`} onPress={() => speak(riddle.open && said ? `${question} ${answer}` : question, locale)} />
      {!riddle.open ? <Text testID={`${testID}-waits`} style={[villageStyles.small, { color: colors.muted }]}>🔒 {waits}</Text> : said ? (
        <>
          <Text testID={`${testID}-answer`} accessibilityLiveRegion="polite" style={[villageStyles.title, { color: colors.foreground }]}>💡 {answer}</Text>
          {won ? <Text testID={`${testID}-won`} style={body}>🏅 {t("riddle.won")}</Text> : (
            <VillageButton testID={`${testID}-win`} icon="emoji-events" label={t("riddle.guessed")} onPress={() => runAction(apply((previous) => ({ ...previous, riddleWins: [...previous.riddleWins.filter((item) => item !== riddle.day), riddle.day] })))} />
          )}
        </>
      ) : (
        <>
          <Text style={body}>{t("riddle.thought")}</Text>
          <VillageButton testID={`${testID}-open`} icon="lightbulb" label={t("riddle.open")} onPress={() => setAnswered(true)} />
        </>
      )}
    </VillageCard></View>
  );
}
