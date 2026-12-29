import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { Pressable, StyleSheet, Switch, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton, VillageCard, villageStyles } from "@/components/village-ui";
import { useAudioFeedback } from "@/contexts/audio-feedback-context";
import { useBrush } from "@/contexts/brush-context";
import { useExtras } from "@/contexts/extras-context";
import { useI18n } from "@/contexts/locale-context";
import { useAsyncAction } from "@/hooks/use-async-action";
import { useColors } from "@/hooks/use-colors";
import { bandPlayers, INSTRUMENT_EMOJI, INSTRUMENTS, instrumentsOf, JOINS_AFTER, nextInstrument, playingAt, withPlayer } from "@/lib/brush-band";
import { readingDirection } from "@/lib/locale-look";

/** «La banda dello spazzolino» among the special brushings: on or off, and who plays. */
export function BrushBandCard() {
  const runAction = useAsyncAction();
  const colors = useColors();
  const { t, locale } = useI18n();
  const { extras, apply } = useExtras();
  const { playBand, bandPlaying } = useAudioFeedback();
  const { isActive } = useBrush();
  useFocusEffect(useCallback(() => () => playBand(null), [playBand]));
  const { band } = extras;
  const on = band.since !== null;
  const players = bandPlayers(band);
  const owned = instrumentsOf(band.plays.length);
  const next = nextInstrument(band.plays.length);
  const body = [villageStyles.body, { color: colors.foreground }];
  const small = [villageStyles.small, { color: colors.muted }];
  const turn = (value: boolean) => {
    const since = value ? Date.now() : null;
    runAction(apply((previous) => ({ ...previous, band: { ...previous.band, since } })));
  };
  return (
    <VillageCard>
      <View style={styles.row}>
        <Text accessibilityRole="header" style={[villageStyles.title, styles.copy, { color: colors.foreground }]}>{t("band.title")}</Text>
        <Switch testID="band-switch" style={styles.switch} accessibilityLabel={t("band.title")} value={on} onValueChange={turn} />
      </View>
      <Text style={body}>{t("band.text")}</Text>
      {on && extras.calmMode ? <Text testID="band-calm" style={small}>{t("band.calm")}</Text> : null}
      {on && extras.sessionSong && !extras.calmMode ? <Text testID="band-song" style={small}>{t("band.song")}</Text> : null}
      {on ? (
        <>
          <Text testID="band-order" style={[body, styles.strong]}>{t("band.order")}: {players.map((id) => INSTRUMENT_EMOJI[id]).join(readingDirection(locale) === "rtl" ? " ← " : " → ")}</Text>
          <Text style={small}>{t("band.how")}</Text>
          <View style={styles.instruments}>
            {INSTRUMENTS.map((id) => {
              const here = owned.includes(id);
              const place = players.indexOf(id) + 1;
              return (
                <Pressable
                  key={id}
                  testID={`band-${id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: place > 0, disabled: !here }}
                  accessibilityLabel={`${t(`band.instrument.${id}`)}${place ? `, ${place}` : here ? "" : `, ${t("band.after", { count: JOINS_AFTER[id] })}`}`}
                  disabled={!here}
                  onPress={() => {
                    playBand(null);
                    runAction(apply((previous) => ({ ...previous, band: withPlayer(previous.band, id) })));
                  }}
                  style={({ pressed }) => [styles.instrument, { borderColor: place ? colors.primary : colors.border, borderWidth: place ? 3 : 1.5 }, pressed && styles.pressed]}
                >
                  <Text style={[styles.emoji, !here && styles.away]}>{INSTRUMENT_EMOJI[id]}</Text>
                  <Text style={[styles.name, { color: here ? colors.foreground : colors.muted }]}>{t(`band.instrument.${id}`)}</Text>
                  {here ? null : <Text style={[styles.after, { color: colors.muted }]}>{t("band.after", { count: JOINS_AFTER[id] })}</Text>}
                </Pressable>
              );
            })}
          </View>
          {next ? <Text testID="band-next" style={body}>{t("band.next", { instrument: `${INSTRUMENT_EMOJI[next]} ${t(`band.instrument.${next}`)}`, count: JOINS_AFTER[next] - band.plays.length })}</Text> : <Text testID="band-full" style={body}>🎉 {t("band.full")}</Text>}
          <VillageButton testID="band-listen" secondary icon={bandPlaying ? "stop" : "play-arrow"} label={t(bandPlaying ? "ownSong.stop" : "ownSong.listen")} accessibilityLabel={`${t(bandPlaying ? "ownSong.stop" : "ownSong.listen")}: ${t("band.title")}`} disabled={isActive} onPress={() => playBand(bandPlaying ? null : players)} />
        </>
      ) : null}
    </VillageCard>
  );
}

/** Under the mouth while brushing: who is playing and who comes in at the next zones. */
export function SessionBand({ ink }: { ink: string }) {
  const { t } = useI18n();
  const { extras } = useExtras();
  const { isActive, activeElapsed, activeTarget } = useBrush();
  const { band } = extras;
  if (!isActive || band.since === null || extras.calmMode) return null;
  const players = bandPlayers(band);
  const playing = playingAt(activeElapsed, activeTarget);
  return (
    <View testID="session-band" accessible accessibilityLiveRegion="polite" accessibilityLabel={t("band.playing", { instruments: players.slice(0, playing).map((id) => t(`band.instrument.${id}`)).join(", ") })} style={[styles.players, { borderColor: ink }]}>
      {players.map((id, index) => <Text key={id} testID={index < playing ? "session-band-on" : "session-band-off"} style={[styles.player, index >= playing && styles.away]}>{INSTRUMENT_EMOJI[id]}</Text>)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  copy: { flex: 1 },
  switch: { minHeight: 44, minWidth: 48 },
  strong: { fontWeight: "800" },
  instruments: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  instrument: { width: 96, minHeight: 92, borderRadius: 16, alignItems: "center", justifyContent: "center", padding: 6, gap: 2 },
  emoji: { fontSize: 32, lineHeight: 42 },
  away: { opacity: 0.3 },
  name: { fontSize: 13, lineHeight: 18, fontWeight: "800", textAlign: "center" },
  after: { fontSize: 11, lineHeight: 15, fontWeight: "700", textAlign: "center" },
  pressed: { opacity: 0.8 },
  players: { flexDirection: "row", gap: 10, borderWidth: 1.5, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 2 },
  player: { fontSize: 24, lineHeight: 34 },
});
