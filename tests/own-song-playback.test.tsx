import React, { act } from "react";
import { createRoot, type Root } from "test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Status = { isLoaded: boolean; duration: number };
const mocks = vi.hoisted(() => {
  const make = () => {
    const listeners = new Set<(status: Status) => void>();
    const log: string[] = [];
    return {
      log, listeners, loop: false, volume: 1, isLoaded: false, duration: 0,
      replace(uri: string) {
        log.push(`replace ${uri}`);
        this.isLoaded = false;
      },
      play: () => void log.push("play"),
      pause: () => void log.push("pause"),
      seekTo: async (seconds: number) => void log.push(`seek ${seconds}`),
      addListener: (_name: string, listener: (status: Status) => void) => {
        listeners.add(listener);
        return { remove: () => void listeners.delete(listener) };
      },
    };
  };
  return {
    players: [make(), make()], made: 0,
    brush: { isActive: false, activeElapsed: 0, activeTarget: 120 },
    extras: { calmMode: false, sessionSong: true, creatureVoice: false, serialStory: false, hiddenFeatures: [] as string[], ownSong: { file: "primary--a.mp3", title: "Azzurro" } as { file: string; title: string } | null },
    onPhone: true,
  };
});
vi.mock("expo-audio", async () => {
  const { useState } = await import("react");
  return { useAudioPlayer: () => useState(() => mocks.players[mocks.made++ % 2])[0] };
});
vi.mock("@/contexts/brush-context", () => ({ useBrush: () => mocks.brush }));
vi.mock("@/contexts/extras-context", () => ({ useOptionalExtras: () => ({ extras: mocks.extras }) }));
vi.mock("@/contexts/preferences-context", () => ({ usePreferences: () => ({ ready: true, preferences: { musicEnabled: false, soundsEnabled: true } }) }));
vi.mock("@/lib/theme-provider", () => ({ useThemeContext: () => ({ theme: { id: "adventure" } }) }));
vi.mock("@/lib/session-song", () => ({ sessionSongUri: () => "tune" }));
vi.mock("@/lib/audio-tones", () => ({ BRUSHLINGS_MUSIC_URI: "music", REWARD_CHIME_URI: "chime" }));
vi.mock("@/lib/own-song-files", () => ({ ownSongUri: (song: { file: string } | null) => (song && mocks.onPhone ? `file:///canzoni/${song.file}` : null) }));

import { AudioFeedbackProvider } from "@/contexts/audio-feedback-context";
import { SONG_VOLUME, SONG_VOLUME_UNDER_VOICE } from "@/lib/own-song";

let root: Root;
const music = mocks.players[1];
const draw = (brush: Partial<typeof mocks.brush>) => act(async () => {
  mocks.brush = { ...mocks.brush, ...brush };
  root.render(<AudioFeedbackProvider>{null}</AudioFeedbackProvider>);
});
const news = (duration: number) => act(async () => { for (const listener of [...music.listeners]) listener({ isLoaded: true, duration }); });
const loaded = (duration: number) => {
  Object.assign(music, { isLoaded: true, duration });
  return news(duration);
};

beforeEach(async () => {
  mocks.made = 0;
  mocks.onPhone = true;
  mocks.extras = { ...mocks.extras, calmMode: false, sessionSong: true, creatureVoice: false, ownSong: { file: "primary--a.mp3", title: "Azzurro" } };
  mocks.brush = { isActive: false, activeElapsed: 0, activeTarget: 120 };
  root = createRoot();
  await draw({});
  music.log.length = 0;
});

describe("la vostra canzone durante la spazzolata", () => {
  it("parte con la spazzolata, si abbassa alla fine e tace quando finisce", async () => {
    await draw({ isActive: true });
    expect(music.log).toEqual(["replace file:///canzoni/primary--a.mp3", "play"]);
    expect([music.loop, music.volume]).toEqual([true, SONG_VOLUME]);
    await loaded(200);
    for (const activeElapsed of [1, 60, 114]) await draw({ activeElapsed });
    expect(music.volume).toBe(SONG_VOLUME);
    await draw({ activeElapsed: 117 });
    expect(music.volume).toBeCloseTo(SONG_VOLUME / 2);
    await draw({ activeElapsed: 120 });
    expect(music.volume).toBe(0);
    // One start for the whole brushing, not one a second.
    expect(music.log).toEqual(["replace file:///canzoni/primary--a.mp3", "play"]);
    await draw({ isActive: false, activeElapsed: 0 });
    expect(music.log).toContain("pause");
    expect(music.listeners.size).toBe(0);
  });

  it("dopo una pausa riprende da dove era, una volta sola", async () => {
    await draw({ isActive: true });
    await draw({ activeElapsed: 50 });
    await draw({ isActive: false, activeElapsed: 0 });
    music.log.length = 0;
    await draw({ isActive: true, activeElapsed: 50 });
    await loaded(40);
    await loaded(40);
    expect(music.log).toEqual(["replace file:///canzoni/primary--a.mp3", "play", "seek 10"]);
  });

  it("non prende per sua la durata della musica di prima, che su Android può arrivare in ritardo", async () => {
    await draw({ isActive: true, activeElapsed: 50 });
    await news(2.56);
    await loaded(200);
    expect(music.log).toEqual(["replace file:///canzoni/primary--a.mp3", "play", "seek 50"]);
  });

  it("sta sotto la voce che guida", async () => {
    mocks.extras = { ...mocks.extras, creatureVoice: true };
    await draw({ isActive: true });
    expect(music.volume).toBe(SONG_VOLUME_UNDER_VOICE);
  });

  it("senza il file suona la canzone dell'app, e in modalità calma niente", async () => {
    mocks.onPhone = false;
    await draw({ isActive: true });
    expect(music.log).toEqual(["replace tune", "play"]);
    await draw({ isActive: false });
    music.log.length = 0;
    mocks.onPhone = true;
    mocks.extras = { ...mocks.extras, calmMode: true };
    await draw({ isActive: true });
    expect(music.log.filter((line) => line !== "pause")).toEqual([]);
  });
});
