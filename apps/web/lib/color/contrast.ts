const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const SRGB_LINEAR_THRESHOLD = 0.03928;
const LUMINANCE_OFFSET = 0.05;
const CHANNEL_START = 1;
const CHANNEL_WIDTH = 2;
const HEX_RADIX = 16;
const BYTE_MAX = 255;

export const WCAG_AA_NORMAL_TEXT = 4.5;
export const WHITE = '#ffffff';

export function isHexColor(value: string): boolean {
  return HEX_COLOR.test(value);
}

function channel(hex: string, index: number): number {
  const start = CHANNEL_START + index * CHANNEL_WIDTH;
  const value = Number.parseInt(hex.slice(start, start + CHANNEL_WIDTH), HEX_RADIX) / BYTE_MAX;
  return value <= SRGB_LINEAR_THRESHOLD ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  return 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
}

export function contrastRatio(first: string, second: string): number {
  const [lighter = 0, darker = 0] = [relativeLuminance(first), relativeLuminance(second)].sort(
    (a, b) => b - a,
  );
  return (lighter + LUMINANCE_OFFSET) / (darker + LUMINANCE_OFFSET);
}
