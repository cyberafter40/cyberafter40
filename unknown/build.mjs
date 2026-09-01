/**
 * Builds UNKNOWN into one self-contained HTML file.
 *
 *   node unknown/build.mjs   →  unknown/dist/unknown.html
 *
 * One file, no server, no network at runtime, no assets: the twenty-one
 * environments, the engine and the whole soundtrack fit in the bundle. That
 * matters more here than it would for most games. A game whose community is
 * expected to trade theories has to be something a person can keep — playable
 * offline, in ten years, without anything still being online for it to work.
 */

import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, 'dist');

const bundle = await build({
  entryPoints: [resolve(here, 'web/main.ts')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  platform: 'browser',
  minify: true,
  write: false,
  loader: { '.json': 'json' },
  resolveExtensions: ['.ts', '.js'],
  logLevel: 'warning',
});

const js = bundle.outputFiles[0].text;
const css = await readFile(resolve(here, 'web/styles.css'), 'utf8');

/*
 * The favicon is glyph 1 — OPEN — which is also the answer to the first
 * environment, sitting in the browser tab from the moment the game loads.
 */
const favicon =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
      '<rect width="64" height="64" fill="#0a0b0d"/>' +
      '<path d="M23 54 L23 12 L45 12" fill="none" stroke="#d6d2c8" ' +
      'stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  );

const head = `<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="description" content="UNKNOWN">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>UNKNOWN</title>
<link rel="icon" href="${favicon}">`;

const html = `<!doctype html>
<html lang="en">
<head>
${head}
<style>${css}</style>
</head>
<body>
<div id="app"></div>
<script>${js}</script>
</body>
</html>
`;

/* A head-less variant, for hosts that supply their own document shell. */
const fragment = `<title>UNKNOWN</title>
<style>${css}</style>
<div id="app"></div>
<script>${js}</script>
`;

await mkdir(outDir, { recursive: true });
const standalone = resolve(outDir, 'unknown.html');
const embedded = resolve(outDir, 'unknown.fragment.html');
await writeFile(standalone, html, 'utf8');
await writeFile(embedded, fragment, 'utf8');

const kb = (text) => (Buffer.byteLength(text, 'utf8') / 1024).toFixed(0);
console.log(`unknown → ${standalone} (${kb(html)} KB, self-contained)`);
console.log(`unknown → ${embedded} (${kb(fragment)} KB, for an embedding host)`);
