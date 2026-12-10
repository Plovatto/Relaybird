import type { WidgetDictionary } from '../dictionary';
import { RATE_LIMITED } from './visitor-error';

const SECONDS_PER_MINUTE = 60;

export function formatRetryTime(seconds: number): string {
  return seconds < SECONDS_PER_MINUTE
    ? `${Math.max(1, Math.ceil(seconds))} s`
    : `${Math.ceil(seconds / SECONDS_PER_MINUTE)} min`;
}

export function describeError(
  error: Readonly<{ code: string; retryAfterSeconds?: number | undefined }>,
  dictionary: WidgetDictionary,
): string {
  if (error.code !== RATE_LIMITED) {
    return dictionary.errorGeneric;
  }
  return error.retryAfterSeconds === undefined
    ? dictionary.errorRateLimited
    : dictionary.errorRateLimitedRetry.replace('{time}', formatRetryTime(error.retryAfterSeconds));
}
