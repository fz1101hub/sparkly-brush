import { escapeHtml } from "@/lib/reports";
import type { SupportedLocale } from "@/lib/locale-types";
import { bookletFontSize } from "@/lib/story-booklet";

/**
 * «La posta del topolino»: a letter for the child and, under it, a small box to cut and fold for
 * the tooth. One A4 sheet; the measures follow the page as in the booklet of the stories.
 */
/** Who comes for the tooth: a fairy in some countries, a mouse in the others. */
const FAIRY: readonly SupportedLocale[] = ["en", "de", "pt", "nl", "pl"];
export const collectorEmoji = (locale: SupportedLocale) => (FAIRY.includes(locale) ? "🧚" : "🐭");

export type MousePostTexts = { hello: string; body: string; sign: string; tooth: string; box: string; fold: string };

const SIDE = 84;
const TAB = 16;
const LEFT = 118;
const TOP = 470;

/** The six sides of the box and its flaps; the lid is on top of the front and stays open. */
function boxNet(): string {
  const x = (column: number) => LEFT + column * SIDE;
  const y = (row: number) => TOP + row * SIDE;
  const face = (column: number, row: number) => `<rect x="${x(column)}" y="${y(row)}" width="${SIDE}" height="${SIDE}" class="fold"/>`;
  const line = (points: number[][], style: string) => `<polyline points="${points.map((point) => point.join(",")).join(" ")}" class="${style}"/>`;
  // The side of a flap towards the box stays open: there it is folded, not cut.
  const flap = (points: number[][]) => line(points, "cut flap");
  const sideFlap = (column: number, row: number, direction: 1 | -1) => {
    const edge = direction === 1 ? x(column + 1) : x(column);
    return flap([[edge, y(row)], [edge + direction * TAB, y(row) + TAB], [edge + direction * TAB, y(row + 1) - TAB], [edge, y(row + 1)]]);
  };
  const flat = (column: number, edge: number, direction: 1 | -1) =>
    flap([[x(column), edge], [x(column) + TAB, edge + direction * TAB], [x(column + 1) - TAB, edge + direction * TAB], [x(column + 1), edge]]);
  const cut = (...corners: [number, number][]) => line(corners.map(([column, row]) => [x(column), y(row)]), "cut");
  return `${sideFlap(1, 0, -1)}${sideFlap(1, 0, 1)}${flat(1, y(0), -1)}${sideFlap(1, 2, -1)}${sideFlap(1, 2, 1)}${flat(1, y(3), 1)}${sideFlap(3, 1, 1)}
    ${face(1, 0)}${[0, 1, 2, 3].map((column) => face(column, 1)).join("")}${face(1, 2)}${cut([2, 1], [4, 1])}${cut([4, 2], [2, 2])}${cut([1, 2], [0, 2], [0, 1], [1, 1])}`;
}

export function mousePostHtml(texts: MousePostTexts, emoji: string, direction: string, unit: "pt" | "page"): string {
  const u = (points: number) => `calc(var(--u)*${points})`;
  const at = (left: number, top: number, width: number, height: number) => `left:${u(left)};top:${u(top)};width:${u(width)};height:${u(height)}`;
  const middle = (column: number, row: number, text: string, size: number) =>
    `<div class="middle" dir="auto" style="${at(LEFT + column * SIDE, TOP + row * SIDE, SIDE, SIDE)};font-size:${u(size)}">${escapeHtml(text)}</div>`;
  const body = bookletFontSize(texts.body, 20, 170, undefined, 440);
  return `<!doctype html><html dir="${direction === "rtl" ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(texts.sign)}</title><style>
  @page { size: A4 portrait; margin: 0; }
  :root { --u: ${unit === "pt" ? "1pt" : "max(1.248px, calc(100vw / 595))"}; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #17213A; font-family: -apple-system, Roboto, "Segoe UI", sans-serif; line-height: 1.35; -webkit-text-size-adjust: 100%; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { position: relative; width: ${u(595)}; height: ${u(840)}; overflow: hidden; }
  .page > * { position: absolute; }
  .letter { background: #FFF9E8; border: ${u(2)} solid #E8BE38; border-radius: ${u(16)}; padding: ${u(20)}; display: flex; flex-direction: column; gap: ${u(12)}; overflow-wrap: anywhere; overflow: hidden; }
  .middle { display: flex; align-items: center; justify-content: center; text-align: center; padding: ${u(5)}; overflow-wrap: anywhere; overflow: hidden; }
  .cut { fill: none; stroke: #17213A; stroke-width: 1.2; } .flap { fill: #F1F4FA; } .fold { fill: #FFFFFF; stroke: #7C88A3; stroke-width: 0.8; stroke-dasharray: 4 3; }
</style></head><body><div class="page"><div class="letter" style="${at(45, 34, 505, 372)}">
  <div style="font-size:${u(12)};color:#56617D">${escapeHtml(texts.tooth)}</div>
  <div style="font-size:${u(bookletFontSize(texts.hello, 28, 80, 0.66, 440))};font-weight:800">${escapeHtml(texts.hello)}</div>
  <div style="font-size:${u(body)}">${escapeHtml(texts.body)}</div>
  <div style="margin-top:auto;font-size:${u(20)};font-weight:800;text-align:end">${escapeHtml(texts.sign)} ${escapeHtml(emoji)}</div></div>
  <div style="${at(45, 414, 505, 34)};font-size:${u(11)}">✂ ${escapeHtml(texts.fold)}</div>
  <svg viewBox="0 0 595 840" style="left:0;top:0;width:${u(595)};height:${u(840)}">${boxNet()}</svg>
  ${middle(1, 0, "🦷", 34)}${middle(1, 1, texts.box, bookletFontSize(texts.box, 14, 70, 0.66, 72))}${middle(0, 1, "⭐", 30)}${middle(2, 1, emoji, 40)}${middle(3, 1, "⭐", 30)}
</div></body></html>`;
}
