import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Library mode inlines the WOFF2 assets. A classic script also works on file: URLs.
const result = await build({
  configFile: false,
  plugins: [svelte()],
  build: {
    write: false,
    lib: { entry: 'reference/client.ts', formats: ['iife'], name: 'ObandoReference' }
  }
});
const { output } = Array.isArray(result) ? result[0] : result;
const js = output.find(item => item.type === 'chunk')?.code;
const css = output.find(item => item.fileName.endsWith('.css'))?.source;
if (!js || !css || output.length !== 2 || !css.includes('base64,')) {
  throw new Error('Expected a single script and stylesheet with embedded fonts.');
}
const licenses = await Promise.all(['LICENSE', 'node_modules/svelte/LICENSE.md'].map(path => readFile(path, 'utf8')));
await writeFile('guide.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Obando UI · Component reference</title>
<style>${css}</style>
</head>
<body class="ob-refined">
<div id="app"></div>
<noscript>Enable JavaScript to try the Svelte components.</noscript>
<!-- ${licenses.join('\n').replaceAll('--', '- -')} -->
<script>${js.replace(/<\/script/gi, '<\\/script')}</script>
</body>
</html>`);
