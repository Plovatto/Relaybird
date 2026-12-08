import { ApiError, parseApiError } from './api-error';
import { createApiClient } from './client';
import { NETWORK_ERROR_CODE, UNKNOWN_ERROR_CODE } from './error-codes';
import { unwrap } from './unwrap';

const API_URL = 'https://api.example.test';

function setup(respond: () => Promise<Response>) {
  const send = vi.fn<(request: Request) => Promise<Response>>(respond);
  return { send, client: createApiClient({ baseUrl: API_URL, fetch: send }) };
}

describe('api client', () => {
  it('RF-UI-04 sends requests to the api base url with credentials included', async () => {
    const { send, client } = setup(async () =>
      Response.json({ status: 'ok', checks: { database: 'up' } }),
    );

    const result = await client.GET('/health');

    const request = send.mock.calls[0]?.[0];
    expect(request?.url).toBe(`${API_URL}/health`);
    expect(request?.credentials).toBe('include');
    expect(unwrap(result)).toEqual({ status: 'ok', checks: { database: 'up' } });
  });

  it('RF-UI-04 parses an ApiError from the error body', async () => {
    const { client } = setup(async () =>
      Response.json({ code: 'NOT_FOUND', message: 'Technical text', details: {} }, { status: 404 }),
    );

    const result = await client.GET('/health');

    const error = parseApiError(result.response.status, result.error);
    expect(error.status).toBe(404);
    expect(error.code).toBe('NOT_FOUND');
    expect(() => unwrap(result)).toThrow(ApiError);
  });

  it('maps a non-JSON error response to the generic code', async () => {
    const { client } = setup(async () => new Response('<html>Bad gateway</html>', { status: 502 }));

    const result = await client.GET('/health');

    expect(() => unwrap(result)).toThrow(ApiError);
    expect(parseApiError(result.response.status, result.error).code).toBe(UNKNOWN_ERROR_CODE);
  });

  it('maps a network failure to the network error code', async () => {
    const { client } = setup(async () => {
      throw new TypeError('fetch failed');
    });

    await expect(client.GET('/health')).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      code: NETWORK_ERROR_CODE,
    });
  });
});
