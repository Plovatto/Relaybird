import { ApiError, isUnauthenticatedError, parseApiError } from './api-error';
import { UNKNOWN_ERROR_CODE } from './error-codes';

describe('parseApiError', () => {
  it('RF-UI-04 keeps status, code and details from the error body', () => {
    const error = parseApiError(422, {
      code: 'PLAN_LIMIT_REACHED',
      message: 'Plan limit reached',
      details: { limit: 3, used: 3 },
    });

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.code).toBe('PLAN_LIMIT_REACHED');
    expect(error.details).toEqual({ limit: 3, used: 3 });
  });

  it('maps a body without a code to the generic code', () => {
    expect(parseApiError(502, '<html>Bad gateway</html>').code).toBe(UNKNOWN_ERROR_CODE);
    expect(parseApiError(500, undefined).code).toBe(UNKNOWN_ERROR_CODE);
    expect(parseApiError(500, { message: 'no code' }).code).toBe(UNKNOWN_ERROR_CODE);
  });
});

describe('isUnauthenticatedError', () => {
  it('is true only for the UNAUTHENTICATED code', () => {
    expect(isUnauthenticatedError(new ApiError({ status: 401, code: 'UNAUTHENTICATED' }))).toBe(
      true,
    );
    expect(isUnauthenticatedError(new ApiError({ status: 401, code: 'INVALID_CREDENTIALS' }))).toBe(
      false,
    );
    expect(isUnauthenticatedError(new Error('UNAUTHENTICATED'))).toBe(false);
  });
});
