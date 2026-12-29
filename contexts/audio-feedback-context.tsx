import { useAudioPlayer, type AudioPlayer } from "expo-audio";
import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { useBrush } from "@/contexts/brush-context";
import { useOptionalExtras } from "@/contexts/extras-context";
import { usePreferences } from "@/contexts/preferences-context";
import { bandFinale, bandLoop, FINALE_SECONDS } from "@/lib/band-sound";
import { bandPlayers, DEFAULT_BAND, instrumentsOf, playingAt, type InstrumentId } from "@/lib/brush-band";
import { songPosition, songVolume } from "@/lib/own-song";
import { ownSongUri } from "@/lib/own-song-files";
import { ZONES } from "@/lib/session-companions";
import { sessionSongUri } from "@/lib/session-song";
import { useThemeContext } from "@/lib/theme-provider";
import { BRUSHLINGS_MUSIC_URI, REWARD_CHIME_URI } from "@/lib/audio-tones";

type AudioFeedbackContextValue = {
  playSuccess: () => void;
  /** At the end of a brushing: the whole band when it is on, else the chime. */
  playReward: () => void;
  /** These instruments for a few seconds, also outside a brushing; null: quiet. */
  playBand: (ids: readonly InstrumentId[] | null) => void;
  /** The band is playing its few seconds. */
  bandPlaying: boolean;
};

const BAND_VOLUME = 0.5;
/** Under the voice that guides the child or tells the story. */
const BAND_VOLUME_UNDER_VOICE = 0.16;

const AudioFeedbackContext = createContext<AudioFeedbackContextValue | null>(null);

function playBackgroundMusic(player: AudioPlayer): void {
  player.replace(BRUSHLINGS_MUSIC_URI);
  player.loop = true;
  player.volume = 0.08;
  player.play();
}

function playSessionSong(player: AudioPlayer, themeId: string): void {
  player.replace(sessionSongUri(themeId));
  player.loop = true;
  player.volume = 0.3;
  player.play();
}

function setVolume(player: AudioPlayer, volume: number): void {
  player.volume = volume;
}

/** The family's own song; after a pause it goes on from where the brushing is. */
function playOwnSong(player: AudioPlayer, uri: string, elapsed: number): () => void {
  player.replace(uri);
  player.loop = true;
  const loaded = player.addListener("playbackStatusUpdate", () => {
    // Asked to the player: on Android the last news of the tune before can still arrive here.
    if (!player.isLoaded || !(player.duration > 0)) return;
    loaded.remove();
    const position = songPosition(elapsed, player.duration);
    if (position > 0) void player.seekTo(position).catch(() => undefined);
  });
  player.play();
  return () => {
    loaded.remove();
    player.pause();
  };
}

/** The instruments that are playing now; until the new loop is ready the one before goes on. */
function playBandLoop(player: AudioPlayer, ids: readonly InstrumentId[], volume: number): () => void {
  let wanted = true;
  void bandLoop(ids).then((uri) => {
    if (!wanted) return;
    player.replace(uri);
    player.loop = true;
    player.volume = volume;
    player.play();
  }).catch(() => undefined);
  return () => {
    wanted = false;
  };
}

function playRewardChime(player: AudioPlayer): void {
  player.replace(REWARD_CHIME_URI);
  player.volume = 0.32;
  player.play();
}

export function AudioFeedbackProvider({ children }: PropsWithChildren) {
  const { preferences, ready } = usePreferences();
  const effectPlayer = useAudioPlayer(null);
  const musicPlayer = useAudioPlayer(null);
  const { isActive, activeElapsed, activeTarget } = useBrush();
  const extras = useOptionalExtras()?.extras;
  // Calm mode (voce 39): no sudden sounds, no music.
  const calm = extras?.calmMode === true;
  const band = extras?.band ?? DEFAULT_BAND;
  const bandOn = band.since !== null && !calm;
  // The band comes before the song: two tunes together would be only noise.
  const songChosen = extras?.sessionSong === true && !calm && !bandOn;
  const { theme } = useThemeContext();
  const songPlaying = isActive && songChosen;
  const ownSong = extras?.ownSong ?? null;
  // Looked up when a session starts: the file may have been removed meanwhile.
  const ownUri = useMemo(() => (songPlaying ? ownSongUri(ownSong) : null), [ownSong, songPlaying]);
  const voice = extras?.creatureVoice === true || Boolean(extras?.commentator) || (extras?.serialStory === true && !extras.hiddenFeatures.includes("stories"));
  const elapsed = useRef(0);
  const bandBrushing = isActive && bandOn;
  // As text: the lists are new at every second, the instruments are not.
  const players = bandPlayers(band).slice(0, playingAt(activeElapsed, activeTarget)).join(" ");
  const everyone = instrumentsOf(band.plays.length).join(" ");
  const lastZone = playingAt(activeElapsed, activeTarget) === ZONES;
  const [short, setShort] = useState<readonly InstrumentId[] | null>(null);
  // A new brushing starts: what was still playing stops.
  if (isActive && short) setShort(null);

  // Before the effect that starts the song, which needs to know how far the brushing is.
  useEffect(() => {
    elapsed.current = activeElapsed;
    if (ownUri) setVolume(musicPlayer, songVolume(activeElapsed, activeTarget, voice));
  }, [activeElapsed, activeTarget, musicPlayer, ownUri, voice]);

  useEffect(() => {
    if (!bandBrushing) return;
    return playBandLoop(musicPlayer, players.split(" ") as InstrumentId[], voice ? BAND_VOLUME_UNDER_VOICE : BAND_VOLUME);
  }, [bandBrushing, musicPlayer, players, voice]);

  useEffect(() => {
    // Made while the last zone is brushed, so that the finale starts with the reward.
    if (bandBrushing && lastZone) void bandFinale(everyone.split(" ") as InstrumentId[]).catch(() => undefined);
  }, [bandBrushing, everyone, lastZone]);

  // The few seconds of the band, by themselves.
  useEffect(() => {
    if (!short) return;
    let wanted = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void bandFinale(short).then((uri) => {
      if (!wanted) return;
      effectPlayer.replace(uri);
      effectPlayer.volume = BAND_VOLUME;
      effectPlayer.play();
      timer = setTimeout(() => setShort(null), FINALE_SECONDS * 1_000);
    }).catch(() => setShort(null));
    return () => {
      wanted = false;
      clearTimeout(timer);
      effectPlayer.pause();
    };
  }, [effectPlayer, short]);

  useEffect(() => {
    if (ownUri) return playOwnSong(musicPlayer, ownUri, elapsed.current);
    // The brushing song (voce 9) replaces the background music while the child brushes and stops
    // with the session: when the music ends, brushing is done.
    if (songPlaying) {
      playSessionSong(musicPlayer, theme.id);
      return () => musicPlayer.pause();
    }
    if (bandBrushing) return () => musicPlayer.pause();
    if (!ready || !preferences.musicEnabled || calm || short) {
      musicPlayer.pause();
      return;
    }
    playBackgroundMusic(musicPlayer);
    return () => musicPlayer.pause();
  }, [bandBrushing, calm, musicPlayer, ownUri, preferences.musicEnabled, ready, short, songPlaying, theme.id]);

  const playSuccess = useCallback(() => {
    if (!preferences.soundsEnabled || calm) return;
    playRewardChime(effectPlayer);
  }, [calm, effectPlayer, preferences.soundsEnabled]);

  // Read when the reward arrives: a new instrument must not make the finale start again.
  const latest = useRef(everyone);
  useEffect(() => {
    latest.current = everyone;
  }, [everyone]);
  const playReward = useCallback(() => {
    if (bandOn && preferences.soundsEnabled) setShort(latest.current.split(" ") as InstrumentId[]);
    else playSuccess();
  }, [bandOn, playSuccess, preferences.soundsEnabled]);

  const value = useMemo(() => ({ playSuccess, playReward, playBand: setShort, bandPlaying: short !== null }), [playReward, playSuccess, short]);
  return <AudioFeedbackContext.Provider value={value}>{children}</AudioFeedbackContext.Provider>;
}

export function useAudioFeedback(): AudioFeedbackContextValue {
  const value = useContext(AudioFeedbackContext);
  if (!value) throw new Error("useAudioFeedback deve essere usato dentro AudioFeedbackProvider");
  return value;
}
