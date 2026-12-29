import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { BrushlingAvatar } from "@/components/brushling-avatar";
import { CelebrationBurst } from "@/components/celebration-burst";
import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, VillageScreen, villageStyles } from "@/components/village-ui";
import { useAudioFeedback } from "@/contexts/audio-feedback-context";
import { useBrushling } from "@/contexts/brushling-context";
import { useCreatureName, useExtras } from "@/contexts/extras-context";
import { useFamily } from "@/contexts/family-context";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { getEvolution } from "@/lib/brushlings";

const CANDLES = [0, 1, 2] as const;

/** The creature's party for the child's birthday: a cake, with candles to blow out by touch. */
export default function BirthdayScreen() {
  const colors = useColors();
  const { t } = useI18n();
  const { active } = useFamily();
  const { extras } = useExtras();
  const { selected, stats } = useBrushling();
  const { playSuccess } = useAudioFeedback();
  const creature = useCreatureName(selected.id, getEvolution(selected, stats.level).name);
  const [out, setOut] = useState<readonly number[]>([]);
  const done = out.length === CANDLES.length;
  const blow = (candle: number) => {
    if (out.includes(candle)) return;
    if (out.length === CANDLES.length - 1) playSuccess();
    setOut([...out, candle]);
  };
  // Without a name of their own the profile is «Il mio sorriso»: not one to greet.
  const named = active.name !== t("family.profile.defaultName");
  const album = !extras.hiddenFeatures.includes("album");
  return (
    <VillageScreen testID="birthday-screen" eyebrow={t("birthday.title")} title={named ? t("birthday.greeting", { name: active.name }) : t("birthday.doneShort")}>
      <VillageCard style={styles.center}>
        <CelebrationBurst active={done && !extras.calmMode} />
        <View style={styles.party}>
          <Text accessible={false} style={styles.balloon}>🎈</Text>
          <BrushlingAvatar creature={selected} level={stats.level} size={150} framed={false} />
          <Text accessible={false} style={styles.balloon}>🎈</Text>
        </View>
        <View style={styles.candles}>
          {CANDLES.map((candle) => {
            const blown = out.includes(candle);
            return (
              <Pressable
                key={candle}
                testID={`birthday-candle-${candle + 1}`}
                accessibilityRole="button"
                accessibilityLabel={t(blown ? "birthday.candleOut" : "birthday.candle", { number: candle + 1 })}
                onPress={() => blow(candle)}
                style={styles.candle}
              >
                <Text accessible={false} style={styles.flame}>{blown ? "💨" : "🕯️"}</Text>
              </Pressable>
            );
          })}
        </View>
        {/* The candles of the 🎂 stay lit: once they are blown out, it is time for a slice. */}
        <Text accessible={false} style={styles.cake}>{done ? "🍰" : "🎂"}</Text>
        <Text testID="birthday-text" accessibilityLiveRegion="polite" style={[villageStyles.body, styles.text, { color: colors.foreground }]}>
          {done ? t(album ? "birthday.done" : "birthday.doneShort") : t("birthday.cake", { creature })}
        </Text>
        {done ? <VillageButton testID="birthday-again" secondary icon="refresh" label={t("birthday.again")} onPress={() => setOut([])} /> : null}
      </VillageCard>
    </VillageScreen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center" },
  party: { flexDirection: "row", alignItems: "center", gap: 8 },
  balloon: { fontSize: 40, lineHeight: 50 },
  candles: { flexDirection: "row", gap: 12, marginBottom: -14 },
  candle: { minWidth: 56, minHeight: 56, alignItems: "center", justifyContent: "center" },
  flame: { fontSize: 38, lineHeight: 48 },
  cake: { fontSize: 88, lineHeight: 104 },
  text: { textAlign: "center", fontWeight: "700" },
});
