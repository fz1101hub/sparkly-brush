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

/** Capitals are wider, and children often write everything with them. */
const lettersIn = (word: string) => [...word].reduce((total, letter) => total + (letter === letter.toLowerCase() ? 1 : 1.3), 0);
/** How many lines a text takes: words are not broken, unless one is longer than a line. */
function linesOf(text: string, perLine: number): number {
  let lines = 0;
  for (const paragraph of text.split("\n")) {
    lines += 1;
    let used = 0;
    for (const word of paragraph.split(" ")) {
      let length = lettersIn(word);
      if (used && used + 1 + length > perLine) {
        lines += 1;
        used = 0;
      }
      for (; length > perLine; length -= perLine) lines += 1;
      used += (used ? 1 : 0) + length;
    }
  }
  return lines;
}

/** How wide a letter is, for its size: more than it is on average, as every phone has its own. */
const LETTER = 0.57;
const BOLD_LETTER = 0.66;

/** The largest letters with which the text surely fits in `height`. */
export function bookletFontSize(text: string, largest = 18, height = TEXT_HEIGHT, letter = LETTER, width = TEXT_WIDTH): number {
  for (let size = largest; size > 7; size -= 0.5) {
    if (linesOf(text, Math.floor(width / (size * letter))) * size * LINE <= height) return size;
  }
  return 7;
}

const GAP = 14;
const COVER_EMOJI = 56;
const COVER_AUTHOR = 14;
/** The title shares the cover with the creature and with the name of who wrote the story. */
export function coverTitleSize(title: string, by: string): number {
  const author = by ? linesOf(by, Math.floor(TEXT_WIDTH / (COVER_AUTHOR * LETTER))) * COVER_AUTHOR * LINE + GAP : 0;
  return bookletFontSize(title, 24, TEXT_HEIGHT - COVER_EMOJI * LINE - GAP - author, BOLD_LETTER);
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
 * not measure them alike, and there the page itself is the measure. The iPhone lays a page out a
 * quarter wider than its points and makes it smaller, but goes on counting `vw` on the points: there
 * the least measure counts (a hair under 1.25, so that the sheet is never too wide for the page).
 */
export function storyBookletHtml(story: FamilyStory, author: string, emoji: string, texts: BookletTexts, unit: "pt" | "page"): string {
  const direction = readingDirection(story.locale);
  const say = (text: string, size: number, style = "") => `<div dir="auto" style="font-size:calc(var(--u)*${size});${style}">${escapeHtml(text)}</div>`;
  const inside = bookletPages(story.pages).map((page) => (page === null
    ? `<div class="draw">${say(texts.draw, 10)}</div>`
    : `<div class="read" dir="auto" style="font-size:calc(var(--u)*${bookletFontSize(page)})">${escapeHtml(page)}</div>`));
  const panels = [
    `<div class="middle">${say(story.title, coverTitleSize(story.title, author && texts.by), "font-weight:800")}${say(emoji, COVER_EMOJI)}${author ? say(texts.by, COVER_AUTHOR) : ""}</div>`,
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
  :root { --u: ${unit === "pt" ? "1pt" : "max(1.248px, calc(100vw / 595))"}; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #17213A; font-family: -apple-system, Roboto, "Segoe UI", sans-serif; line-height: ${LINE}; -webkit-text-size-adjust: 100%; }
  .page { position: relative; width: ${u(595)}; height: ${u(840)}; overflow: hidden; }
  .sheet { position: absolute; left: ${u(595)}; top: 0; width: ${u(840)}; height: ${u(594)}; transform-origin: 0 0; transform: rotate(90deg); }
  .panel { position: absolute; width: ${u(PANEL_WIDTH)}; height: ${u(PANEL_HEIGHT)}; padding: ${u(PADDING)}; border: ${u(0.4)} solid #D5DBE8; overflow: hidden; }
  .upper { transform: rotate(180deg); }
  .middle { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: ${u(GAP)}; overflow-wrap: anywhere; }
  .read { height: 100%; white-space: pre-wrap; overflow-wrap: anywhere; }
  .draw { height: 100%; border: ${u(1)} dashed #AEB8CC; border-radius: ${u(10)}; padding: ${u(8)}; color: #56617D; text-align: center; }
  .cut { position: absolute; left: ${u(PANEL_WIDTH)}; top: ${u(PANEL_HEIGHT - 0.75)}; width: ${u(2 * PANEL_WIDTH)}; border-top: ${u(1.5)} dashed #17213A; }
</style></head><body><div class="page"><div class="sheet">${row(top, true)}${row(bottom, false)}<div class="cut"></div></div></div></body></html>`;
}
