import { readableTextOn, safeAccentColor } from './color';

describe('widget colors', () => {
  it('RNF-07 picks white text on dark accents and dark text on light accents', () => {
    expect(readableTextOn('#2563eb')).toBe('#ffffff');
    expect(readableTextOn('#000000')).toBe('#ffffff');
    expect(readableTextOn('#ffffff')).toBe('#111827');
    expect(readableTextOn('#facc15')).toBe('#111827');
  });

  it('only lets a six digit lowercase hex color through', () => {
    expect(safeAccentColor('#aabbcc')).toBe('#aabbcc');
    expect(safeAccentColor('red')).toBe('#2563eb');
    expect(safeAccentColor('#AABBCC')).toBe('#2563eb');
    expect(safeAccentColor('#fff;}body{display:none')).toBe('#2563eb');
  });
});
