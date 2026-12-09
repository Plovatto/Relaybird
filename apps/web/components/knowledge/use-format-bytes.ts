'use client';

import { useFormatter } from 'next-intl';
import { toByteSize } from '@/lib/format/byte-size';

export function useFormatBytes() {
  const format = useFormatter();

  return (bytes: number) => {
    const { value, unit } = toByteSize(bytes);
    return format.number(value, {
      style: 'unit',
      unit,
      unitDisplay: 'short',
      maximumFractionDigits: unit === 'byte' ? 0 : 1,
    });
  };
}
