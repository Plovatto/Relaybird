import { UNKNOWN_ERROR_CODE } from './error-codes';

type ApiErrorInit = Readonly<{
  status: number;
  code: string;
  message?: string;
  details?: Record<string, unknown>;
}>;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor({ status, code, message, details = {} }: ApiErrorInit) {
    super(message ?? code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const UNAUTHENTICATED_CODE = 'UNAUTHENTICATED';

export function isUnauthenticatedError(error: unknown): boolean {
  return error instanceof ApiError && error.code === UNAUTHENTICATED_CODE;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseApiError(status: number, body: unknown): ApiError {
  if (!isRecord(body) || typeof body.code !== 'string') {
    return new ApiError({ status, code: UNKNOWN_ERROR_CODE });
  }
  return new ApiError({
    status,
    code: body.code,
    message: typeof body.message === 'string' ? body.message : undefined,
    details: isRecord(body.details) ? body.details : {},
  });
}
