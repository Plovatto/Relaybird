import { gzipSync } from 'node:zlib';
import { bundle } from '../scripts/build.mjs';

const FIRST_LOAD_BUDGET_BYTES = 60 * 1024;

describe('embed bundle', () => {
  it('RNF-06 embed.js plus embed.css stay within 60 KB gzip on the first load', async () => {
    const { js, css } = await bundle();
    const size = gzipSync(js).byteLength + gzipSync(css).byteLength;

    expect(size).toBeLessThanOrEqual(FIRST_LOAD_BUDGET_BYTES);
  }, 30_000);

  it('RNF-06 the entry script is self-contained and free of the React runtime', async () => {
    const { js } = await bundle();

    expect(js).not.toMatch(/from\s*["']/);
    expect(js).not.toContain('react-dom');
    expect(js).not.toContain('__NEXT');
  }, 30_000);

  it('RF-WID-05 socket.io-client lands in a separate chunk that loads on demand', async () => {
    const { js, chunks } = await bundle();
    const lazy = chunks.filter((chunk) => chunk.code.includes('/socket.io'));

    expect(js).not.toContain('/socket.io');
    expect(js).toMatch(/import\(["'`]\.\/embed-[\w-]+\.js["'`]\)/);
    expect(lazy).toHaveLength(1);
    expect(lazy[0]?.fileName).toMatch(/^embed-[\w-]+\.js$/);
  }, 30_000);
});
