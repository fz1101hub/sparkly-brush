import type { BrushlingId } from "@/lib/brushlings";

/** Cells of the approved companions sheet (4 per row, 362 px each), one per evolution. */
const CELLS: Record<BrushlingId, readonly number[]> = {
  bloopi: [0, 1, 2],
  spriggo: [3, 4, 5],
  flarello: [6, 7, 8],
  voltuff: [9],
  moonbit: [10],
};
export const CELL_SIZE = 362;

export function creatureCell(id: BrushlingId, stage: number): number {
  const cells = CELLS[id];
  return cells[Math.min(stage, cells.length - 1)] ?? cells[0];
}
