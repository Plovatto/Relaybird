import type { components, paths } from '@relaybird/api-types';

type ErrorBody = components['schemas']['ErrorBody'];
type HealthResponse = paths['/health']['get']['responses'][200]['content']['application/json'];

describe('api contract types', () => {
  it('RF-UI-04 types the error body with a stable code', () => {
    const body: ErrorBody = { code: 'NOT_FOUND', message: 'Not found', details: {} };

    expect(body.code).toBe('NOT_FOUND');
  });

  it('types the health response from the generated document', () => {
    const body: HealthResponse = { status: 'ok', checks: { database: 'up', storage: 'up' } };

    expect(body.checks.database).toBe('up');
  });
});
