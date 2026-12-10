export const SESSION_INVALID = 'VISITOR_SESSION_INVALID';
export const WIDGET_DISABLED = 'WIDGET_DISABLED';
export const RATE_LIMITED = 'RATE_LIMITED';
export const NETWORK_ERROR = 'NETWORK_ERROR';

export class VisitorError extends Error {
  readonly code: string;
  readonly retryAfterSeconds: number | undefined;

  constructor(code: string, retryAfterSeconds?: number) {
    super(code);
    this.name = 'VisitorError';
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function codeOf(error: unknown): string {
  return error instanceof VisitorError ? error.code : NETWORK_ERROR;
}
