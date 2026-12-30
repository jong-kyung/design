// Build only trusted reports. The initial view runs under Node before delivery.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { build } from 'vite-plus';

const options = {
  configFile: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  envFile: false,
  logLevel: 'error',
  publicDir: false,
  resolve: { dedupe: ['react', 'react-dom'] },
};
const temp = mkdtempSync(resolve('.report-'));
try {
  await build({
    ...options,
    build: {
      outDir: temp,
      rolldownOptions: { output: { entryFileNames: 'server.mjs' } },
      ssr: 'Report.tsx',
    },
  });
  const { default: Report, title } = await import(pathToFileURL(resolve(temp, 'server.mjs')).href);
  const markup = renderToString(createElement(Report));
  const result = await build({
    ...options,
    build: {
      cssCodeSplit: false,
      lib: { entry: 'main.jsx', formats: ['iife'], name: 'Report' },
      license: { fileName: 'licenses.txt' },
      rolldownOptions: { output: { codeSplitting: false } },
      write: false,
    },
  });
  const { output } = Array.isArray(result) ? result[0] : result;
  const chunks = output.filter((item) => item.type === 'chunk');
  if (
    chunks.length !== 1 ||
    output.some(
      (item) =>
        item.type === 'asset' &&
        !item.fileName.endsWith('.css') &&
        item.fileName !== 'licenses.txt',
    )
  ) {
    throw new Error('Expected a self-contained report. Import media as inline assets.');
  }
  const css = output
    .filter((item) => item.fileName.endsWith('.css'))
    .map((item) => item.source)
    .join('\n');
  const license = output.find((item) => item.fileName === 'licenses.txt')?.source ?? '';
  const font = readFileSync(
    new URL('./fonts/OFL.txt', import.meta.resolve('@nkzw/design/tokens.css')),
    'utf8',
  );
  const safeTitle = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const styles = (
    '/*! ' +
    (font + '\n' + license).replaceAll('*/', '* /') +
    ' */\n' +
    css
  ).replaceAll(/<\/style/gi, String.raw`<\/style`);
  const code = chunks[0].code.replaceAll(/<\/script/gi, String.raw`<\/script`);
  writeFileSync(
    'report.html',
    `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${safeTitle}</title><style>body{margin:0}${styles}</style></head>
<body data-nkzw="auto"><main id="report">${markup}</main><script>${code}</script></body></html>`,
  );
} finally {
  rmSync(temp, { force: true, recursive: true });
}
