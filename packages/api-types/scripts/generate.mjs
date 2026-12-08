import { mkdir, writeFile } from 'node:fs/promises';
import openapiTS, { astToString } from 'openapi-typescript';

const DEFAULT_SOURCE = 'http://localhost:3001/docs/openapi.json';
const JSDOC_BLOCK = /^[ \t]*\/\*\*[\s\S]*?\*\/[ \t]*\n/gm;

const source = process.env.API_OPENAPI_URL ?? DEFAULT_SOURCE;
const output = new URL('../src/schema.d.ts', import.meta.url);

const ast = await openapiTS(new URL(source), { commentHeader: '' });
const schema = astToString(ast).replace(JSDOC_BLOCK, '');

await mkdir(new URL('./', output), { recursive: true });
await writeFile(output, schema.trimStart());
