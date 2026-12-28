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
    extras: { calmMode: false, sessionSong: true, creatureVoice: false, serialStory: false, hiddenFeatures: [] as string[], ownSong: { file: "primary--a.mp3", title: "Azzurro" } as { file: string; title: string } | null, band: { since: 1 as number | null, players: [] as string[], plays: [] as string[] }, commentator: null as string | null },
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
vi.mock("@/lib/band-sound", () => ({ FINALE_SECONDS: 0.02, bandLoop: async (ids: string[]) => `band ${ids.length}`, bandFinale: async (ids: string[]) => `finale ${ids.length}` }));
vi.mock("@/lib/session-song", () => ({ sessionSongUri: () => "tune" }));
vi.mock("@/lib/audio-tones", () => ({ BRUSHLINGS_MUSIC_URI: "music", REWARD_CHIME_URI: "chime" }));
vi.mock("@/lib/own-song-files", () => ({ ownSongUri: (song: { file: string } | null) => (song && mocks.onPhone ? `file:///canzoni/${song.file}` : null) }));

import { AudioFeedbackProvider, useAudioFeedback } from "@/contexts/audio-feedback-context";

let root: Root;
const [effects, music] = mocks.players;
let sounds: ReturnType<typeof useAudioFeedback>;
function Inside() {
  sounds = useAudioFeedback();
  return null;
}
const draw = (brush: Partial<typeof mocks.brush>) => act(async () => {
  mocks.brush = { ...mocks.brush, ...brush };
  root.render(<AudioFeedbackProvider><Inside /></AudioFeedbackProvider>);
});
const later = (milliseconds: number) => act(async () => { await new Promise((done) => setTimeout(done, milliseconds)); });

beforeEach(async () => {
  mocks.made = 0;
  mocks.onPhone = true;
  mocks.extras = { ...mocks.extras, calmMode: false, sessionSong: true, creatureVoice: false, ownSong: { file: "primary--a.mp3", title: "Azzurro" }, band: { since: 1, players: [], plays: [] }, commentator: null };
  mocks.brush = { isActive: false, activeElapsed: 0, activeTarget: 120 };
  root = createRoot();
  await draw({});
  music.log.length = 0;
  effects.log.length = 0;
});

describe("la banda durante la spazzolata", () => {
  it("suona al posto della canzone, uno strumento in più a ogni zona", async () => {
    await draw({ isActive: true });
    expect(music.log).toEqual(["replace band 1", "play"]);
    expect(music.loop).toBe(true);
    for (const activeElapsed of [1, 15, 29]) await draw({ activeElapsed });
    expect(music.log).toHaveLength(2);
    for (const activeElapsed of [30, 60, 90, 120]) await draw({ activeElapsed });
    expect(music.log.filter((line) => line.startsWith("replace"))).toEqual(["replace band 1", "replace band 2", "replace band 3", "replace band 4"]);
    // Never a silence between one zone and the next.
    expect(music.log).not.toContain("pause");
    await draw({ isActive: false, activeElapsed: 0 });
    expect(music.log.at(-1)).toBe("pause");
  });

  it("si abbassa quando qualcuno parla", async () => {
    await draw({ isActive: true });
    const loud = music.volume;
    mocks.extras = { ...mocks.extras, commentator: "sport" };
    await draw({});
    expect(music.volume).toBeLessThan(loud);
  });

  it("il finale è di tutta la banda e un nuovo strumento non lo fa ripartire", async () => {
    await act(async () => sounds.playReward());
    expect(effects.log).toEqual(["replace finale 4", "play"]);
    expect(sounds.bandPlaying).toBe(true);
    mocks.extras = { ...mocks.extras, band: { since: 1, players: [], plays: ["a", "b", "c"] } };
    const before = sounds.playReward;
    await draw({});
    expect(sounds.playReward).toBe(before);
    expect(effects.log.filter((line) => line.startsWith("replace"))).toHaveLength(1);
    await later(60);
    expect(sounds.bandPlaying).toBe(false);
  });

  it("una nuova spazzolata ferma il finale, e finita quella non riparte", async () => {
    await act(async () => sounds.playReward());
    await draw({ isActive: true });
    expect(effects.log.at(-1)).toBe("pause");
    await draw({ isActive: false });
    expect(sounds.bandPlaying).toBe(false);
    expect(effects.log.filter((line) => line === "play")).toHaveLength(1);
  });

  it("spenta o in modalità tranquilla lascia posto al resto", async () => {
    mocks.extras = { ...mocks.extras, band: { since: null, players: [], plays: [] } };
    await draw({ isActive: true });
    expect(music.log[0]).toBe("replace file:///canzoni/primary--a.mp3");
    await draw({ isActive: false });
    await act(async () => sounds.playReward());
    expect(effects.log).toEqual(["replace chime", "play"]);
    mocks.extras = { ...mocks.extras, calmMode: true, band: { since: 1, players: [], plays: [] } };
    effects.log.length = 0;
    music.log.length = 0;
    await draw({ isActive: true });
    expect(music.log.some((line) => line.startsWith("replace"))).toBe(false);
    await draw({ isActive: false });
    await act(async () => sounds.playReward());
    expect(effects.log).toEqual([]);
  });
});
