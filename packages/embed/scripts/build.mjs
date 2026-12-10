import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rolldown } from 'rolldown';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const SCRIPT_FILE = 'embed.js';
export const STYLESHEET_FILE = 'embed.css';

export async function bundle() {
  const build = await rolldown({
    input: path.join(packageRoot, 'src', 'index.ts'),
    platform: 'browser',
    transform: {
      target: 'es2020',
      jsx: { runtime: 'automatic', importSource: 'preact' },
    },
  });
  try {
    const { output } = await build.generate({ format: 'es', minify: true, comments: false });
    const chunks = output.filter((item) => item.type === 'chunk');
    if (chunks.length !== 1) {
      throw new Error(`The embed bundle produced ${chunks.length} chunks instead of one`);
    }
    const css = await readFile(path.join(packageRoot, 'src', STYLESHEET_FILE), 'utf8');
    return { js: chunks[0].code, css };
  } finally {
    await build.close();
  }
}

async function main() {
  const target = process.argv[2];
  if (!target) {
    throw new Error('Usage: node build.mjs <output directory>');
  }
  const outDir = path.resolve(target);
  const { js, css } = await bundle();
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, SCRIPT_FILE), js);
  await writeFile(path.join(outDir, STYLESHEET_FILE), css);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
