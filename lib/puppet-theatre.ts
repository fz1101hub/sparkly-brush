import type { BrushlingId } from "@/lib/brushlings";
import { creatureCell } from "@/lib/creature-cells";
import { CREATURE_PICTURES } from "@/lib/creature-pictures";
import { contentText } from "@/lib/learning/content";
import { escapeHtml } from "@/lib/reports";
import { bookletFontSize } from "@/lib/story-booklet";

/**
 * «Il teatrino da ritagliare»: finger puppets of the creature, the plaque monster and who comes for
 * the teeth, an empty one to draw, and short scenes to act. Each puppet has a strip under it to
 * close around the finger.
 */
export const SCENES = ["lastTooth", "looseTooth", "party"] as const;
export type SceneId = (typeof SCENES)[number];
export type PuppetRole = "creature" | "monster" | "collector";
/** Who says each line: the same in every language, whose files hold only the words. */
export const SCENE_ROLES: Record<SceneId, readonly PuppetRole[]> = {
  lastTooth: ["monster", "creature", "monster", "creature", "monster", "creature", "monster", "collector"],
  looseTooth: ["creature", "collector", "creature", "collector", "monster", "creature", "monster", "collector"],
  party: ["monster", "creature", "monster", "creature", "monster", "collector", "monster", "creature"],
};
export type SceneText = { title: string; lines: readonly [string, string, string, string, string, string, string, string] };
export const SCENE_TEXTS = contentText((pack) => pack.scenes);
/** The same phone voice, higher or lower, so that the three can be told apart. */
export const ROLE_VOICE: Record<PuppetRole, { pitch: number; rate: number }> = {
  creature: { pitch: 1.4, rate: 0.95 },
  monster: { pitch: 0.6, rate: 0.85 },
  collector: { pitch: 1.1, rate: 0.85 },
};

export const creaturePicture = (id: BrushlingId, stage: number) => `data:image/webp;base64,${CREATURE_PICTURES[creatureCell(id, stage)]}`;

const MONSTER = `<svg viewBox="0 0 150 150"><g stroke="#2F6B2A" stroke-width="3" stroke-linejoin="round"><path fill="#8FD16A" d="M75 22c12-16 20 2 30 6s22-4 22 12-2 18 6 30 6 20-6 28-6 24-22 26-18 14-30 14-16-12-30-14-20-8-22-24-14-16-8-30 6-16 4-32 12-14 26-14 18-14 30-2z"/>
<path fill="#6FB64B" d="M40 24 34 6l18 12zM108 22 118 4l4 20z"/><circle cx="56" cy="64" r="17" fill="#fff"/><circle cx="96" cy="64" r="17" fill="#fff"/></g><circle cx="60" cy="67" r="7" fill="#17213A"/><circle cx="92" cy="67" r="7" fill="#17213A"/>
<path d="M48 96q28 24 56 0" fill="#7A2E4D" stroke="#2F6B2A" stroke-width="3" stroke-linejoin="round"/><path d="m62 101 6 8 6-6zM82 104l6 6 5-9z" fill="#fff"/><g fill="#6FB64B"><circle cx="30" cy="88" r="5"/><circle cx="122" cy="92" r="4"/><circle cx="76" cy="38" r="5"/></g></svg>`;
const TOOTH = (x: number, y: number) => `<path transform="translate(${x} ${y})" fill="#fff" stroke="#7C88A3" stroke-width="2.5" stroke-linejoin="round" d="M4 8C4-2 13 1 17 3c4-2 13-5 13 5 0 9-4 11-5 21-1 7-6 6-7 0l-1-7-1 7c-1 6-6 7-7 0C8 19 4 17 4 8z"/>`;
const MOUSE = `<svg viewBox="0 0 150 150"><g stroke="#56617D" stroke-width="3" stroke-linejoin="round"><path fill="none" d="M104 132q36 4 32-24" stroke-linecap="round"/><circle cx="38" cy="38" r="24" fill="#B9C3D6"/><circle cx="112" cy="38" r="24" fill="#B9C3D6"/></g><circle cx="38" cy="38" r="14" fill="#F6C6D2"/><circle cx="112" cy="38" r="14" fill="#F6C6D2"/>
<g stroke="#56617D" stroke-width="3"><ellipse cx="75" cy="122" rx="34" ry="24" fill="#B9C3D6"/><ellipse cx="75" cy="68" rx="42" ry="38" fill="#CFD7E5"/></g><circle cx="59" cy="62" r="6" fill="#17213A"/><circle cx="91" cy="62" r="6" fill="#17213A"/><circle cx="61" cy="60" r="2" fill="#fff"/><circle cx="93" cy="60" r="2" fill="#fff"/>
<ellipse cx="75" cy="78" rx="6" ry="4.5" fill="#E36A87"/><path d="M64 86q11 9 22 0M36 74l18 4M36 88l18-3M114 74l-18 4M114 88l-18-3" fill="none" stroke="#56617D" stroke-width="2.5" stroke-linecap="round"/>${TOOTH(58, 102)}</svg>`;
const FAIRY = `<svg viewBox="0 0 150 150"><g stroke="#6E8FD0" stroke-width="2.5"><path fill="#DDEBFF" d="M66 88C30 52 6 70 14 92s34 18 52 4zM84 88c36-36 60-18 52 4s-34 18-52 4z"/></g><g stroke="#8A4F9E" stroke-width="3" stroke-linejoin="round"><path fill="#C99AE0" d="M75 78 46 142h58z"/></g>
<circle cx="75" cy="50" r="27" fill="#F3C9A5" stroke="#A66B3F" stroke-width="2.5"/><path d="M46 54C40 20 62 14 76 16s36 2 28 38c-6-10-12-18-20-20-10 8-26 8-38 20z" fill="#8B5A2B"/><path d="m60 18 6-12 9 8 9-8 6 12z" fill="#F4C93C" stroke="#B88A10" stroke-width="2"/>
<circle cx="66" cy="54" r="3.6" fill="#17213A"/><circle cx="85" cy="54" r="3.6" fill="#17213A"/><path d="M66 64q9 8 18 0" fill="none" stroke="#A6423F" stroke-width="2.5" stroke-linecap="round"/><path d="M96 104l26-26" stroke="#B88A10" stroke-width="3" stroke-linecap="round"/><path d="m124 62 4 9 10 1-8 7 3 10-9-5-9 5 3-10-8-7 10-1z" fill="#F4C93C" stroke="#B88A10" stroke-width="2" stroke-linejoin="round"/>${TOOTH(58, 98)}</svg>`;

export type PuppetSheetTexts = { title: string; how: string; draw: string; creature: string; monster: string; collector: string };
export type PuppetArt = { creature: string; monster: string | null; fairy: boolean };

const SHEET_WIDTH = 595;
const COLUMN = 240;
const LEFT = (SHEET_WIDTH - 2 * COLUMN) / 2;
/** Enough to go around a grown-up's finger with something left to glue. */
const STRIP = { width: 226, height: 40 };
const FIGURE = { width: 150, height: 190 };
const TOP = 138;
const ROW = 330;

const u = (points: number) => `calc(var(--u)*${points})`;
const at = (left: number, top: number, width: number, height: number) => `left:${u(left)};top:${u(top)};width:${u(width)};height:${u(height)}`;

/** The measures follow the page, as in the booklet of the stories (`storyBookletHtml`). */
function sheetHtml(title: string, direction: string, unit: "pt" | "page", style: string, content: string): string {
  return `<!doctype html><html dir="${direction === "rtl" ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title><style>
  @page { size: A4 portrait; margin: 0; }
  :root { --u: ${unit === "pt" ? "1pt" : "max(1.248px, calc(100vw / 595))"}; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #17213A; font-family: -apple-system, Roboto, "Segoe UI", sans-serif; line-height: 1.35; -webkit-text-size-adjust: 100%; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { position: relative; width: ${u(595)}; height: ${u(840)}; overflow: hidden; }
  .page > * { position: absolute; overflow-wrap: anywhere; }
  ${style}
</style></head><body><div class="page">${content}</div></body></html>`;
}

export function puppetSheetHtml(texts: PuppetSheetTexts, art: PuppetArt, direction: string, unit: "pt" | "page"): string {
  const picture = (source: string) => `<img alt="" src="${escapeHtml(source)}">`;
  const puppets = [
    { role: "creature", name: texts.creature, inside: picture(art.creature) },
    { role: "monster", name: texts.monster, inside: art.monster ? picture(art.monster) : MONSTER },
    { role: "collector", name: texts.collector, inside: art.fairy ? FAIRY : MOUSE },
    { role: "own", name: texts.draw, inside: "" },
  ];
  const nameHeight = 34;
  const drawn = puppets.map(({ role, name, inside }, index) => {
    const left = LEFT + (index % 2) * COLUMN;
    const top = TOP + Math.floor(index / 2) * ROW;
    const figure = left + (COLUMN - FIGURE.width) / 2;
    const strip = left + (COLUMN - STRIP.width) / 2;
    // The figure covers the line above the strip: there the paper stays in one piece.
    return `<div class="strip" style="${at(strip, top + FIGURE.height - 2, STRIP.width, STRIP.height)}"></div>
      <div class="figure" data-puppet="${role}" style="${at(figure, top, FIGURE.width, FIGURE.height)}"><div class="art">${inside}</div>
      <div class="name" dir="auto" style="height:${u(nameHeight)};font-size:${u(bookletFontSize(name, 14, nameHeight, 0.66, FIGURE.width - 16))}">${escapeHtml(name)}</div></div>`;
  }).join("");
  return sheetHtml(texts.title, direction, unit, `
  .figure { border: ${u(1.2)} solid #17213A; border-bottom: 0; border-radius: ${u(75)} ${u(75)} 0 0; padding: ${u(8)}; display: flex; flex-direction: column; background: #FFFFFF; overflow: hidden; }
  .art { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
  .art > * { width: ${u(128)}; height: ${u(128)}; object-fit: contain; }
  .name { display: flex; align-items: center; justify-content: center; text-align: center; font-weight: 800; overflow: hidden; }
  .strip { border: ${u(1.2)} solid #17213A; background: #F1F4FA; }`, `
  <div dir="auto" style="${at(45, 34, 505, 40)};font-size:${u(bookletFontSize(texts.title, 26, 38, 0.66, 505))};font-weight:800">${escapeHtml(texts.title)}</div>
  <div dir="auto" style="${at(45, 76, 505, 54)};font-size:${u(bookletFontSize(texts.how, 12, 52, undefined, 505))}">✂ ${escapeHtml(texts.how)}</div>${drawn}`);
}

/** One scene in large letters, to hold in the hand while acting. */
export function sceneSheetHtml(scene: SceneText, speakers: readonly string[], direction: string, unit: "pt" | "page"): string {
  const width = 505;
  const lines = scene.lines.map((line, index) => ({ who: speakers[index], line }));
  const text = lines.map(({ who, line }) => `${who}: ${line}`).join("\n");
  // The space between two lines of the play is taken off the page before the letters are measured.
  const size = bookletFontSize(text, 22, 640 - lines.length * 12, 0.6, width);
  return sheetHtml(scene.title, direction, unit, `
  .lines { display: flex; flex-direction: column; gap: ${u(12)}; }`, `
  <div dir="auto" style="${at(45, 40, width, 70)};font-size:${u(bookletFontSize(scene.title, 30, 68, 0.66, width))};font-weight:800">${escapeHtml(scene.title)}</div>
  <div class="lines" style="${at(45, 130, width, 660)};font-size:${u(size)}">${lines.map(({ who, line }) => `<div><b><bdi>${escapeHtml(who)}</bdi>:</b> ${escapeHtml(line)}</div>`).join("")}</div>`);
}
