import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import { BrushBandCard } from "@/components/brush-band";
import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrush } from "@/contexts/brush-context";
import { useBrushling } from "@/contexts/brushling-context";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useChildName } from "@/hooks/use-child-name";
import { useColors } from "@/hooks/use-colors";
import { useCurrentDayTimestamp } from "@/hooks/use-current-day";
import { COMMENTATOR_EMOJI, COMMENTATOR_VOICE, COMMENTATORS, isBackwardsDay, type CommentatorId } from "@/lib/brush-modes";
import { COMMENTARY } from "@/lib/commentary";
import { localDateKey } from "@/lib/day-progress";
import { FACE_DOWN_WAIT_MS, markFaceDown } from "@/lib/face-down";
import { faceDownAvailable, watchFaceDown } from "@/lib/face-down-sensor";
import { speak, stopSpeaking } from "@/lib/speech";

/** «Spazzolate speciali»: the child chooses who speaks, the evening sky or a brushing without the screen. */
export function BrushModes() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale } = useI18n();
  const { extras, apply, ready } = useExtras();
  const name = useChildName();
  const { selected } = useBrushling();
  const creatureName = extras.creatureNames[selected.id] ?? selected.name;
  const today = localDateKey(useCurrentDayTimestamp());
  useFocusEffect(useCallback(() => stopSpeaking, []));
  if (!ready) return null;
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  const backwards = extras.backwardsDays.includes(today);
  const choose = (commentator: CommentatorId | null) => {
    runAction(apply((previous) => ({ ...previous, commentator })));
    if (commentator) speak(COMMENTARY[locale][commentator].start.replaceAll("{name}", name || creatureName), locale, COMMENTATOR_VOICE[commentator]);
    else stopSpeaking();
  };
  return (
    <>
      {isBackwardsDay(today) && !extras.backwardsOff && !extras.calmMode ? (
        <View testID="modes-backwards" style={styles.surprise}>
          <Text accessibilityRole="header" style={[villageStyles.title, styles.dark]}>🔄 {t("backwards.title")}</Text>
          <Text style={[villageStyles.body, styles.dark]}>{t("backwards.text")}</Text>
          <VillageButton
            testID="backwards-toggle"
            icon={backwards ? "undo" : "celebration"}
            label={t(backwards ? "backwards.stop" : "backwards.start")}
            onPress={() => runAction(apply((previous) => ({
              ...previous,
              backwardsDays: backwards ? previous.backwardsDays.filter((day) => day !== today) : [...previous.backwardsDays, today],
            })))}
          />
        </View>
      ) : null}
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("modes.commentator")}</Text>
        <Text style={small}>{t("modes.commentatorText")}</Text>
        <ChoiceChips<CommentatorId | "none">
          label={t("modes.commentator")}
          testIDPrefix="commentator"
          value={extras.commentator ?? "none"}
          onChange={(value) => choose(value === "none" ? null : value)}
          options={[
            { value: "none", label: t("modes.none") },
            ...COMMENTATORS.map((value) => ({ value, label: `${COMMENTATOR_EMOJI[value]} ${t(`modes.voice.${value}`)}` })),
          ]}
        />
        {extras.commentator && extras.serialStory && !extras.hiddenFeatures.includes("stories") ? <Text testID="modes-story-wins" style={small}>{t("modes.storyWins")}</Text> : null}
      </VillageCard>
      <BrushBandCard />
      <VillageCard>
        <View style={styles.row}>
          <Text accessibilityRole="header" style={[title, styles.copy]}>{t("sky.title")}</Text>
          <Switch testID="sky-switch" style={styles.switch} accessibilityLabel={t("sky.title")} value={extras.nightSky} onValueChange={(nightSky) => runAction(apply((previous) => ({ ...previous, nightSky })))} />
        </View>
        <Text style={body}>{t("sky.text")}</Text>
        <Text style={small}>{t("sky.light")}</Text>
      </VillageCard>
      <FaceDownCard />
      <VillageCard>
        <View style={styles.row}>
          <Text style={[body, styles.copy]}>{t("backwards.setting")}</Text>
          <Switch testID="backwards-switch" style={styles.switch} accessibilityLabel={t("backwards.setting")} value={!extras.backwardsOff} onValueChange={(on) => runAction(apply((previous) => ({ ...previous, backwardsOff: !on })))} />
        </View>
        {extras.backwardsDays.length ? <Text testID="backwards-count" style={small}>{t("backwards.count", { count: extras.backwardsDays.length })}</Text> : null}
      </VillageCard>
    </>
  );
}

/** The phone is put down on its front and the brushing starts: only the voice and the vibrations guide it. */
function FaceDownCard() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const router = useRouter();
  const { t, locale } = useI18n();
  const brush = useBrush();
  const [waiting, setWaiting] = useState(false);
  const start = useRef(brush.startManual);
  useEffect(() => {
    start.current = brush.startManual;
  }, [brush.startManual]);
  // Leaving the page turns the sensor off.
  useFocusEffect(useCallback(() => () => setWaiting(false), []));
  useEffect(() => {
    if (!waiting) return;
    const stop = watchFaceDown(() => {
      setWaiting(false);
      markFaceDown();
      // Today keeps the screen on while brushing: from here the phone could lock itself.
      router.navigate("/(tabs)");
      runAction(start.current());
    });
    const timer = setTimeout(() => setWaiting(false), FACE_DOWN_WAIT_MS);
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [router, runAction, waiting]);
  return (
    <VillageCard>
      <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("faceDown.title")}</Text>
      <Text style={[villageStyles.body, { color: colors.foreground }]}>{t("faceDown.text")}</Text>
      {faceDownAvailable ? (
        <VillageButton
          testID="face-down-ready"
          icon={waiting ? "close" : "screen-lock-portrait"}
          label={t(waiting ? "common.cancel" : "faceDown.ready")}
          disabled={brush.isActive}
          onPress={() => {
            if (waiting) stopSpeaking();
            else speak(t("faceDown.putDown"), locale);
            setWaiting(!waiting);
          }}
        />
      ) : <Text testID="face-down-app-only" style={[villageStyles.small, { color: colors.muted }]}>{t("faceDown.appOnly")}</Text>}
      {waiting ? <Text testID="face-down-waiting" accessibilityLiveRegion="polite" style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>{t("faceDown.putDown")}</Text> : null}
    </VillageCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  copy: { flex: 1 },
  switch: { minHeight: 44, minWidth: 48 },
  // Gold in every theme, with its own dark text.
  surprise: { borderWidth: 2, borderColor: "#E8BE38", backgroundColor: "#FFF4C9", borderRadius: 22, padding: 18, gap: 10 },
  dark: { color: "#17213A" },
});
