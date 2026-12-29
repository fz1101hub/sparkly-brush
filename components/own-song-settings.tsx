import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

import { DesignText as Text } from "@/components/design-text";
import { VillageButton, villageStyles } from "@/components/village-ui";
import { useExtras } from "@/contexts/extras-context";
import { useFamily } from "@/contexts/family-context";
import { useI18n } from "@/contexts/locale-context";
import { useColors } from "@/hooks/use-colors";
import { showMessage } from "@/lib/dialogs";
import { errorText } from "@/lib/localized-error";
import type { OwnSong } from "@/lib/own-song";
import { keepOwnSong, ownSongAvailable, ownSongUri, pickOwnSong } from "@/lib/own-song-files";
import { playVoiceFile, stopVoiceMessage } from "@/lib/voice-playback";

/** «La vostra canzone»: an audio file of this phone in place of the app's tune. */
export function OwnSongSettings() {
  const colors = useColors();
  const { t } = useI18n();
  const { active } = useFamily();
  const { extras, apply } = useExtras();
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  useFocusEffect(useCallback(() => () => {
    stopVoiceMessage();
    setListening(false);
  }, []));
  const { ownSong } = extras;
  const uri = ownSongUri(ownSong);
  const small = [villageStyles.small, { color: colors.muted }];
  if (!ownSongAvailable) return <Text testID="own-song-web" style={small}>{t("ownSong.onPhone")}</Text>;
  const failed = (error: unknown) => showMessage(t("ownSong.title"), errorText(error, t));
  const stop = () => {
    stopVoiceMessage();
    setListening(false);
  };
  // Choosing a song is asking for it: the switch above goes on by itself.
  const save = async (song: OwnSong | null) => {
    await apply((previous) => ({ ...previous, ownSong: song, sessionSong: song ? true : previous.sessionSong }));
    keepOwnSong(active.id, song);
  };
  const choose = async () => {
    stop();
    setBusy(true);
    try {
      const song = await pickOwnSong(active.id);
      if (song) await save(song);
    } catch (error) {
      failed(error);
    } finally {
      setBusy(false);
    }
  };
  const listen = () => {
    if (!uri) return;
    setListening(true);
    playVoiceFile(uri, () => setListening(false)).catch((error: unknown) => {
      setListening(false);
      failed(error);
    });
  };
  return (
    <View testID="own-song" style={styles.stack}>
      <Text style={[styles.label, { color: colors.foreground }]}>{t("ownSong.title")}</Text>
      <Text style={small}>{t("ownSong.text")}</Text>
      {ownSong ? <Text testID="own-song-title" style={[villageStyles.body, { color: colors.foreground, fontWeight: "800" }]}>🎵 {ownSong.title}</Text> : null}
      {ownSong && !uri ? <Text testID="own-song-missing" style={[villageStyles.small, { color: colors.foreground }]}>{t("ownSong.missing")}</Text> : null}
      <View style={villageStyles.row}>
        <VillageButton testID="own-song-choose" secondary icon="library-music" label={t(busy ? "ownSong.checking" : ownSong ? "ownSong.change" : "ownSong.choose")} disabled={busy} onPress={() => void choose()} />
        {uri ? (
          <VillageButton testID="own-song-listen" secondary icon={listening ? "stop" : "play-arrow"} label={t(listening ? "ownSong.stop" : "ownSong.listen")} disabled={busy} onPress={listening ? stop : listen} />
        ) : null}
        {ownSong ? (
          <VillageButton
            testID="own-song-remove"
            secondary
            icon="delete-outline"
            label={t("ownSong.remove")}
            disabled={busy}
            onPress={() => {
              stop();
              void save(null).catch(failed);
            }}
          />
        ) : null}
      </View>
      <Text style={small}>{t("ownSong.note")}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  label: { fontSize: 16, lineHeight: 22, fontWeight: "700" },
});
