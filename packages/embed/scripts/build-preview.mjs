import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rolldown } from 'rolldown';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const PREVIEW_FILE = 'preview.js';

export async function bundlePreview() {
  const stylesheet = await readFile(path.join(packageRoot, 'src', 'embed.css'), 'utf8');
  const build = await rolldown({
    input: path.join(packageRoot, 'src', 'preview.tsx'),
    platform: 'browser',
    transform: {
      target: 'es2020',
      jsx: { runtime: 'automatic', importSource: 'preact' },
      define: { EMBED_STYLESHEET: JSON.stringify(stylesheet) },
    },
  });
  try {
    const { output } = await build.generate({ format: 'es', minify: true, comments: false });
    const chunks = output.filter((item) => item.type === 'chunk');
    if (chunks.length !== 1) {
      throw new Error(`The preview bundle produced ${chunks.length} chunks instead of one`);
    }
    return chunks[0].code;
  } finally {
    await build.close();
  }
}

async function main() {
  const outDir = path.resolve(process.argv[2] ?? path.join(packageRoot, 'dist'));
  const code = await bundlePreview();
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, PREVIEW_FILE), code);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
