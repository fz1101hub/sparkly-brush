import { bookletFontSize } from "@/lib/story-booklet";
import { escapeHtml } from "@/lib/reports";
import { flagOf, TOUR_LENGTH } from "@/lib/world-tour";

export type PassportStamp = { country: string; city: string; day: string };
export type PassportTexts = { title: string; by: string; count: string };

const COLUMNS = 8;
/** The passport of the journey: one A4 page, a place for each of the eighty stamps. */
export function passportHtml({ title, by, count }: PassportTexts, stamps: readonly PassportStamp[], picture: string, direction: string, unit: "pt" | "page"): string {
  const u = (points: number) => `calc(var(--u)*${points})`;
  const at = (left: number, top: number, width: number, height: number) => `inset-inline-start:${u(left)};top:${u(top)};width:${u(width)};height:${u(height)}`;
  const [width, height] = [60, 63];
  const places = Array.from({ length: TOUR_LENGTH }, (_, index) => {
    const stamp = stamps[index];
    const place = at(36 + (index % COLUMNS) * (width + 6), 146 + Math.floor(index / COLUMNS) * (height + 5), width, height);
    if (!stamp) return `<div class="place" style="${place}">${index + 1}</div>`;
    return `<div class="place stamp" style="${place}"><div style="font-size:${u(20)};line-height:1.15">${flagOf(stamp.country)}</div>
      <b style="font-size:${u(bookletFontSize(stamp.city, 8.5, 21, 0.62, width - 6))}">${escapeHtml(stamp.city)}</b><span style="font-size:${u(6.5)}">${escapeHtml(stamp.day)}</span></div>`;
  }).join("");
  return `<!doctype html><html dir="${direction === "rtl" ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title><style>
  @page { size: A4 portrait; margin: 0; }
  :root { --u: ${unit === "pt" ? "1pt" : "max(1.248px, calc(100vw / 595))"}; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #17213A; font-family: -apple-system, "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif; line-height: 1.25; -webkit-text-size-adjust: 100%; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { position: relative; width: ${u(595)}; height: ${u(840)}; overflow: hidden; }
  .page > * { position: absolute; }
  .title { font-weight: 800; display: flex; flex-direction: column; justify-content: center; gap: ${u(4)}; overflow-wrap: anywhere; }
  .place { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; border: ${u(1)} dashed #7C88A3; border-radius: ${u(12)}; color: #5B6780; font-size: ${u(11)}; }
  .stamp { border: ${u(1.8)} solid #2B5DA8; color: #17213A; background: #F2F7FF; }
  img { object-fit: contain; }
</style></head><body><div class="page">
  <img alt="" src="${escapeHtml(picture)}" style="${at(36, 34, 92, 92)}">
  <div class="title" style="${at(144, 34, 415, 92)}"><div style="font-size:${u(bookletFontSize(title, 26, 58, 0.62, 415))};line-height:1.2">${escapeHtml(title)}</div>
    <div style="font-size:${u(12)};font-weight:600">${escapeHtml([by, count].filter(Boolean).join(" · "))}</div></div>
  ${places}
</div></body></html>`;
}
