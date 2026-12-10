const HEX_COLOR = /^#[0-9a-f]{6}$/;
const LIGHT_TEXT = '#ffffff';
const DARK_TEXT = '#111827';
const DEFAULT_COLOR = '#2563eb';

function channel(hex: string, start: number): number {
  const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

export function safeAccentColor(color: string): string {
  return HEX_COLOR.test(color) ? color : DEFAULT_COLOR;
}

export function readableTextOn(color: string): string {
  const light = 1.05 / (luminance(safeAccentColor(color)) + 0.05);
  const dark = (luminance(safeAccentColor(color)) + 0.05) / (luminance(DARK_TEXT) + 0.05);
  return light >= dark ? LIGHT_TEXT : DARK_TEXT;
}
