import { bandFileUri } from "@/lib/band-files";
import type { InstrumentId } from "@/lib/brush-band";

/**
 * The music of the band, written here note by note: eight bars in C, eight quavers each, in a loop
 * of about seventeen seconds. Every instrument has its own part on the same chords and the parts
 * are only added together: any of them sound well with any others, and there is no licensed music
 * and no file to download.
 */
export const BAND_RATE = 16_000;
const STEPS_PER_BAR = 8;
const STEP_SAMPLES = Math.round(BAND_RATE * 0.26);

/** MIDI numbers: 60 is the middle C. C, A minor, F, G, then A minor, E minor, F, G. */
const CHORDS = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62], [57, 60, 64], [52, 55, 59], [53, 57, 60], [55, 59, 62]] as const;
const BARS = CHORDS.length;
const STEPS = STEPS_PER_BAR * BARS;
export const LOOP_SAMPLES = STEP_SAMPLES * STEPS;
const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** `at` and `length` in quavers. */
export type Note = { at: number; length: number; note: number; loud?: number };
const everyBar = (part: (chord: (typeof CHORDS)[number], bar: number) => Note[]): Note[] =>
  CHORDS.flatMap((chord, bar) => part(chord, bar).map((note) => ({ ...note, at: note.at + bar * STEPS_PER_BAR })));

/** The tune, a bar a line: note and length. */
const TUNE: readonly (readonly [note: number, length: number])[] = [
  [67, 1], [72, 1], [76, 2], [74, 1], [72, 1], [76, 2],
  [72, 1], [76, 1], [81, 2], [79, 1], [76, 1], [72, 2],
  [69, 1], [72, 1], [77, 2], [76, 1], [74, 1], [72, 2],
  [74, 1], [76, 1], [74, 2], [71, 1], [74, 1], [67, 2],
  [69, 1], [72, 1], [76, 2], [76, 1], [74, 1], [72, 2],
  [71, 1], [74, 1], [79, 2], [76, 1], [74, 1], [71, 2],
  [72, 2], [77, 1], [76, 1], [74, 1], [72, 1], [69, 2],
  [71, 1], [74, 1], [79, 2], [77, 1], [74, 1], [71, 2],
];
function tune(): Note[] {
  let at = 0;
  return TUNE.map(([note, length]) => {
    at += length;
    return { at: at - length, length: length * 0.88, note };
  });
}

const TABLE_SIZE = 2048;
const SINE = Float32Array.from({ length: TABLE_SIZE }, (_, index) => Math.sin((2 * Math.PI * index) / TABLE_SIZE));

/** The same noise every time: a loop must sound alike at each turn, and so must the tests. */
function noise(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 1_073_741_824 - 1;
  };
}

/** Adds a sound to the loop; what is still ringing at the end goes on over the beginning. */
function put(into: Float32Array, sound: Float32Array, at: number, loud = 1): void {
  let position = Math.round(at * STEP_SAMPLES) % LOOP_SAMPLES;
  for (let index = 0; index < sound.length; index += 1) {
    into[position] += sound[index] * loud;
    position += 1;
    if (position === LOOP_SAMPLES) position = 0;
  }
}

type Voice = {
  /** [multiple of the note, loudness] */
  partials: readonly (readonly [number, number])[];
  /** Seconds. */
  attack: number;
  /** Seconds to fall to about a third; 0 for a sound that is held. */
  decay: number;
  /** Seconds after the end of the note. */
  release: number;
  /** How far the note swings. */
  vibrato?: number;
};

function ring({ partials, attack, decay, release, vibrato = 0 }: Voice, frequency: number, seconds: number): Float32Array {
  const held = seconds * BAND_RATE;
  const total = Math.floor(held + release * BAND_RATE);
  const sound = new Float32Array(total);
  for (const [multiple, loud] of partials) {
    // Above half the rate a partial would come back as another note.
    if (frequency * multiple >= BAND_RATE / 2.2) continue;
    const step = (frequency * multiple * TABLE_SIZE) / BAND_RATE;
    // The higher partials of a struck sound die first.
    const fall = decay > 0 ? Math.exp(-Math.sqrt(multiple) / (decay * BAND_RATE)) : 1;
    let phase = 0;
    let level = loud;
    for (let index = 0; index < total; index += 1) {
      sound[index] += SINE[phase | 0] * level;
      level *= fall;
      phase += vibrato ? step * (1 + vibrato * SINE[((index * 5.5 * TABLE_SIZE) / BAND_RATE | 0) % TABLE_SIZE]) : step;
      if (phase >= TABLE_SIZE) phase -= TABLE_SIZE;
    }
  }
  const rise = attack * BAND_RATE;
  for (let index = 0; index < total; index += 1) {
    if (index < rise) sound[index] *= index / rise;
    if (index > held) sound[index] *= Math.max(0, 1 - (index - held) / (release * BAND_RATE));
  }
  return sound;
}

/** A puff of noise: the lower `dark`, the darker it is. */
function puff(seconds: number, rise: number, dark: number, seed: number): Float32Array {
  const total = Math.floor(seconds * BAND_RATE);
  const next = noise(seed);
  let level = 0;
  return Float32Array.from({ length: total }, (_, index) => {
    const at = index / total;
    level += (next() - level) * dark;
    return level * (at < rise ? at / rise : ((1 - at) / (1 - rise)) ** 2);
  });
}

/** The phone's speaker has no real bass: the drum is a little higher than a true one. */
function kick(): Float32Array {
  const total = Math.floor(0.2 * BAND_RATE);
  let phase = 0;
  return Float32Array.from({ length: total }, (_, index) => {
    const at = index / total;
    phase += (95 + 230 * (1 - at) ** 7) / BAND_RATE;
    return Math.sin(2 * Math.PI * phase) * (1 - at) ** 2;
  });
}

const VOICES = {
  guitar: { partials: [[1, 0.6], [2, 0.35], [3, 0.2], [4, 0.1]], attack: 0.004, decay: 0.2, release: 0.08 },
  piano: { partials: [[1, 0.7], [2, 0.18], [3.95, 0.16]], attack: 0.002, decay: 0.22, release: 0.1 },
  coconuts: { partials: [[1, 0.7], [2.4, 0.35]], attack: 0.001, decay: 0.022, release: 0.02 },
  bass: { partials: [[1, 0.5], [2, 0.45], [3, 0.25], [4, 0.12]], attack: 0.008, decay: 0.3, release: 0.06 },
  bird: { partials: [[1, 0.6], [2, 0.08]], attack: 0.05, decay: 0, release: 0.09, vibrato: 0.007 },
  bell: { partials: [[1, 0.45], [2.76, 0.22], [5.4, 0.08]], attack: 0.001, decay: 0.45, release: 0.3 },
  trumpet: { partials: [[1, 0.4], [2, 0.35], [3, 0.28], [4, 0.18], [5, 0.1], [6, 0.05]], attack: 0.03, decay: 0, release: 0.05, vibrato: 0.002 },
  accordion: { partials: [[1, 0.35], [1.006, 0.35], [2, 0.18], [3, 0.16], [4, 0.06]], attack: 0.06, decay: 0, release: 0.09 },
} as const satisfies Partial<Record<InstrumentId, Voice>>;
type Tuned = keyof typeof VOICES;

/** Knocks have no note of the scale: `CLIP` and `CLOP` are the two halves of the coconut. */
const [CLIP, CLOP] = [84, 79];
export const PARTS: Record<Tuned, () => Note[]> = {
  // Down, down-up, up-down-up: the strings one after the other.
  guitar: () => everyBar((chord) => [0, 2, 3, 5, 6, 7].flatMap((at) => chord.map((note, string) => ({ at: at + string * 0.05, length: 0.9, note: note + 12, loud: at === 0 ? 1 : 0.75 })))),
  piano: () => everyBar(([low, middle, high]) => [low, middle, high, low + 12, high, middle, high, low + 12].map((note, at) => ({ at, length: 0.9, note: note + 12, loud: at % 4 === 0 ? 1 : 0.7 }))),
  coconuts: () => everyBar(() => [0, 1.5, 2, 4, 5.5, 6].map((at) => ({ at, length: 0.2, note: at % 2 === 0 ? CLIP : CLOP, loud: at % 4 === 0 ? 1 : 0.7 }))),
  bass: () => everyBar(([low, , high]) => [{ at: 0, length: 2, note: low - 12 }, { at: 3, length: 1, note: low - 12, loud: 0.7 }, { at: 4, length: 2, note: high - 12 }, { at: 6, length: 2, note: low, loud: 0.8 }]),
  bird: () => everyBar(([low, middle, high], bar) => (bar % 2
    ? [{ at: 0, length: 0.7, note: low + 24 }, { at: 1, length: 0.7, note: high + 12 }, { at: 2, length: 1.6, note: low + 24 }, { at: 5, length: 0.7, note: middle + 12 }, { at: 6, length: 1.6, note: high + 12 }]
    : [{ at: 0, length: 2.6, note: high + 12 }, { at: 3, length: 0.7, note: middle + 12 }, { at: 4, length: 3, note: low + 24 }])),
  bell: () => everyBar(([low, , high], bar) => [{ at: 0, length: 2, note: low + 24 }, { at: 4, length: 2, note: high + 24, loud: 0.8 }, ...(bar % 4 === 3 ? [{ at: 6, length: 1, note: low + 36, loud: 0.6 }, { at: 7, length: 1, note: high + 24, loud: 0.6 }] : [])]),
  trumpet: tune,
  accordion: () => everyBar((chord) => chord.flatMap((note) => [{ at: 0, length: 2.7, note }, { at: 3, length: 0.7, note }, { at: 4, length: 3.7, note }])),
};

/** The ones without notes, a list of sounds and of when they come. */
const NOISES: Record<Exclude<InstrumentId, Tuned>, () => { sound: Float32Array; at: number; loud: number }[]> = {
  // «Zum-zum zuuum»: the brush goes back and forth.
  toothbrush: () => {
    const [short, long] = [puff(0.2, 0.35, 0.35, 7), puff(0.46, 0.4, 0.3, 11)];
    return Array.from({ length: BARS * 2 }, (_, half) => half * 4).flatMap((at) => [{ sound: short, at, loud: 0.8 }, { sound: short, at: at + 1, loud: 0.65 }, { sound: long, at: at + 2, loud: 1 }]);
  },
  drum: () => {
    const [low, snap] = [kick(), puff(0.14, 0.02, 0.7, 23)];
    return CHORDS.flatMap((_, bar) => [
      ...[0, 3, 4].map((at) => ({ sound: low, at: at + bar * STEPS_PER_BAR, loud: at === 3 ? 0.6 : 1 })),
      ...[2, 6, ...(bar % 4 === 3 ? [7] : [])].map((at) => ({ sound: snap, at: at + bar * STEPS_PER_BAR, loud: at === 7 ? 0.45 : 0.6 })),
    ]);
  },
};

/** How strong each one is next to the others, on average over the loop. */
const STRENGTH: Record<InstrumentId, number> = {
  toothbrush: 0.045, drum: 0.07, guitar: 0.055, piano: 0.06, coconuts: 0.028, bass: 0.075, bird: 0.055, bell: 0.035, trumpet: 0.07, accordion: 0.045,
};
/** Up to here nothing is cut; the whole band together goes higher and is brought down. */
const TOP = 1.4;

const isTuned = (id: InstrumentId): id is Tuned => id in VOICES;
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
/** Lets the screen move while the music is being made: on a phone it takes a moment. */
function breather(milliseconds = 12): () => Promise<void> {
  let since = Date.now();
  return async () => {
    if (Date.now() - since < milliseconds) return;
    await pause();
    since = Date.now();
  };
}

async function makePart(id: InstrumentId): Promise<Float32Array> {
  const loop = new Float32Array(LOOP_SAMPLES);
  const rest = breather();
  if (isTuned(id)) {
    // Most notes come back: each one is made once.
    const notes = new Map<string, Float32Array>();
    for (const { at, length, note, loud } of PARTS[id]()) {
      const key = `${note} ${length}`;
      const sound = notes.get(key) ?? ring(VOICES[id], hertz(note), (length * STEP_SAMPLES) / BAND_RATE);
      notes.set(key, sound);
      put(loop, sound, at, loud);
      await rest();
    }
  } else for (const { sound, at, loud } of NOISES[id]()) put(loop, sound, at, loud);
  let power = 0;
  for (let index = 0; index < loop.length; index += 1) power += loop[index] ** 2;
  const gain = STRENGTH[id] / Math.sqrt(power / loop.length);
  for (let index = 0; index < loop.length; index += 1) loop[index] *= gain;
  return loop;
}

const parts = new Map<InstrumentId, Promise<Float32Array>>();
/** One loop of one instrument, at its own strength; made once. */
export function partOf(id: InstrumentId): Promise<Float32Array> {
  const part = parts.get(id) ?? makePart(id);
  parts.set(id, part);
  return part;
}

export async function mixOf(ids: readonly InstrumentId[]): Promise<Int16Array> {
  const sum = new Float32Array(LOOP_SAMPLES);
  const rest = breather();
  for (const id of ids) {
    const part = await partOf(id);
    for (let index = 0; index < LOOP_SAMPLES; index += 1) sum[index] += part[index];
    await rest();
  }
  let peak = TOP;
  for (let index = 0; index < LOOP_SAMPLES; index += 1) peak = Math.max(peak, Math.abs(sum[index]));
  const mix = new Int16Array(LOOP_SAMPLES);
  for (let index = 0; index < LOOP_SAMPLES; index += 1) mix[index] = Math.round((sum[index] / peak) * 31_000);
  return mix;
}

function wavBytes(samples: Int16Array): Uint8Array {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const ascii = (offset: number, text: string) => [...text].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
  ascii(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, BAND_RATE, true);
  view.setUint32(28, BAND_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, samples.length * 2, true);
  // Phones and computers keep the low byte first, as the file wants.
  new Int16Array(buffer, 44).set(samples);
  return new Uint8Array(buffer);
}

/**
 * The last music asked for is kept: it is asked for again at every zone and every reward. One file
 * for each number of instruments: the next one is never written over the one that is playing.
 */
function kept(name: string, make: (ids: readonly InstrumentId[]) => Promise<Int16Array>) {
  let last: { key: string; uri: Promise<string> } | null = null;
  return (ids: readonly InstrumentId[]): Promise<string> => {
    const key = ids.join(" ");
    if (last?.key !== key) last = { key, uri: make(ids).then((samples) => bandFileUri(`${name}-${ids.length}`, wavBytes(samples))) };
    return last.uri;
  };
}

/** The loop with these instruments, ready for the player. */
export const bandLoop = kept("banda-giro", mixOf);

/** Four bars, then the first chord once more, that dies away. */
const FINALE_SAMPLES = LOOP_SAMPLES / 2 + STEP_SAMPLES * 4;
export const FINALE_SECONDS = FINALE_SAMPLES / BAND_RATE;

export async function finaleOf(ids: readonly InstrumentId[]): Promise<Int16Array> {
  const mix = await mixOf(ids);
  const finale = mix.slice(0, FINALE_SAMPLES);
  const [end, tail] = [LOOP_SAMPLES / 2, FINALE_SAMPLES - LOOP_SAMPLES / 2];
  for (let index = 0; index < tail; index += 1) finale[end + index] = Math.round(mix[index] * (1 - index / tail) ** 2);
  return finale;
}

/** The whole band for the reward, and a taste of it in the settings: it stops by itself. */
export const bandFinale = kept("banda-finale", finaleOf);
