import fc from 'fast-check';
import {
  contrastRatio,
  isHexColor,
  relativeLuminance,
  WCAG_AA_NORMAL_TEXT,
  WHITE,
} from './contrast';

describe('relativeLuminance', () => {
  it('RF-WID-08 is 0 for black and 1 for white', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
  });
});

describe('contrastRatio', () => {
  it.each([
    ['#000000', '#ffffff', 21],
    ['#ffffff', '#ffffff', 1],
    ['#2563eb', '#ffffff', 5.17],
    ['#767676', '#ffffff', 4.54],
    ['#777777', '#ffffff', 4.48],
    ['#ffff00', '#ffffff', 1.07],
  ])('RF-WID-08 %s on %s is %d:1', (first, second, expected) => {
    expect(contrastRatio(first, second)).toBeCloseTo(expected, 1);
  });

  it('RF-WID-08 passes the AA threshold at #767676 and fails at #777777 against white', () => {
    expect(contrastRatio('#767676', WHITE)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT);
    expect(contrastRatio('#777777', WHITE)).toBeLessThan(WCAG_AA_NORMAL_TEXT);
  });

  it('RF-WID-08 does not depend on the order of the colors and stays between 1 and 21', () => {
    const hex = fc
      .array(fc.integer({ min: 0, max: 255 }), { minLength: 3, maxLength: 3 })
      .map((bytes) => `#${bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')}`);

    fc.assert(
      fc.property(hex, hex, (first, second) => {
        const ratio = contrastRatio(first, second);

        expect(ratio).toBeCloseTo(contrastRatio(second, first), 10);
        expect(ratio).toBeGreaterThanOrEqual(1);
        expect(ratio).toBeLessThanOrEqual(21.0001);
      }),
    );
  });
});

describe('isHexColor', () => {
  it('RF-WID-08 accepts six digit hex colors in either case', () => {
    expect(isHexColor('#2563eb')).toBe(true);
    expect(isHexColor('#2563EB')).toBe(true);
  });

  it.each(['', '2563eb', '#fff', '#2563e', '#2563ebff', '#gggggg', 'red'])(
    'RF-WID-08 rejects %j',
    (value) => {
      expect(isHexColor(value)).toBe(false);
    },
  );
});
