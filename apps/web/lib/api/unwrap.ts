import { parseApiError } from './api-error';

type ApiResult<T> = Readonly<{
  data?: T | undefined;
  error?: unknown;
  response: Response;
}>;

export function unwrapEmpty({ error, response }: ApiResult<unknown>): void {
  if (!response.ok) {
    throw parseApiError(response.status, error);
  }
}

export function unwrap<T>({ data, error, response }: ApiResult<T>): T {
  if (data === undefined) {
    throw parseApiError(response.status, error);
  }
  return data;
}
