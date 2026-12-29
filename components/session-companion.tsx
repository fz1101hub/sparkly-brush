import { useEffect, useRef } from "react";
import { Image, StyleSheet, Vibration, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { useBrush } from "@/contexts/brush-context";
import { useOptionalCreatureName, useOptionalExtras } from "@/contexts/extras-context";
import { useBrushling } from "@/contexts/brushling-context";
import { useI18n } from "@/contexts/locale-context";
import { useBackwards } from "@/hooks/use-backwards";
import { useChildName } from "@/hooks/use-child-name";
import { COMMENTATOR_VOICE, commentaryCue, commentaryLine, zoneAt } from "@/lib/brush-modes";
import { COMMENTARY } from "@/lib/commentary";
import { monsterUri } from "@/lib/drawn-monster";
import { END_BUZZ, takeFaceDown, zoneBuzz } from "@/lib/face-down";
import { EPISODES, heardAfter, nextEpisode } from "@/lib/learning/serial-story";
import { STAINS_PER_ZONE, stainsLeft, storyPartCue, voiceCue, ZONES } from "@/lib/session-companions";
import { ZONE_KEYS } from "@/lib/session-tips";
import { speak, stopSpeaking } from "@/lib/speech";

/**
 * Company during the two minutes (lotto 6): the creature's voice with the child's name (voce 8)
 * or, when chosen, a part of the serial story at each zone (voce 7), and the stains in the mouth.
 * An episode counts as heard only if the session is completed, so a missed one comes back.
 */
/**
 * The voice and the story, mounted once at the root (not on the session screen, which closes with
 * the session): it must still be there when the session ends to mark the episode as heard.
 */
export function SessionNarrator() {
  const { t, locale } = useI18n();
  const brush = useBrush();
  const record = useOptionalExtras();
  const { selected } = useBrushling();
  const creatureName = useOptionalCreatureName(selected.id) ?? selected.name;
  const extras = record?.extras;
  const childName = useChildName();
  const backwards = useBackwards();
  const previous = useRef(0);
  const episode = useRef<number | null>(null);
  const last = useRef({ elapsed: 0, target: 120 });
  /** Nobody looks at the screen: the zones are said and felt. */
  const faceDown = useRef(false);
  const seed = useRef(0);
  const story = extras?.serialStory === true && !extras.hiddenFeatures.includes("stories");
  const commentator = story ? null : extras?.commentator ?? null;
  const voice = extras?.creatureVoice === true;
  const apply = record?.apply;

  useEffect(() => {
    if (!brush.isActive) return;
    const elapsed = brush.activeElapsed;
    const target = brush.activeTarget;
    const before = previous.current;
    if (before === 0 && elapsed > 0) {
      faceDown.current = takeFaceDown();
      seed.current = Math.floor(Math.random() * 100);
    }
    previous.current = elapsed;
    last.current = { elapsed, target };
    const step = storyPartCue(before, elapsed, target);
    const zone = step === null ? "" : t(ZONE_KEYS[zoneAt(step, backwards)]);
    // Pre-readers (voce 40) hear the zone to brush, since they cannot read it.
    const zonePrompt = zone && (extras?.preReader || faceDown.current) ? t("home.timer.activeZonePrompt", { zone }) : "";
    if (faceDown.current && step !== null) Vibration.vibrate([0, ...zoneBuzz(step)]);
    if (story && extras) {
      if (step === null) return;
      if (step === 0 || episode.current === null) episode.current = nextEpisode(extras.serialHeard);
      const text = EPISODES[episode.current][locale];
      const part = step === 0 ? `${text.title}. ${text.parts[0]}` : text.parts[step];
      speak(faceDown.current ? `${zonePrompt} ${part}` : part, locale);
      return;
    }
    if (commentator) {
      const cue = commentaryCue(before, elapsed, target);
      // Resumed half-way: no greeting, only the zone.
      if (!cue) {
        if (zonePrompt) speak(zonePrompt, locale);
        return;
      }
      const line = commentaryLine(COMMENTARY[locale][commentator], cue, seed.current)
        .replaceAll("{name}", childName || creatureName)
        .replaceAll("{zone}", zone);
      speak(cue.line === "start" && zonePrompt ? `${line} ${zonePrompt}` : line, locale, COMMENTATOR_VOICE[commentator]);
      return;
    }
    if (voice) {
      const cue = voiceCue(before, elapsed, target);
      const line = cue ? t(cue, { name: creatureName, seconds: Math.round(target / ZONES) }) : "";
      const said = faceDown.current ? `${line} ${zonePrompt}`.trim() : line;
      if (said) speak(said, locale);
      return;
    }
    if (zonePrompt) speak(zonePrompt, locale);
  }, [backwards, brush.activeElapsed, brush.activeTarget, brush.isActive, childName, commentator, creatureName, extras, locale, story, t, voice]);

  // The session is over: the episode counts only if the two minutes were done.
  useEffect(() => {
    if (brush.isActive) return;
    const played = episode.current;
    const { elapsed, target } = last.current;
    previous.current = 0;
    episode.current = null;
    // Paused or stopped half-way: the voice does not go on by itself over the pause.
    if (elapsed > 0 && elapsed < target - 1) stopSpeaking();
    if (elapsed > 0 && elapsed >= target - 1) {
      last.current = { elapsed: 0, target };
      if (faceDown.current) Vibration.vibrate(END_BUZZ);
      if (commentator) speak(COMMENTARY[locale][commentator].end.replaceAll("{name}", childName || creatureName), locale, COMMENTATOR_VOICE[commentator]);
      else if (faceDown.current) speak(t("faceDown.done"), locale);
    }
    faceDown.current = false;
    if (played === null || !apply || elapsed < target - 1) return;
    void apply((current) => ({ ...current, serialHeard: heardAfter(current.serialHeard, played) }));
  }, [apply, brush.isActive, childName, commentator, creatureName, locale, t]);

  return null;
}

/** The creature's mouth with the stains that melt zone by zone (voce 6), on the session screen. */
export function SessionCompanion({ ink }: { ink: string }) {
  const { t } = useI18n();
  const brush = useBrush();
  const { selected } = useBrushling();
  const creatureName = useOptionalCreatureName(selected.id) ?? selected.name;
  const monster = useOptionalExtras()?.extras.monster;
  const backwards = useBackwards();
  if (!brush.isActive) return null;
  const left = stainsLeft(brush.activeElapsed, brush.activeTarget);
  const stains = backwards ? [...left].reverse() : left;
  const total = stains.reduce((sum, count) => sum + count, 0);
  const active = zoneAt(brush.activeZone, backwards);
  return (
    <>
      {monster ? (
        // The child's own monster fades away as the stains do.
        <Image
          testID="session-monster"
          accessibilityLabel={monster.name || t("monster.title")}
          source={{ uri: monsterUri(monster) }}
          style={[styles.monster, { borderColor: ink, opacity: 0.15 + 0.85 * (total / (STAINS_PER_ZONE * ZONES)) }]}
        />
      ) : null}
      <View
        testID="session-stains"
        accessible
        accessibilityLabel={t("stains.label", { name: creatureName, count: total })}
        style={styles.mouth}
      >
        {stains.map((count, zone) => (
          <View key={zone} testID={`stains-zone-${zone}`} style={[styles.zone, { borderColor: ink }, zone === active && styles.activeZone]}>
            <Text accessible={false} style={styles.emoji}>{count ? "👾".repeat(count) : "✨"}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  mouth: { flexDirection: "row", flexWrap: "wrap", width: 220, alignSelf: "center", gap: 6, justifyContent: "center" },
  zone: { width: 104, minHeight: 36, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  activeZone: { borderWidth: 2.5 },
  monster: { width: 96, height: 96, borderRadius: 18, borderWidth: 2 },
  emoji: { fontSize: 16, lineHeight: 22 },
});
