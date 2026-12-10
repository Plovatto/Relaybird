import { gzipSync } from 'node:zlib';
import { bundle } from '../scripts/build.mjs';

const EMBED_JS_BUDGET_BYTES = 100 * 1024;
const MARGIN_FOR_THE_CHAT_BYTES = 40 * 1024;

describe('embed bundle', () => {
  it('RNF-06 embed.js plus embed.css stay at least 40 KB gzip under the 100 KB budget', async () => {
    const { js, css } = await bundle();
    const size = gzipSync(js).byteLength + gzipSync(css).byteLength;

    expect(size).toBeLessThanOrEqual(EMBED_JS_BUDGET_BYTES - MARGIN_FOR_THE_CHAT_BYTES);
  }, 30_000);

  it('RNF-06 the script is one self-contained module without the React runtime', async () => {
    const { js } = await bundle();

    expect(js).not.toMatch(/from\s*["']/);
    expect(js).not.toContain('react-dom');
    expect(js).not.toContain('__NEXT');
  }, 30_000);
});
