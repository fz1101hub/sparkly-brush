import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";

import type { VoiceMessage } from "@/lib/voice-message";

/** `file`: only a copy made to be played. */
let current: { player: AudioPlayer; file: File | null } | null = null;
let request = 0;

export function stopVoiceMessage(): void {
  request += 1;
  const playing = current;
  current = null;
  if (!playing) return;
  // The other sounds of the app keep respecting the silent switch.
  void setAudioModeAsync({ playsInSilentMode: false }).catch(() => undefined);
  try {
    playing.player.pause();
    playing.player.remove();
  } catch {
    // Already released.
  }
  try {
    if (playing.file?.exists) playing.file.delete();
  } catch {
    // The cache is cleaned by the system anyway.
  }
}

/**
 * The audio is written to the cache only while it plays, then removed. A voice the child asked to
 * hear is heard also with the iPhone's silent switch on.
 */
export async function playVoiceMessage(message: VoiceMessage, onFinished?: () => void): Promise<void> {
  stopVoiceMessage();
  const mine = request;
  const file = new File(Paths.cache, `sparkly-voice-${message.recordedAt}.m4a`);
  if (file.exists) file.delete();
  file.create();
  file.write(message.audio, { encoding: "base64" });
  await play(file.uri, file, mine, onFinished);
}

/** A recording kept in the app's own folder: played from there and left in place. */
export async function playVoiceFile(uri: string, onFinished?: () => void): Promise<void> {
  stopVoiceMessage();
  await play(uri, null, request, onFinished);
}

async function play(uri: string, file: File | null, mine: number, onFinished?: () => void): Promise<void> {
  await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => undefined);
  // Closed in the meantime: nothing must start playing on another screen.
  if (mine !== request) {
    if (file?.exists) file.delete();
    return;
  }
  const player = createAudioPlayer(uri);
  current = { player, file };
  player.addListener("playbackStatusUpdate", (status) => {
    if (!status.didJustFinish || current?.player !== player) return;
    stopVoiceMessage();
    onFinished?.();
  });
  player.play();
}
