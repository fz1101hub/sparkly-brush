import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { BrushlingAvatar } from "@/components/brushling-avatar";
import { DesignText as Text } from "@/components/design-text";
import { ChoiceChips, VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useBrushling } from "@/contexts/brushling-context";
import { useCreatureName, useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { getEvolution, getEvolutionIndex, localizeBrushling } from "@/lib/brushlings";
import { monsterUri } from "@/lib/drawn-monster";
import { collectorEmoji } from "@/lib/mouse-post";
import { canSharePdf, printSheet, shareSheet } from "@/lib/print";
import { creaturePicture, puppetSheetHtml, ROLE_VOICE, SCENE_ROLES, SCENE_TEXTS, SCENES, sceneSheetHtml, type PuppetRole, type SceneId } from "@/lib/puppet-theatre";
import { speakLines, stopSpeaking } from "@/lib/speech";

/** The puppets to print, and the scenes to act or to listen to. */
export function PuppetTheatre() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale } = useI18n();
  const { extras, ready } = useExtras();
  const { selected, stats: { level } } = useBrushling();
  const creature = useCreatureName(selected.id, getEvolution(localizeBrushling(selected, t), level).name);
  const [scene, setScene] = useState<SceneId>("lastTooth");
  useFocusEffect(useCallback(() => stopSpeaking, []));
  if (!ready) return null;
  const { monster } = extras;
  const names: Record<PuppetRole, string> = { creature, monster: monster?.name || t("square.bossTitle"), collector: t("mousePost.sign") };
  const collector = collectorEmoji(locale);
  const text = SCENE_TEXTS[locale][scene];
  const roles = SCENE_ROLES[scene];
  const unit = canSharePdf ? "page" : "pt";
  const puppets = () => puppetSheetHtml(
    { title: t("theatre.title"), how: t("theatre.how"), draw: t("theatre.draw"), ...names },
    { creature: creaturePicture(selected.id, getEvolutionIndex(selected, level)), monster: monster ? monsterUri(monster) : null, fairy: collector === "🧚" },
    t("print.direction"),
    unit,
  );
  const script = () => sceneSheetHtml(text, roles.map((role) => names[role]), t("print.direction"), unit);
  const title = [villageStyles.title, { color: colors.foreground }];
  const body = [villageStyles.body, { color: colors.foreground }];
  return (
    <>
      <Text style={body}>{t("theatre.text")}</Text>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("theatre.cast")}</Text>
        <View style={styles.cast}>
          <View style={styles.role}><BrushlingAvatar creature={selected} level={level} size={84} showLevelBadge={false} /><Text style={[body, styles.name]}>{creature}</Text></View>
          <View style={styles.role}>
            {monster ? <Image testID="theatre-drawn-monster" accessible={false} source={{ uri: monsterUri(monster) }} style={styles.drawing} /> : <Text accessible={false} importantForAccessibility="no" style={styles.emoji}>👾</Text>}
            <Text style={[body, styles.name]}>{names.monster}</Text>
          </View>
          <View style={styles.role}><Text accessible={false} importantForAccessibility="no" style={styles.emoji}>{collector}</Text><Text style={[body, styles.name]}>{names.collector}</Text></View>
        </View>
        <Text style={body}>{t("theatre.how")}</Text>
        <VillageButton testID="theatre-print" icon="print" label={t("theatre.print")} onPress={() => runAction(printSheet(puppets()))} />
        {canSharePdf ? <VillageButton testID="theatre-pdf" secondary icon="picture-as-pdf" label={t("storyBook.pdf")} accessibilityLabel={`${t("storyBook.pdf")}: ${t("theatre.cast")}`} onPress={() => runAction(shareSheet(puppets(), `${t("theatre.fileName")}.pdf`, t("theatre.print")))} /> : null}
      </VillageCard>
      <VillageCard>
        <Text accessibilityRole="header" style={title}>{t("theatre.which")}</Text>
        <ChoiceChips<SceneId>
          label={t("theatre.which")}
          testIDPrefix="theatre-scene"
          value={scene}
          onChange={(value) => {
            stopSpeaking();
            setScene(value);
          }}
          options={SCENES.map((value) => ({ value, label: SCENE_TEXTS[locale][value].title }))}
        />
        <View testID="theatre-lines" style={styles.lines}>
          {text.lines.map((line, index) => (
            <Text key={index} style={body}><Text style={[body, styles.strong]}>{names[roles[index]]}: </Text>{line}</Text>
          ))}
        </View>
        <VillageButton testID="theatre-listen" secondary icon="volume-up" label={t("theatre.listen")} onPress={() => speakLines(text.lines.map((line, index) => ({ text: line, voice: ROLE_VOICE[roles[index]] })), locale)} />
        <VillageButton testID="theatre-print-scene" secondary icon="print" label={t("theatre.printScene")} onPress={() => runAction(printSheet(script()))} />
      </VillageCard>
    </>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: "800" },
  cast: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "space-around" },
  role: { alignItems: "center", gap: 4, width: 96 },
  name: { textAlign: "center", fontWeight: "800" },
  emoji: { fontSize: 60, lineHeight: 84 },
  drawing: { width: 84, height: 84, borderRadius: 16 },
  lines: { gap: 8 },
});
