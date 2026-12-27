import { useAudioPlayer, type AudioPlayer } from "expo-audio";
import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef } from "react";

import { useBrush } from "@/contexts/brush-context";
import { useOptionalExtras } from "@/contexts/extras-context";
import { usePreferences } from "@/contexts/preferences-context";
import { songPosition, songVolume } from "@/lib/own-song";
import { ownSongUri } from "@/lib/own-song-files";
import { sessionSongUri } from "@/lib/session-song";
import { useThemeContext } from "@/lib/theme-provider";
import { BRUSHLINGS_MUSIC_URI, REWARD_CHIME_URI } from "@/lib/audio-tones";

type AudioFeedbackContextValue = {
  playSuccess: () => void;
};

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
  const songChosen = extras?.sessionSong === true && !calm;
  const { theme } = useThemeContext();
  const songPlaying = isActive && songChosen;
  const ownSong = extras?.ownSong ?? null;
  // Looked up when a session starts: the file may have been removed meanwhile.
  const ownUri = useMemo(() => (songPlaying ? ownSongUri(ownSong) : null), [ownSong, songPlaying]);
  const voice = extras?.creatureVoice === true || (extras?.serialStory === true && !extras.hiddenFeatures.includes("stories"));
  const elapsed = useRef(0);

  // Before the effect that starts the song, which needs to know how far the brushing is.
  useEffect(() => {
    elapsed.current = activeElapsed;
    if (ownUri) setVolume(musicPlayer, songVolume(activeElapsed, activeTarget, voice));
  }, [activeElapsed, activeTarget, musicPlayer, ownUri, voice]);

  useEffect(() => {
    if (ownUri) return playOwnSong(musicPlayer, ownUri, elapsed.current);
    // The brushing song (voce 9) replaces the background music while the child brushes and stops
    // with the session: when the music ends, brushing is done.
    if (songPlaying) {
      playSessionSong(musicPlayer, theme.id);
      return () => musicPlayer.pause();
    }
    if (!ready || !preferences.musicEnabled || calm) {
      musicPlayer.pause();
      return;
    }
    playBackgroundMusic(musicPlayer);
    return () => musicPlayer.pause();
  }, [calm, musicPlayer, ownUri, preferences.musicEnabled, ready, songPlaying, theme.id]);

  const playSuccess = useCallback(() => {
    if (!preferences.soundsEnabled || calm) return;
    playRewardChime(effectPlayer);
  }, [calm, effectPlayer, preferences.soundsEnabled]);

  const value = useMemo(() => ({ playSuccess }), [playSuccess]);
  return <AudioFeedbackContext.Provider value={value}>{children}</AudioFeedbackContext.Provider>;
}

export function useAudioFeedback(): AudioFeedbackContextValue {
  const value = useContext(AudioFeedbackContext);
  if (!value) throw new Error("useAudioFeedback deve essere usato dentro AudioFeedbackProvider");
  return value;
}
