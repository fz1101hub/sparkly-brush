import { beforeEach, describe, expect, it, vi } from "vitest";

const disk = vi.hoisted(() => ({ files: new Map<string, Uint8Array>(), full: false }));
vi.mock("expo-file-system", () => ({
  Paths: { cache: "file:///cache" },
  File: class {
    uri: string;
    constructor(...parts: string[]) { this.uri = parts.join("/"); }
    get exists() { return disk.files.has(this.uri); }
    delete() { disk.files.delete(this.uri); }
    create() {
      if (disk.full) throw new Error("ENOSPC");
      if (this.exists) throw new Error("exists");
      disk.files.set(this.uri, new Uint8Array());
    }
    write(content: Uint8Array) { disk.files.set(this.uri, content); }
  },
}));

import { bandFileUri } from "@/lib/band-files.native";

describe("la musica della banda sul telefono", () => {
  beforeEach(() => {
    disk.files.clear();
    disk.full = false;
  });

  it("riusa sempre lo stesso file", () => {
    expect(bandFileUri("banda-giro-2", Uint8Array.of(1, 2))).toBe("file:///cache/banda-giro-2.wav");
    expect(bandFileUri("banda-giro-2", Uint8Array.of(3))).toBe("file:///cache/banda-giro-2.wav");
    expect([...disk.files.values()]).toEqual([Uint8Array.of(3)]);
  });

  it("senza spazio suona lo stesso", () => {
    disk.full = true;
    expect(bandFileUri("banda-giro-2", Uint8Array.of(1, 2))).toBe("data:audio/wav;base64,AQI=");
  });
});
