import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { BrushlingAvatar } from "@/components/brushling-avatar";
import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrushling } from "@/contexts/brushling-context";
import { useOptionalCreatureName } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { speak, stopSpeaking } from "@/lib/speech";
import { replyText, TANTRUM, tantrumRounds, type Reply } from "@/lib/tantrum";

/** The creature does not want to brush its teeth: the child finds the words to convince it. */
export function Tantrum() {
  const colors = useColors();
  const router = useRouter();
  const { t, locale } = useI18n();
  const { selected } = useBrushling();
  const name = useOptionalCreatureName(selected.id) ?? selected.name;
  const [rounds, setRounds] = useState(() => tantrumRounds());
  const [index, setIndex] = useState(0);
  const [reply, setReply] = useState<Reply | null>(null);
  useFocusEffect(useCallback(() => stopSpeaking, []));
  const body = [villageStyles.body, { color: colors.foreground }];
  const over = index >= rounds.length;
  const round = rounds[Math.min(index, rounds.length - 1)];
  const lines = TANTRUM[locale][round.id];
  const convinced = reply !== null && reply !== "weak";
  const says = over ? t("tantrum.end") : reply === null ? lines.excuse : convinced ? lines.thanks : t("tantrum.notYet");
  const restart = () => {
    stopSpeaking();
    setRounds(tantrumRounds());
    setIndex(0);
    setReply(null);
  };
  return (
    <>
      <Text style={body}>{t("tantrum.text", { name })}</Text>
      <VillageCard>
        {over ? null : <Text testID="tantrum-progress" style={[villageStyles.small, { color: colors.muted }]}>{t("tantrum.progress", { current: index + 1, total: rounds.length })}</Text>}
        <View style={styles.center}><BrushlingAvatar creature={selected} size={132} /></View>
        <View accessibilityLiveRegion="polite" style={[styles.bubble, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}>
          <Text testID="tantrum-says" style={[body, styles.strong]}>{name}: «{says}»</Text>
        </View>
        <VillageButton testID="tantrum-listen" secondary icon="volume-up" label={t("quiz.listen")} onPress={() => speak(says, locale)} />
        {over ? (
          <>
            <VillageButton testID="tantrum-brush" icon="brush" label={t("tantrum.brush")} onPress={() => {
              restart();
              router.navigate("/(tabs)");
            }} />
            <VillageButton testID="tantrum-again" secondary icon="replay" label={t("tantrum.again")} onPress={restart} />
          </>
        ) : convinced ? (
          <VillageButton testID="tantrum-next" icon="arrow-forward" label={t("quiz.next")} onPress={() => {
            stopSpeaking();
            setIndex(index + 1);
            setReply(null);
          }} />
        ) : (
          <>
            <Text accessibilityRole="header" style={[villageStyles.title, { color: colors.foreground }]}>{t("tantrum.question")}</Text>
            {round.replies.map((option) => (
              <VillageButton
                key={option}
                testID={`tantrum-${option}`}
                secondary
                disabled={option === reply}
                label={replyText(lines, option)}
                onPress={() => {
                  stopSpeaking();
                  setReply(option);
                }}
              />
            ))}
          </>
        )}
      </VillageCard>
      <Text style={[villageStyles.small, { color: colors.muted }]}>{t("tantrum.note")}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center" },
  strong: { fontWeight: "700" },
  bubble: { borderWidth: 1, borderRadius: 20, padding: 14 },
});
