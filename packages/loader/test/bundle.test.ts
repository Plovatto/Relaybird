import { gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bundle } from '../scripts/build.mjs';

const GZIP_BUDGET_BYTES = 5 * 1024;

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('widget loader bundle', () => {
  it('RNF-06 the built loader is at most 5 KB gzip', async () => {
    const code = await bundle('https://relaybird-api.plovatto.dev');
    expect(gzipSync(code).byteLength).toBeLessThanOrEqual(GZIP_BUDGET_BYTES);
  }, 30_000);

  it('RF-WID-01 bakes the API origin into the script and leaves no placeholder', async () => {
    const code = await bundle('https://api.example.com/v1/');
    expect(code).toContain('https://api.example.com');
    expect(code).not.toContain('/v1/');
    expect(code).not.toContain('RELAYBIRD_API_URL');
  }, 30_000);

  it('RF-WID-01 takes the API address from NEXT_PUBLIC_API_URL and falls back to localhost', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.from-env.test');
    expect(await bundle()).toContain('https://api.from-env.test');
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');
    expect(await bundle()).toContain('http://localhost:3001');
  }, 30_000);

  it('RF-WID-01 refuses an API address that is not a URL', async () => {
    await expect(bundle('not a url')).rejects.toThrow();
  });
});
