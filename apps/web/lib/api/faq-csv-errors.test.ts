import { ApiError } from './api-error';
import { readFaqCsvRowErrors } from './faq-csv-errors';

function validationError(details: Record<string, unknown>) {
  return new ApiError({ status: 400, code: 'VALIDATION_FAILED', details });
}

describe('readFaqCsvRowErrors', () => {
  it('RF-DOC-03 reads the rows and the total reported by the API', () => {
    const error = validationError({
      rows: [{ row: 2, column: 'answer', reason: 'empty' }],
      errorCount: 7,
    });

    expect(readFaqCsvRowErrors(error)).toEqual({
      rows: [{ row: 2, column: 'answer', reason: 'empty' }],
      total: 7,
    });
  });

  it('RF-DOC-03 falls back to the number of rows without a valid total', () => {
    const error = validationError({
      rows: [{ row: 1, column: 'file', reason: 'no_rows' }],
      errorCount: 'many',
    });

    expect(readFaqCsvRowErrors(error)?.total).toBe(1);
  });

  it('RF-DOC-03 drops entries it does not know how to describe', () => {
    const error = validationError({
      rows: [
        { row: 2, column: 'answer', reason: 'empty' },
        { row: 3, column: 'sku', reason: 'empty' },
        { row: 4, column: 'answer', reason: 'unheard_of' },
        { column: 'answer', reason: 'empty' },
        'row 5',
      ],
    });

    expect(readFaqCsvRowErrors(error)?.rows).toEqual([
      { row: 2, column: 'answer', reason: 'empty' },
    ]);
  });

  it.each([
    ['an error without rows', validationError({})],
    ['rows that are not a list', validationError({ rows: 'bad' })],
    ['a list without readable rows', validationError({ rows: [{ row: 'x' }] })],
    [
      'another error code',
      new ApiError({
        status: 422,
        code: 'FILE_TYPE_NOT_ALLOWED',
        details: { rows: [{ row: 2, column: 'answer', reason: 'empty' }] },
      }),
    ],
    ['something that is not an API error', new Error('boom')],
  ])('RF-DOC-03 returns nothing for %s', (_label, error) => {
    expect(readFaqCsvRowErrors(error)).toBeUndefined();
  });
});
