import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * One record for the whole family, kept on this phone: read after any change still being saved,
 * changed one at a time on what is saved now, and announced to the screens that show it (tabs stay
 * mounted). An unreadable record counts as empty.
 */
export type FamilyRecord<T> = {
  load: () => Promise<T>;
  change: (change: (previous: T) => T) => Promise<T>;
  subscribe: (listener: (value: T) => void) => () => void;
};

export function createFamilyRecord<T>(key: string, normalize: (raw: unknown) => T): FamilyRecord<T> {
  let writes: Promise<unknown> = Promise.resolve();
  const listeners = new Set<(value: T) => void>();
  const read = async (): Promise<T> => {
    const raw = await AsyncStorage.getItem(key);
    try {
      return normalize(raw ? JSON.parse(raw) : null);
    } catch {
      return normalize(null);
    }
  };
  return {
    load: () => writes.catch(() => undefined).then(read),
    change(change) {
      const operation = writes.catch(() => undefined).then(async () => {
        const next = normalize(change(await read()));
        await AsyncStorage.setItem(key, JSON.stringify(next));
        for (const listener of listeners) listener(next);
        return next;
      });
      writes = operation;
      return operation;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
