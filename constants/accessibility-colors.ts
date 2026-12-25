export const LIGHT_CARD_FOREGROUND = "#17213C";
export const LIGHT_CARD_MUTED = "#4B5563";
export const GOLD_TEXT = "#6F5100";
export const GOLD_BUTTON_BACKGROUND = "#825A00";

const READABLE_ACCENTS: Record<string, string> = {
  "#2457D6": "#173F9F",
  "#2E9B67": "#17633F",
  "#55B987": "#17633F",
  "#E76A2C": "#9A3F0D",
  "#B98A00": GOLD_TEXT,
  "#D7A900": GOLD_TEXT,
  "#E8BE38": GOLD_TEXT,
  "#7357C7": "#51369C",
  "#9C86E8": "#51369C",
};

export function readableAccent(accent: string): string {
  return READABLE_ACCENTS[accent.toUpperCase()] ?? LIGHT_CARD_FOREGROUND;
}

function luminance(hex: string): number {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** The first of these #RRGGBB colours with a 4.5:1 contrast on the background, else the last one. */
export function firstReadable(background: string, ...candidates: readonly string[]): string {
  const paper = luminance(background);
  const readable = candidates.find((candidate) => {
    const ink = luminance(candidate);
    return (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05) >= 4.5;
  });
  return readable ?? candidates[candidates.length - 1];
}
