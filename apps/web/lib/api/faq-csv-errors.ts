import { ApiError } from './api-error';

export const FAQ_CSV_COLUMNS = ['question', 'answer', 'file'] as const;

export const FAQ_CSV_REASONS = [
  'missing_column',
  'empty',
  'too_long',
  'too_many_rows',
  'no_rows',
  'malformed',
] as const;

export type FaqCsvRowError = Readonly<{
  row: number;
  column: (typeof FAQ_CSV_COLUMNS)[number];
  reason: (typeof FAQ_CSV_REASONS)[number];
}>;

export type FaqCsvRowErrors = Readonly<{
  rows: readonly FaqCsvRowError[];
  total: number;
}>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readRowError(value: unknown): FaqCsvRowError | undefined {
  if (!isRecord(value) || typeof value.row !== 'number') {
    return undefined;
  }
  const column = FAQ_CSV_COLUMNS.find((candidate) => candidate === value.column);
  const reason = FAQ_CSV_REASONS.find((candidate) => candidate === value.reason);
  return column && reason ? { row: value.row, column, reason } : undefined;
}

export function readFaqCsvRowErrors(error: unknown): FaqCsvRowErrors | undefined {
  if (!(error instanceof ApiError) || error.code !== 'VALIDATION_FAILED') {
    return undefined;
  }
  const { rows: reported, errorCount } = error.details;
  if (!Array.isArray(reported)) {
    return undefined;
  }
  const rows = reported.flatMap((value) => readRowError(value) ?? []);
  if (rows.length === 0) {
    return undefined;
  }
  return {
    rows,
    total: typeof errorCount === 'number' ? Math.max(errorCount, rows.length) : rows.length,
  };
}
