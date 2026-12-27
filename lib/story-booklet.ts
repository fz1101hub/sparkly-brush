import type { FamilyStory } from "@/lib/family-stories";
import { readingDirection } from "@/lib/locale-look";
import { escapeHtml } from "@/lib/reports";

/**
 * «Il libro delle vostre storie»: one story on one side of an A4 sheet, in eight panels. Folded in
 * eight and cut once in the middle it becomes a booklet: cover, five pages, «Fine» and the back.
 */
export type BookletTexts = { by: string; draw: string; end: string; back: string };

const PANEL_WIDTH = 210;
const PANEL_HEIGHT = 297;
const PADDING = 20;
const TEXT_WIDTH = PANEL_WIDTH - 2 * PADDING;
const TEXT_HEIGHT = PANEL_HEIGHT - 2 * PADDING;
const LINE = 1.35;

/** Panels from left to right; those of the upper row are printed upside down. */
export const BOOKLET_ROWS = { ltr: { top: [7, 6, 5, 4], bottom: [8, 1, 2, 3] }, rtl: { top: [4, 5, 6, 7], bottom: [3, 2, 1, 8] } } as const;

/** The largest letters with which the page surely fits, counting them wider than they are. */
export function bookletFontSize(text: string, largest = 18): number {
  for (let size = largest; size > 7; size -= 0.5) {
    const perLine = Math.floor(TEXT_WIDTH / (size * 0.57));
    const lines = text.split("\n").reduce((total, line) => total + Math.max(1, Math.ceil([...line].length / perLine)), 0);
    if (lines * size * LINE <= TEXT_HEIGHT) return size;
  }
  return 7;
}

const PAGES_INSIDE = 5;
/** null: a page to draw on. With few pages to read, one to draw comes after each. */
export function bookletPages(pages: readonly string[]): (string | null)[] {
  const read = pages.slice(0, PAGES_INSIDE);
  const alternate = PAGES_INSIDE - read.length >= read.length - 1;
  const inside: (string | null)[] = alternate ? read.flatMap((page) => [page, null]) : [...read];
  return Array.from({ length: PAGES_INSIDE }, (_, index) => inside[index] ?? null);
}

/**
 * `unit`: how long one point of the sheet is. The browsers know points; the phones' printing does
 * not measure them alike, and there the page itself is the measure.
 */
export function storyBookletHtml(story: FamilyStory, author: string, emoji: string, texts: BookletTexts, unit: "pt" | "page"): string {
  const direction = readingDirection(story.locale);
  const say = (text: string, size: number, style = "") => `<div dir="auto" style="font-size:calc(var(--u)*${size});${style}">${escapeHtml(text)}</div>`;
  const inside = bookletPages(story.pages).map((page) => (page === null
    ? `<div class="draw">${say(texts.draw, 10)}</div>`
    : `<div class="read" dir="auto" style="font-size:calc(var(--u)*${bookletFontSize(page)})">${escapeHtml(page)}</div>`));
  const panels = [
    `<div class="middle">${say(story.title, bookletFontSize(story.title, 24), "font-weight:800")}${say(emoji, 56)}${author ? say(texts.by, 14) : ""}</div>`,
    ...inside,
    `<div class="middle">${say(texts.end, 26, "font-weight:800")}${say(emoji, 40)}</div>`,
    `<div class="middle">${say(texts.back, 10)}</div>`,
  ];
  const { top, bottom } = BOOKLET_ROWS[direction];
  const row = (numbers: readonly number[], upper: boolean) => numbers
    .map((number, column) => `<div class="panel${upper ? " upper" : ""}" data-page="${number}" style="left:calc(var(--u)*${column * PANEL_WIDTH});top:calc(var(--u)*${upper ? 0 : PANEL_HEIGHT})">${panels[number - 1]}</div>`)
    .join("");
  const u = (points: number) => `calc(var(--u)*${points})`;
  return `<!doctype html><html dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(story.title)}</title><style>
  @page { size: A4 portrait; margin: 0; }
  :root { --u: ${unit === "pt" ? "1pt" : "calc(100vw / 595)"}; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #17213A; font-family: -apple-system, Roboto, "Segoe UI", sans-serif; line-height: ${LINE}; -webkit-text-size-adjust: 100%; }
  .page { position: relative; width: ${u(595)}; height: ${u(840)}; overflow: hidden; }
  .sheet { position: absolute; left: ${u(595)}; top: 0; width: ${u(840)}; height: ${u(594)}; transform-origin: 0 0; transform: rotate(90deg); }
  .panel { position: absolute; width: ${u(PANEL_WIDTH)}; height: ${u(PANEL_HEIGHT)}; padding: ${u(PADDING)}; border: ${u(0.4)} solid #D5DBE8; overflow: hidden; }
  .upper { transform: rotate(180deg); }
  .middle { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: ${u(14)}; overflow-wrap: anywhere; }
  .read { height: 100%; white-space: pre-wrap; overflow-wrap: anywhere; }
  .draw { height: 100%; border: ${u(1)} dashed #AEB8CC; border-radius: ${u(10)}; padding: ${u(8)}; color: #56617D; text-align: center; }
  .cut { position: absolute; left: ${u(PANEL_WIDTH)}; top: ${u(PANEL_HEIGHT - 0.75)}; width: ${u(2 * PANEL_WIDTH)}; border-top: ${u(1.5)} dashed #17213A; }
</style></head><body><div class="page"><div class="sheet">${row(top, true)}${row(bottom, false)}<div class="cut"></div></div></div></body></html>`;
}
