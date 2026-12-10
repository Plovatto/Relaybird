import { gzipSync } from 'node:zlib';
import { bundle } from '../scripts/build.mjs';
import { bundlePreview } from '../scripts/build-preview.mjs';

const PREVIEW_BUDGET_BYTES = 30 * 1024;

describe('preview bundle', () => {
  it('RNF-06 the preview is a separate self-contained module of a few kilobytes', async () => {
    const code = await bundlePreview();

    expect(code).not.toMatch(/from\s*["']/);
    expect(code).not.toContain('react-dom');
    expect(code).toContain('.rb-panel');
    expect(gzipSync(code).byteLength).toBeLessThanOrEqual(PREVIEW_BUDGET_BYTES);
  }, 30_000);

  it('RNF-06 the first-load embed bundle does not include the preview', async () => {
    const { js, css } = await bundle();

    expect(js).not.toContain('data-side');
    expect(css).not.toContain('.pv');
  }, 30_000);
});
