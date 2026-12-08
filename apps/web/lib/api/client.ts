import type { paths } from '@relaybird/api-types';
import createClient from 'openapi-fetch';
import { ApiError } from './api-error';
import { NETWORK_ERROR_CODE } from './error-codes';

type FetchImplementation = (request: Request) => Promise<Response>;

type ApiClientOptions = Readonly<{
  baseUrl?: string | undefined;
  fetch?: FetchImplementation;
}>;

export function createApiClient({ baseUrl, fetch: send }: ApiClientOptions) {
  const guardedFetch: FetchImplementation = async (request) => {
    try {
      return await (send ? send(request) : globalThis.fetch(request));
    } catch {
      throw new ApiError({ status: 0, code: NETWORK_ERROR_CODE });
    }
  };

  return createClient<paths>({ baseUrl, credentials: 'include', fetch: guardedFetch });
}

export const apiClient = createApiClient({ baseUrl: process.env.NEXT_PUBLIC_API_URL });
