/** The sky of the Moon trip, from the Earth to the Moon, as SVG text in 320×240. */
const START = [58, 176] as const;
const BEND = [120, 40] as const;
const END = [252, 62] as const;

/** Where the rocket is on its curve, and which way it points. */
export function rocketAt(progress: number): { x: number; y: number; turn: number } {
  const t = Math.min(1, Math.max(0, progress));
  const point = (axis: 0 | 1) => (1 - t) ** 2 * START[axis] + 2 * t * (1 - t) * BEND[axis] + t ** 2 * END[axis];
  const slope = (axis: 0 | 1) => 2 * (1 - t) * (BEND[axis] - START[axis]) + 2 * t * (END[axis] - BEND[axis]);
  return { x: point(0), y: point(1), turn: (Math.atan2(slope(1), slope(0)) * 180) / Math.PI + 90 };
}

const STARS = [[24, 30], [70, 64], [96, 22], [150, 96], [184, 26], [206, 120], [300, 24], [292, 128], [30, 112], [126, 128], [244, 150], [174, 160]]
  .map(([x, y], index) => `<circle cx="${x}" cy="${y}" r="${index % 3 ? 1.4 : 2.1}" fill="#FFF6C9"/>`).join("");
const MOON = `<circle cx="272" cy="58" r="34" fill="#E9E6D8"/><g fill="#CFCAB6"><circle cx="262" cy="46" r="7"/><circle cx="284" cy="66" r="9"/><circle cx="262" cy="76" r="5"/><circle cx="288" cy="44" r="4"/></g>`;
const EARTH = `<circle cx="44" cy="238" r="66" fill="#3FA9DC"/><path d="M8 196q18-16 36-12 10 8-2 18-14 4-10 16-14 6-26-2zM66 206q18-6 30 8 8 14 6 26H78q-16-18-12-34z" fill="#7FC65F"/><path d="M2 184q42-20 84 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>`;
const FLAME = `<path d="M-5 14L0 28L5 14z" fill="#FFB02E"/>`;
const ROCKET = `<path d="M-9 6L-16 17L-7 14zM9 6L16 17L7 14z" fill="#E5484D"/><path d="M0-20Q12-6 9 14H-9Q-12-6 0-20z" fill="#fff" stroke="#17213A" stroke-width="2" stroke-linejoin="round"/><circle cx="0" cy="-2" r="4.5" fill="#7CCBFF" stroke="#17213A" stroke-width="2"/>`;
const FLAG = `<path d="M262 30V4" stroke="#17213A" stroke-width="2.5" stroke-linecap="round"/><path d="M263 4h20l-5 6 5 6h-20z" fill="#E5484D"/>`;

export function moonSkySvg(progress: number, landed: boolean): string {
  const { x, y, turn } = rocketAt(progress);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><path d="M0 0h320v240H0z" fill="#161B4B"/>${STARS}${MOON}<path d="M${START.join(" ")}Q${BEND.join(" ")} ${END.join(" ")}" fill="none" stroke="#8FA3E8" stroke-width="2.5" stroke-dasharray="1 8" stroke-linecap="round"/>${EARTH}${landed ? FLAG : ""}<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${landed ? 0 : turn.toFixed(1)})">${landed ? "" : FLAME}${ROCKET}</g></svg>`;
}
