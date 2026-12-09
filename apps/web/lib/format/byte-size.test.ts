import { toByteSize } from './byte-size';

describe('toByteSize', () => {
  it('RNF-08 keeps small values in bytes', () => {
    expect(toByteSize(512)).toEqual({ value: 512, unit: 'byte' });
  });

  it('RNF-08 scales to kilobytes, megabytes and gigabytes', () => {
    expect(toByteSize(2048)).toEqual({ value: 2, unit: 'kilobyte' });
    expect(toByteSize(5 * 1024 * 1024)).toEqual({ value: 5, unit: 'megabyte' });
    expect(toByteSize(3 * 1024 ** 3)).toEqual({ value: 3, unit: 'gigabyte' });
  });

  it('RNF-08 never goes below zero or past gigabytes', () => {
    expect(toByteSize(-5)).toEqual({ value: 0, unit: 'byte' });
    expect(toByteSize(2048 * 1024 ** 3).unit).toBe('gigabyte');
  });
});
