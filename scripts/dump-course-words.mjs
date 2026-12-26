#!/usr/bin/env node
// Prints the words of the course as the app loads them (corrections applied):
// [{ language, original, reading, frequency }]. Used by build_word_ranks.py.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('src/data/words.ts', root))],
  bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error',
});
globalThis.window = globalThis;
globalThis.fetch = async (url) => ({ ok: true, json: async () => JSON.parse(readFileSync(new URL(`public${url}`, root), 'utf8')) });
const { loadWords } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
const words = [...(await loadWords('french')), ...(await loadWords('japanese'))];
console.log(JSON.stringify(words.map((word) => ({
  language: word.language,
  original: word.original,
  reading: word.language === 'japanese' ? word.transcription.replace(/^\[|\]$/g, '').split(' ·')[0] : undefined,
  frequency: word.frequency ?? 'mid',
}))));
