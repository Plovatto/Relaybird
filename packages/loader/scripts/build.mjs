import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { rolldown } from 'rolldown';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_API_URL = 'http://localhost:3001';

export async function bundle(apiUrl = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL) {
  const apiOrigin = new URL(apiUrl).origin;
  const build = await rolldown({
    input: path.join(packageRoot, 'src', 'index.ts'),
    platform: 'browser',
    transform: {
      target: 'es2020',
      define: { RELAYBIRD_API_URL: JSON.stringify(apiOrigin) },
    },
  });
  try {
    const { output } = await build.generate({ format: 'iife', minify: true, comments: false });
    const chunk = output.find((item) => item.type === 'chunk');
    if (!chunk) {
      throw new Error('The loader bundle produced no chunk');
    }
    return chunk.code;
  } finally {
    await build.close();
  }
}

async function main() {
  const target = process.argv[2];
  if (!target) {
    throw new Error('Usage: node build.mjs <output file>');
  }
  const outFile = path.resolve(target);
  const code = await bundle();
  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, code);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
