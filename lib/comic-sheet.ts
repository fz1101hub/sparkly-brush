import { creatureFaceSvg, placeSvg, roleSvg, signSvg, tailSvg } from "@/lib/comic-art";
import { BARE_FACES, FACE_CORNER } from "@/lib/comic-faces";
import { balloonOf, type ComicActor, type ComicPanel, type ComicSide } from "@/lib/comics";
import { isBrushlingId } from "@/lib/brushlings";
import { CELL_SIZE, creatureCell } from "@/lib/creature-cells";
import { creaturePicture } from "@/lib/puppet-theatre";
import { escapeHtml } from "@/lib/reports";
import { bookletFontSize } from "@/lib/story-booklet";

/** A picture is 300×200 units; the characters stand on its ground, the words are over them. */
export const PANEL_UNITS = { width: 300, height: 200 } as const;
export const ACTOR = { size: 122, side: 8, bottom: 6 } as const;
export const SIGN_SIZE = 32;
export const BALLOON = { top: 8, side: 12, padding: 7, corner: 17 } as const;
export const TAIL = { width: 28, height: 23.8, side: 44 } as const;
export const PROP = { size: 34, bottom: 8 } as const;
export const PAPER = "#FFFFFF";
export const STORY_PAPER = "#FFF1B8";

/** A4 lying down: two rows of two pictures under the title. */
const SHEET = { width: 840, height: 594 };
const PANEL_WIDTH = 378;
const UNIT = PANEL_WIDTH / PANEL_UNITS.width;
const PANEL_HEIGHT = PANEL_UNITS.height * UNIT;
const GAP = 10;
const LEFT = (SHEET.width - 2 * PANEL_WIDTH - GAP) / 2;
const TOP = 60;

const u = (points: number) => `calc(var(--u)*${+points.toFixed(2)})`;
const at = (left: number, top: number, width: number, height: number) => `left:${u(left)};top:${u(top)};width:${u(width)};height:${u(height)}`;

export type ComicPage = { title: string; by: string; words: readonly string[]; monster: string | null };

function actorHtml(actor: ComicActor, side: ComicSide, monster: string | null): string {
  const size = ACTOR.size * UNIT;
  const left = (side === "left" ? ACTOR.side : PANEL_UNITS.width - ACTOR.side - ACTOR.size) * UNIT;
  const top = (PANEL_UNITS.height - ACTOR.bottom - ACTOR.size) * UNIT;
  const sign = signSvg(actor.face);
  let art: string;
  const drawn = actor.who === "monster" ? monster : null;
  if (isBrushlingId(actor.who)) {
    const cell = creatureCell(actor.who, actor.stage);
    const face = creatureFaceSvg(actor.face, cell);
    const { rect: [x, y, width, height], image } = BARE_FACES[cell];
    const scale = size / CELL_SIZE;
    art = `<img alt="" src="${creaturePicture(actor.who, actor.stage)}" style="${at(0, 0, size, size)}">${face
      ? `<img alt="" src="data:image/jpeg;base64,${image}" style="${at(x * scale, y * scale, width * scale, height * scale)};border-radius:${u(FACE_CORNER * scale)}">${face}`
      : ""}`;
  } else {
    art = drawn ? `<img class="drawn" alt="" src="${escapeHtml(drawn)}" style="${at(size * 0.08, size * 0.12, size * 0.84, size * 0.84)}">` : roleSvg(actor.who, actor.face);
  }
  const signLeft = side === "left" ? 0 : (ACTOR.size - SIGN_SIZE) * UNIT;
  return `<div data-actor="${actor.who}" data-face="${actor.face}" style="${at(left, top, size, size)}"><div class="art${side === "right" && !drawn ? " turned" : ""}">${art}</div>${sign ? `<div class="sign" style="${at(signLeft, 0, SIGN_SIZE * UNIT, SIGN_SIZE * UNIT)}">${sign}</div>` : ""}</div>`;
}

function balloonHtml(panel: ComicPanel, words: string): string {
  const side = balloonOf(panel);
  const width = (PANEL_UNITS.width - 2 * BALLOON.side) * UNIT;
  const tail = side ? `<div class="tail" style="${side}:${u(TAIL.side * UNIT)};bottom:${u(-(TAIL.height - 4) * UNIT)};width:${u(TAIL.width * UNIT)};height:${u(TAIL.height * UNIT)}">${tailSvg(side)}</div>` : "";
  // Nothing said yet: an empty balloon, to write in by hand.
  const style = words ? `font-size:${u(bookletFontSize(words, 18, 54 * UNIT, undefined, width - 4 * BALLOON.padding * UNIT))}` : `height:${u(52 * UNIT)}`;
  return `<div class="balloon ${side ? "said" : "story"}" dir="auto" style="left:${u(BALLOON.side * UNIT)};top:${u(BALLOON.top * UNIT)};width:${u(width)};${style}"><span>${escapeHtml(words)}</span>${tail}</div>`;
}

/** The comic on one A4 page, to hang on the fridge. The measures follow the page, as in the booklet of the stories. */
export function comicSheetHtml(panels: readonly ComicPanel[], { title, by, words, monster }: ComicPage, direction: string, unit: "pt" | "page"): string {
  const rtl = direction === "rtl";
  const pictures = panels.map((panel, index) => {
    // In Arabic the first picture is on the right.
    const column = rtl ? 1 - (index % 2) : index % 2;
    const prop = panel.prop ? `<div class="prop" style="left:${u((PANEL_UNITS.width / 2 - PROP.size) * UNIT)};bottom:${u(PROP.bottom * UNIT)};width:${u(2 * PROP.size * UNIT)};font-size:${u(PROP.size * UNIT)}">${panel.prop}</div>` : "";
    return `<div class="panel" data-panel="${index + 1}" style="${at(LEFT + column * (PANEL_WIDTH + GAP), TOP + Math.floor(index / 2) * (PANEL_HEIGHT + GAP), PANEL_WIDTH, PANEL_HEIGHT)}"><div class="place">${placeSvg(panel.place)}</div>${panel.left ? actorHtml(panel.left, "left", monster) : ""}${panel.right ? actorHtml(panel.right, "right", monster) : ""}${prop}${balloonHtml(panel, words[index])}</div>`;
  }).join("");
  const line = SHEET.width - 2 * LEFT;
  const name = title || by;
  return `<!doctype html><html dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(name)}</title><style>
  @page { size: A4 portrait; margin: 0; }
  :root { --u: ${unit === "pt" ? "1pt" : "max(1.248px, calc(100vw / 595))"}; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #17213A; font-family: -apple-system, Roboto, "Segoe UI", sans-serif; line-height: 1.35; -webkit-text-size-adjust: 100%; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { position: relative; width: ${u(595)}; height: ${u(840)}; overflow: hidden; }
  .sheet { position: absolute; left: ${u(595)}; top: 0; width: ${u(SHEET.width)}; height: ${u(SHEET.height)}; transform-origin: 0 0; transform: rotate(90deg); }
  .sheet div, .art img, .art svg { position: absolute; }
  .place, .art, .place svg, .art svg, .sign svg, .tail svg { width: 100%; height: 100%; }
  .panel { border: ${u(2)} solid #17213A; border-radius: ${u(12)}; overflow: hidden; }
  .turned { transform: scaleX(-1); }
  .drawn { object-fit: cover; border-radius: ${u(18)}; }
  .prop { text-align: center; line-height: 1.2; }
  .balloon { display: flex; align-items: center; justify-content: center; text-align: center; font-weight: 700; padding: ${u(BALLOON.padding * UNIT)} ${u(2 * BALLOON.padding * UNIT)}; border: ${u(2)} solid #17213A; overflow-wrap: anywhere; }
  .said { background: ${PAPER}; border-radius: ${u(BALLOON.corner * UNIT)}; }
  .story { background: ${STORY_PAPER}; border-radius: ${u(4)}; }
</style></head><body><div class="page"><div class="sheet">
  <div dir="auto" style="${at(LEFT, 14, line * (by && title ? 0.68 : 1), 42)};font-weight:800;font-size:${u(bookletFontSize(name, 26, 38, 0.66, line * 0.68))}">${escapeHtml(name)}</div>
  ${title && by ? `<div dir="auto" style="${at(LEFT + line * 0.7, 26, line * 0.3, 26)};text-align:end;font-size:${u(bookletFontSize(by, 14, 22, undefined, line * 0.3))}">${escapeHtml(by)}</div>` : ""}${pictures}</div></div></body></html>`;
}
