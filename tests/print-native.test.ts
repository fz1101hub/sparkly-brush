import { beforeEach, describe, expect, it, vi } from "vitest";

const print = vi.hoisted(() => ({ printAsync: vi.fn(), printToFileAsync: vi.fn() }));
vi.mock("expo-print", () => print);
const disk = vi.hoisted(() => ({ files: new Set<string>(), shared: [] as { uri: string; ready: boolean }[] }));
vi.mock("expo-sharing", () => ({ shareAsync: async (uri: string) => void disk.shared.push({ uri, ready: disk.files.has(uri) }) }));
vi.mock("expo-file-system", () => ({
  Paths: { cache: "file:///cache" },
  File: class {
    uri: string;
    constructor(...parts: string[]) { this.uri = parts.join("/"); }
    get exists() { return disk.files.has(this.uri); }
    delete() { disk.files.delete(this.uri); }
    // Like the native one, it takes a while.
    async move(target: { uri: string }) {
      await new Promise((done) => setTimeout(done, 5));
      disk.files.delete(this.uri);
      disk.files.add(target.uri);
    }
  },
}));

import { printHtml, printSheet, sharePdf } from "@/lib/print.native";

const failure = (code: string) => Object.assign(new Error(code), { code });

describe("stampa dal telefono", () => {
  beforeEach(() => {
    print.printAsync.mockReset().mockResolvedValue(undefined);
    print.printToFileAsync.mockReset().mockResolvedValue({ uri: "file:///cache/Print/a.pdf" });
  });

  it("chi chiude la finestra di stampa non ha sbagliato niente", async () => {
    print.printAsync.mockRejectedValueOnce(failure("ERR_PRINT_INCOMPLETE"));
    await expect(printHtml("<p>")).resolves.toBeUndefined();
    print.printAsync.mockRejectedValueOnce(failure("ERR_PRINTING_JOB_FAILED"));
    await expect(printHtml("<p>")).rejects.toThrow("ERR_PRINTING_JOB_FAILED");
  });

  it("il PDF si manda quando è al suo posto, con il suo nome", async () => {
    disk.files.add("file:///cache/Print/a.pdf");
    await sharePdf("<p>", "rapporto.pdf", "Rapporto");
    expect(disk.shared).toEqual([{ uri: "file:///cache/sparkly-share-rapporto.pdf", ready: true }]);
  });

  it("il libretto riempie un foglio A4 senza margini", async () => {
    await printSheet("<p>");
    expect(print.printToFileAsync).toHaveBeenCalledWith({ html: "<p>", width: 595, height: 842, margins: { top: 0, right: 0, bottom: 0, left: 0 } });
    expect(print.printAsync).toHaveBeenCalledWith({ uri: "file:///cache/Print/a.pdf" });
  });
});
