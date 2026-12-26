import { Directory, File, Paths } from "expo-file-system";

import { newNoteId } from "@/lib/dental-notes";
import { homeVoicesRecord, MAX_HOME_READINGS, type HomeReading, type HomeVoices, type SavedReading, type VoicePage } from "@/lib/home-voices";

/** The recordings are the family's data, so they live in the documents and not in the cache. */
const FOLDER = "storie";
export const homeVoicesAvailable = true;

const folder = () => new Directory(Paths.document, FOLDER);
const pageFile = (name: string) => new File(folder(), name);
export const homeVoiceUri = (page: VoicePage): string => pageFile(page.file).uri;

function writePage(audio: string, seconds: number): VoicePage {
  if (!folder().exists) folder().create({ intermediates: true });
  const page = { file: `${newNoteId()}.m4a`, seconds };
  const file = pageFile(page.file);
  file.create();
  file.write(audio, { encoding: "base64" });
  return page;
}

/** After a change is saved: the audio nobody refers to any more, also of an interrupted one. */
function sweep(voices: HomeVoices): void {
  const used = new Set(voices.readings.flatMap((reading) => reading.pages.flatMap((page) => (page ? [page.file] : []))));
  try {
    if (!folder().exists) return;
    for (const entry of folder().list()) if (entry instanceof File && !used.has(entry.name)) entry.delete();
  } catch {
    // The next change tries again.
  }
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * The files are written first and swept last, before the next change starts: an interruption
 * leaves at most a file too many, and a reading that was deleted leaves none.
 */
function change(next: (previous: HomeVoices) => HomeVoices): Promise<HomeVoices> {
  const operation = queue.catch(() => undefined).then(async () => {
    const saved = await homeVoicesRecord.change(next);
    sweep(saved);
    return saved;
  });
  queue = operation;
  return operation;
}

export const saveHomeVoicePage = (reading: Omit<HomeReading, "pages">, index: number, audio: string, seconds: number) => change((previous) => {
  const known = previous.readings.find((item) => item.id === reading.id);
  if (!known && previous.readings.length >= MAX_HOME_READINGS) throw new Error("Troppe storie registrate");
  const current: HomeReading = known ?? { ...reading, pages: [null, null, null, null] };
  const page = writePage(audio, seconds);
  const next = { ...current, pages: current.pages.map((item, at) => (at === index ? page : item)) };
  return { ...previous, readings: known ? previous.readings.map((item) => (item.id === next.id ? next : item)) : [...previous.readings, next] };
});

export const removeHomeReading = (id: string) => change((previous) => ({ ...previous, readings: previous.readings.filter((item) => item.id !== id) }));

/** The audio of every page, for the family file. A lost file leaves its page out. */
export async function saveReadings(): Promise<SavedReading[]> {
  const { readings } = await homeVoicesRecord.load();
  return Promise.all(readings.map(async (reading) => ({
    ...reading,
    pages: await Promise.all(reading.pages.map(async (page) => {
      if (!page || !pageFile(page.file).exists) return null;
      return { audio: await pageFile(page.file).base64(), seconds: page.seconds };
    })),
  })));
}

/** From a family file: the readings missing here, while there is room; the ones here stay. */
export async function addReadings(saved: readonly SavedReading[]): Promise<void> {
  if (!saved.length) return;
  await change((previous) => {
    const missing = saved.filter((reading) => !previous.readings.some((item) => item.id === reading.id)).slice(0, Math.max(0, MAX_HOME_READINGS - previous.readings.length));
    return {
      ...previous,
      readings: [...previous.readings, ...missing.map((reading) => ({ ...reading, pages: reading.pages.map((page) => page && writePage(page.audio, page.seconds)) }))],
    };
  });
}

export function deleteHomeVoiceFiles(): void {
  if (folder().exists) folder().delete();
}
