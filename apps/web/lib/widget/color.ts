import { contrastRatio } from '../color/contrast';

const HEX_COLOR = /^#[0-9a-f]{6}$/;
const LIGHT_TEXT = '#ffffff';
const DARK_TEXT = '#111827';
const DEFAULT_COLOR = '#2563eb';

export function safeAccentColor(color: string): string {
  return HEX_COLOR.test(color) ? color : DEFAULT_COLOR;
}

export function readableTextOn(color: string): string {
  const accent = safeAccentColor(color);
  return contrastRatio(accent, LIGHT_TEXT) >= contrastRatio(accent, DARK_TEXT)
    ? LIGHT_TEXT
    : DARK_TEXT;
}
