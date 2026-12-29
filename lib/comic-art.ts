import type { ComicFace, ComicPlace, ComicSide, DrawnRole } from "@/lib/comics";

/**
 * The drawings of the comic as SVG text, the same on the screen and on paper: places, faces and
 * the puppets' characters. No fonts and no pictures inside, so that every phone draws them alike.
 */
const INK = "#17213A";

/** Where a face is: the middle of the eyes, how far apart they are and how much the head leans. */
type FacePlace = { eyes: readonly [leftX: number, leftY: number, rightX: number, rightY: number]; mouth: readonly [x: number, y: number]; mouthScale?: number };

/** The creatures' eyes and mouth in their 362×362 cell, measured on the artwork. */
export const CREATURE_FACES: readonly FacePlace[] = [
  { eyes: [154, 195, 256, 189], mouth: [208, 222] },
  { eyes: [155, 202, 252, 185], mouth: [209, 224] },
  { eyes: [177, 205, 270, 192], mouth: [229, 227] },
  { eyes: [192, 216, 283, 204], mouth: [241, 239] },
  { eyes: [151, 201, 250, 183], mouth: [206, 222] },
  { eyes: [157, 188, 253, 175], mouth: [210, 211] },
  { eyes: [166, 202, 262, 187], mouth: [220, 225] },
  { eyes: [173, 193, 273, 178], mouth: [229, 216] },
  { eyes: [161, 196, 257, 182], mouth: [214, 219] },
  { eyes: [172, 184, 270, 168], mouth: [226, 208] },
  { eyes: [173, 202, 269, 176], mouth: [228, 217] },
];

const eye = (x: number, width = 20, height = 22) => `<ellipse cx="${x}" cy="0" rx="${width}" ry="${height}" fill="${INK}"/><circle cx="${x + 5}" cy="-9" r="5.5" fill="#fff"/>`;
const line = (path: string, width = 7) => `<path d="${path}" fill="none" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const wide = (pupil: number) => [-50, 50].map((x) => `<ellipse cx="${x}" cy="0" rx="22" ry="25" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="${x}" cy="1" r="${pupil}" fill="${INK}"/>`).join("");
const DROP = (x: number, y: number) => `<path d="M${x} ${y}c9 12 12 17 12 23a12 12 0 0 1-24 0c0-6 3-11 12-23z" fill="#7CCBFF" stroke="#2C7FB8" stroke-width="2.5"/>`;
const SMILE = `<path d="M-22-9q22 8 44-2q0 31-21 31t-23-29z" fill="#5A1020" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M-12 12q12-12 25-1q-4 9-12 9t-13-8z" fill="#FF5C7A"/>`;

/** `eyes`: 100 from one to the other, around the middle; `mouth`: around its centre. */
const FACES: Record<ComicFace, { eyes: string; mouth: string }> = {
  happy: { eyes: eye(-50) + eye(50), mouth: SMILE },
  laugh: { eyes: line("M-70 8Q-50-24-30 8M30 8Q50-24 70 8", 8), mouth: `<path d="M-26-10Q0-4 26-10Q25 28 0 28T-26-10z" fill="#5A1020" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M-15 19Q0 4 15 19Q8 27 0 27T-15 19z" fill="#FF5C7A"/>` },
  wow: { eyes: wide(10) + line("M-68-38q18-12 34-3M34-41q16-9 34 3", 6), mouth: `<ellipse cx="0" cy="8" rx="11" ry="15" fill="#5A1020" stroke="${INK}" stroke-width="3"/>` },
  sad: { eyes: eye(-50, 18, 20) + eye(50, 18, 20) + line("M-72-24L-38-40M72-24L38-40", 7) + DROP(-62, 24), mouth: line("M-17 14Q0-10 17 14") },
  angry: { eyes: eye(-50, 18, 18) + eye(50, 18, 18) + line("M-76-34L-28-14M76-34L28-14", 11), mouth: `<rect x="-22" y="-7" width="44" height="21" rx="8" fill="#fff" stroke="${INK}" stroke-width="4"/>${line("M-20 3.5H20M-11-5V12M0-5V12M11-5V12", 2.5)}` },
  sleepy: { eyes: line("M-70-2Q-50 18-30-2M30-2Q50 18 70-2", 8), mouth: `<ellipse cx="0" cy="6" rx="8" ry="6" fill="#5A1020" stroke="${INK}" stroke-width="2.5"/>` },
  scared: { eyes: wide(5) + line("M-70-30L-36-42M70-30L36-42", 6), mouth: line("M-24 8q6-10 12 0t12 0t12 0t12 0", 6) },
  wink: { eyes: eye(-50) + line("M32 4Q50-18 70 4", 8), mouth: `${line("M-22-6Q2 18 24-8")}<path d="M0 6q14 0 17-6q4 20-7 21t-10-15z" fill="#FF5C7A" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` },
};

/** With a white edge: some places are dark. */
const sign = (path: string, width: number) => `<path d="${path}" fill="none" stroke="#fff" stroke-width="${width + 8}" stroke-linecap="round" stroke-linejoin="round"/>${line(path, width)}`;
/** A sign next to the head, 100×100. */
const SIGNS: Partial<Record<ComicFace, string>> = {
  laugh: sign("M22 48L8 34M42 34L38 12M62 34L74 16", 8),
  wow: `<path d="M38 10h18l-4 42h-10z" fill="#FFC21A" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="47" cy="70" r="9" fill="#FFC21A" stroke="${INK}" stroke-width="4"/>`,
  angry: `<path d="M22 40q18-2 18-20M78 40q-18-2-18-20M22 58q18 2 18 20M78 58q-18 2-18 20" fill="none" stroke="#D7263D" stroke-width="9" stroke-linecap="round"/>`,
  sleepy: sign("M10 62h24l-24 28h24M52 16h34l-34 38h34", 9),
  scared: DROP(30, 14) + DROP(64, 38),
};

function faceMarkup(face: ComicFace, { eyes: [leftX, leftY, rightX, rightY], mouth: [mouthX, mouthY], mouthScale }: FacePlace): string {
  const scale = Math.hypot(rightX - leftX, rightY - leftY) / 100;
  const lean = (Math.atan2(rightY - leftY, rightX - leftX) * 180) / Math.PI;
  const at = (x: number, y: number, size: number) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${lean.toFixed(1)}) scale(${size.toFixed(3)})`;
  return `<g transform="${at((leftX + rightX) / 2, (leftY + rightY) / 2, scale)}">${FACES[face].eyes}</g><g transform="${at(mouthX, mouthY, mouthScale ?? scale)}">${FACES[face].mouth}</g>`;
}

const svg = (width: number, height: number, content: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${content}</svg>`;

/** Over the bare face of a creature; empty for the smile the artwork already has. */
export const creatureFaceSvg = (face: ComicFace, cell: number): string | null => (face === "happy" ? null : svg(362, 362, faceMarkup(face, CREATURE_FACES[cell])));
export const signSvg = (face: ComicFace): string | null => (SIGNS[face] ? svg(100, 100, SIGNS[face]) : null);

const TOOTH = (x: number, y: number) => `<path transform="translate(${x} ${y})" fill="#fff" stroke="#7C88A3" stroke-width="2.5" stroke-linejoin="round" d="M4 8C4-2 13 1 17 3c4-2 13-5 13 5 0 9-4 11-5 21-1 7-6 6-7 0l-1-7-1 7c-1 6-6 7-7 0C8 19 4 17 4 8z"/>`;
/** The puppets' characters without their face, in 150×150. */
const ROLES: Record<DrawnRole, { body: string; face: FacePlace }> = {
  monster: {
    body: `<g stroke="#2F6B2A" stroke-width="3" stroke-linejoin="round"><path fill="#8FD16A" d="M75 22c12-16 20 2 30 6s22-4 22 12-2 18 6 30 6 20-6 28-6 24-22 26-18 14-30 14-16-12-30-14-20-8-22-24-14-16-8-30 6-16 4-32 12-14 26-14 18-14 30-2z"/><path fill="#6FB64B" d="M40 24 34 6l18 12zM108 22 118 4l4 20z"/></g><g fill="#6FB64B"><circle cx="30" cy="88" r="5"/><circle cx="122" cy="92" r="4"/><circle cx="76" cy="34" r="5"/></g>`,
    face: { eyes: [54, 64, 98, 64], mouth: [76, 98], mouthScale: 0.9 },
  },
  mouse: {
    body: `<g stroke="#56617D" stroke-width="3" stroke-linejoin="round"><path fill="none" d="M104 132q36 4 32-24" stroke-linecap="round"/><circle cx="38" cy="38" r="24" fill="#B9C3D6"/><circle cx="112" cy="38" r="24" fill="#B9C3D6"/></g><circle cx="38" cy="38" r="14" fill="#F6C6D2"/><circle cx="112" cy="38" r="14" fill="#F6C6D2"/><g stroke="#56617D" stroke-width="3"><ellipse cx="75" cy="122" rx="34" ry="24" fill="#B9C3D6"/><ellipse cx="75" cy="68" rx="42" ry="38" fill="#CFD7E5"/></g><ellipse cx="75" cy="76" rx="6" ry="4.5" fill="#E36A87"/><path d="M32 78l16 2M34 92l15-4M118 78l-16 2M116 92l-15-4" fill="none" stroke="#56617D" stroke-width="2.5" stroke-linecap="round"/>${TOOTH(58, 106)}`,
    face: { eyes: [58, 60, 92, 60], mouth: [75, 90], mouthScale: 0.46 },
  },
  fairy: {
    body: `<g stroke="#6E8FD0" stroke-width="2.5"><path fill="#DDEBFF" d="M66 88C30 52 6 70 14 92s34 18 52 4zM84 88c36-36 60-18 52 4s-34 18-52 4z"/></g><g stroke="#8A4F9E" stroke-width="3" stroke-linejoin="round"><path fill="#C99AE0" d="M75 78 46 142h58z"/></g><circle cx="75" cy="50" r="27" fill="#F3C9A5" stroke="#A66B3F" stroke-width="2.5"/><path d="M46 54C40 20 62 14 76 16s36 2 28 38c-6-10-12-18-20-20-10 8-26 8-38 20z" fill="#8B5A2B"/><path d="m60 18 6-12 9 8 9-8 6 12z" fill="#F4C93C" stroke="#B88A10" stroke-width="2"/><path d="M96 104l26-26" stroke="#B88A10" stroke-width="3" stroke-linecap="round"/><path d="m124 62 4 9 10 1-8 7 3 10-9-5-9 5 3-10-8-7 10-1z" fill="#F4C93C" stroke="#B88A10" stroke-width="2" stroke-linejoin="round"/>${TOOTH(58, 98)}`,
    face: { eyes: [65, 54, 86, 54], mouth: [75.5, 67], mouthScale: 0.34 },
  },
};
export const roleSvg = (role: DrawnRole, face: ComicFace): string => svg(150, 150, ROLES[role].body + faceMarkup(face, ROLES[role].face));

/** The point of a speech balloon, under the one who speaks; its first 4 lines cover the balloon's edge. */
export const tailSvg = (side: ComicSide): string => {
  const [from, tip, to] = side === "left" ? [12, 4, 34] : [28, 36, 6];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -4 40 34"><path d="M${from}-4V0L${tip} 27L${to} 0V-4z" fill="#fff"/><path d="M${from}-1L${tip} 27L${to}-1" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
};

const star = (x: number, y: number, size = 2) => `<circle cx="${x}" cy="${y}" r="${size}" fill="#FFF6C9"/>`;
const cloud = (x: number, y: number, size = 1) => `<path transform="translate(${x} ${y}) scale(${size})" d="M8 20a10 10 0 0 1 4-19 14 14 0 0 1 26 2 9 9 0 0 1 2 17z" fill="#fff"/>`;
const tree = (x: number, y: number, size = 1) => `<g transform="translate(${x} ${y}) scale(${size})"><path d="M-5 0h10v34H-5z" fill="#8A5A36"/><path d="M0-66l24 36H12l18 32h-60L-12-30h-12z" fill="#3E9B57"/><path d="M0-66l24 36H12l18 32H0z" fill="#348A4C"/></g>`;

/** 300×200, with the ground at the bottom and little in the top half, where the words go. */
const PLACES: Record<ComicPlace, string> = {
  bathroom: `<path d="M0 0h300v200H0z" fill="#CFEFF3"/><path d="M0 30h300M0 60h300M0 90h300M0 120h300M30 0v150M75 0v150M120 0v150M165 0v150M210 0v150M255 0v150" stroke="#B4E1E7" stroke-width="2"/><path d="M0 150h300v50H0z" fill="#8FC9D3"/><path d="M0 150h300" stroke="#6FB2BE" stroke-width="3"/><ellipse cx="150" cy="78" rx="30" ry="36" fill="#F4FCFF" stroke="#E3B04B" stroke-width="5"/><path d="M134 88l22-32M144 96l20-28" stroke="#CDE9F2" stroke-width="4" stroke-linecap="round"/><path d="M112 126h76q-4 26-26 26h-24q-22 0-26-26z" fill="#fff" stroke="#9DB6C2" stroke-width="3"/><path d="M140 152h20v26h-20z" fill="#fff" stroke="#9DB6C2" stroke-width="3"/><path d="M150 126v-12h12" fill="none" stroke="#8C9BA8" stroke-width="5" stroke-linecap="round"/>`,
  bedroom: `<path d="M0 0h300v200H0z" fill="#3C4684"/><path d="M0 152h300v48H0z" fill="#6B5A9C"/><path d="M108 22h84v72h-84z" fill="#1D2450" stroke="#D9B98A" stroke-width="6"/><path d="M150 22v72M108 58h84" stroke="#D9B98A" stroke-width="4"/><path d="M170 34a14 14 0 1 0 12 20 12 12 0 0 1-12-20z" fill="#FFE9A3"/>${star(122, 40)}${star(134, 74)}${star(178, 80, 1.6)}<path d="M96 118h108v44H96z" fill="#F2A7B5"/><path d="M96 134h108v28H96z" fill="#E77F95"/><path d="M96 112q0-8 8-8h30v22H96z" fill="#fff"/><path d="M90 98h8v76h-8zM202 112h8v62h-8z" fill="#A8754A"/>`,
  kitchen: `<path d="M0 0h300v200H0z" fill="#FFE9BF"/><path d="M0 150h300v50H0z" fill="#E2A567"/><path d="M0 170h300M60 150v20M150 150v20M240 150v20M20 170v30M110 170v30M200 170v30M280 170v30" stroke="#C98B4F" stroke-width="2"/><path d="M108 26h84v44h-84z" fill="#B7E3F5" stroke="#fff" stroke-width="6"/><path d="M150 26v44" stroke="#fff" stroke-width="4"/><path d="M104 22h92v12q-11 9-23 0-11 9-23 0-11 9-23 0-12 9-23 0z" fill="#F0705A"/><path d="M92 124h116v10H92z" fill="#B87440"/><path d="M100 134h8v34h-8zM192 134h8v34h-8z" fill="#9A5F32"/><path d="M128 124q0-14 22-14t22 14z" fill="#7FC7A5"/><circle cx="141" cy="108" r="7" fill="#E5484D"/><circle cx="156" cy="106" r="7" fill="#F2B84B"/>`,
  park: `<path d="M0 0h300v200H0z" fill="#BFE8FF"/>${cloud(30, 30, 1.1)}${cloud(214, 46, 0.9)}<circle cx="262" cy="26" r="16" fill="#FFD75E"/><path d="M0 128q70-34 150-8t150-10v90H0z" fill="#9BD77A"/><path d="M0 156q90-18 180-4t120-4v52H0z" fill="#7FC65F"/><path d="M138 146V96M176 146V96" stroke="#C0563F" stroke-width="6"/><path d="M132 98h50" stroke="#C0563F" stroke-width="6" stroke-linecap="round"/><path d="M148 98v34M166 98v34" stroke="#7A8799" stroke-width="2.5"/><path d="M143 132h28v6h-28z" fill="#F2B84B"/><g fill="#fff"><circle cx="112" cy="176" r="4"/><circle cx="196" cy="182" r="4"/><circle cx="150" cy="188" r="4"/></g><g fill="#FFC21A"><circle cx="112" cy="176" r="1.8"/><circle cx="196" cy="182" r="1.8"/><circle cx="150" cy="188" r="1.8"/></g>`,
  beach: `<path d="M0 0h300v200H0z" fill="#A9E4FF"/><circle cx="256" cy="34" r="20" fill="#FFD75E"/>${cloud(24, 34)}<path d="M0 96h300v60H0z" fill="#3FA9DC"/><path d="M0 112q15-8 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0" fill="none" stroke="#8FD6F5" stroke-width="3"/><path d="M0 146q25-12 50 0t50 0 50 0 50 0 50 0 50 0v54H0z" fill="#F7DFA2"/><path d="M150 100l-20-2q6 14 20 14t20-14z" fill="#E5484D"/><path d="M150 98V66l18 26z" fill="#fff" stroke="#D5E3EA" stroke-width="1.5"/><path d="M136 184l5-16h16l5 16z" fill="#F2A33C"/><path d="M137 168h24" stroke="#D9822B" stroke-width="4" stroke-linecap="round"/>`,
  forest: `<path d="M0 0h300v200H0z" fill="#CDEFD2"/>${tree(24, 128, 1.1)}${tree(278, 124, 1.15)}${tree(108, 116, 0.8)}${tree(192, 118, 0.85)}${tree(150, 112, 0.7)}<path d="M0 146q80-16 150-4t150-4v62H0z" fill="#6DBB63"/><path d="M130 200q4-34 18-56h12q-4 30 14 56z" fill="#E3C48E"/><path d="M212 178h8v12h-8z" fill="#F6E7CF"/><path d="M202 180q0-14 14-14t14 14z" fill="#E5484D"/><g fill="#fff"><circle cx="210" cy="174" r="2"/><circle cx="220" cy="172" r="2"/></g>`,
  space: `<path d="M0 0h300v200H0z" fill="#161B4B"/>${star(20, 24)}${star(56, 90, 1.6)}${star(98, 40, 1.4)}${star(132, 96)}${star(170, 30, 1.6)}${star(204, 84, 1.4)}${star(240, 22)}${star(284, 70, 1.6)}${star(268, 118, 1.4)}${star(26, 130, 1.4)}<circle cx="150" cy="86" r="24" fill="#F2A33C"/><path d="M130 78q20 8 42-2M128 92q22 8 44-2" stroke="#D9822B" stroke-width="4" fill="none"/><ellipse cx="150" cy="86" rx="42" ry="9" fill="none" stroke="#FFE2A8" stroke-width="4" transform="rotate(-14 150 86)"/><path d="M0 200V166q70-24 150-18t150 14v38z" fill="#C9CEDF"/><g fill="#AEB5CB"><ellipse cx="60" cy="182" rx="16" ry="5"/><ellipse cx="150" cy="170" rx="11" ry="4"/><ellipse cx="236" cy="184" rx="18" ry="6"/></g>`,
  castle: `<path d="M0 0h300v200H0z" fill="#F6C9A8"/>${cloud(20, 44, 0.9)}${cloud(238, 36, 0.8)}<g fill="#B7A6D9" stroke="#8E7DB5" stroke-width="2.5" stroke-linejoin="round"><path d="M104 154V74h8v-8h8v8h8v-8h8v8h28v-8h8v8h8v-8h8v8h8v80z"/><path d="M92 154V60h28v94zM180 154V60h28v94z"/></g><path d="M88 62l18-34 18 34zM176 62l18-34 18 34z" fill="#E77F95" stroke="#C55B72" stroke-width="2.5" stroke-linejoin="round"/><path d="M136 154v-26a14 14 0 0 1 28 0v26z" fill="#6B4A2F"/><g fill="#FFE9A3"><path d="M101 84a5 5 0 0 1 10 0v12h-10zM189 84a5 5 0 0 1 10 0v12h-10z"/></g><path d="M0 154h300v46H0z" fill="#9CCB7A"/><path d="M134 154h32l14 46h-60z" fill="#E8D3A8"/>`,
};
export const placeSvg = (place: ComicPlace): string => svg(300, 200, PLACES[place]);
