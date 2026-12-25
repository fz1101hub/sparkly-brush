import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const FONTS = join(__dirname, "../assets/fonts");

/** PostScript name (nameID 6) from the `name` table of a TrueType file. */
function postScriptName(file: string): string {
  const data = readFileSync(join(FONTS, file));
  const tables = data.readUInt16BE(4);
  for (let index = 0; index < tables; index += 1) {
    const entry = 12 + index * 16;
    if (data.toString("latin1", entry, entry + 4) !== "name") continue;
    const table = data.readUInt32BE(entry + 8);
    const strings = table + data.readUInt16BE(table + 4);
    for (let record = 0; record < data.readUInt16BE(table + 2); record += 1) {
      const at = table + 6 + record * 12;
      if (data.readUInt16BE(at + 6) !== 6) continue;
      const start = strings + data.readUInt16BE(at + 10);
      const bytes = Buffer.from(data.subarray(start, start + data.readUInt16BE(at + 8)));
      return data.readUInt16BE(at) === 1 ? bytes.toString("latin1") : bytes.swap16().toString("utf16le");
    }
  }
  throw new Error(`No PostScript name in ${file}`);
}

describe("fonts", () => {
  // iOS registers fonts by PostScript name: with two equal names only one weight would show.
  it("gives every font file its own PostScript name", () => {
    const names = readdirSync(FONTS).filter((file) => file.endsWith(".ttf")).map(postScriptName);
    expect(names.length).toBeGreaterThan(5);
    expect(new Set(names).size).toBe(names.length);
  });
});
