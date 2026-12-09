export type ByteUnit = 'byte' | 'kilobyte' | 'megabyte' | 'gigabyte';

const STEP = 1024;
const UNITS: readonly ByteUnit[] = ['byte', 'kilobyte', 'megabyte', 'gigabyte'];

export function toByteSize(bytes: number): Readonly<{ value: number; unit: ByteUnit }> {
  let value = Math.max(0, bytes);
  let index = 0;
  while (value >= STEP && index < UNITS.length - 1) {
    value /= STEP;
    index += 1;
  }
  return { value, unit: UNITS[index] ?? 'byte' };
}
