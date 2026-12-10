import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rolldown } from 'rolldown';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const SCRIPT_FILE = 'embed.js';
export const STYLESHEET_FILE = 'embed.css';

export async function bundle() {
  const build = await rolldown({
    input: { embed: path.join(packageRoot, 'src', 'index.ts') },
    platform: 'browser',
    transform: {
      target: 'es2020',
      jsx: { runtime: 'automatic', importSource: 'preact' },
    },
  });
  try {
    const { output } = await build.generate({
      format: 'es',
      minify: true,
      comments: false,
      entryFileNames: SCRIPT_FILE,
      chunkFileNames: 'embed-[name].js',
    });
    const chunks = output.filter((item) => item.type === 'chunk');
    const entry = chunks.find((chunk) => chunk.isEntry);
    if (!entry) {
      throw new Error('The embed bundle produced no entry chunk');
    }
    const css = await readFile(path.join(packageRoot, 'src', STYLESHEET_FILE), 'utf8');
    const lazy = chunks
      .filter((chunk) => chunk !== entry)
      .map((chunk) => ({ fileName: chunk.fileName, code: chunk.code }));
    return { js: entry.code, css, chunks: lazy };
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
  const { js, css, chunks } = await bundle();
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, SCRIPT_FILE), js);
  for (const chunk of chunks) {
    await writeFile(path.join(outDir, chunk.fileName), chunk.code);
  }
  await writeFile(path.join(outDir, STYLESHEET_FILE), css);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
