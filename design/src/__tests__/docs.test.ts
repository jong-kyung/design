import { expect, test } from 'vite-plus/test';
import { resolveLinks } from '../../skills/docs/assets/react/src/pages.js';
import { render } from '../../skills/docs/assets/react/src/render.js';

const files = new Map(render('<head><!--head--></head><!--page-->'));

const resolve = (markdown: string) =>
  resolveLinks(markdown, (slug) => `/help/v2/${slug}/`, '/help/v2');

test('renders every docs page with its own head and working links', () => {
  expect([...files.keys()]).toEqual([
    'index.html',
    'writing/index.html',
    '404.html',
    'index.md',
    'writing.md',
    'llms.txt',
    'llms-full.txt',
  ]);
  const home = files.get('index.html');
  expect(home).toContain('<title>Getting started · My docs</title>');
  expect(home).toContain('href="/writing/#start-with-a-description"');
  expect(files.get('writing/index.html')).toContain('id="start-with-a-description"');
  expect(files.get('404.html')).toContain('Page not found');
  expect(files.get('llms.txt')).toContain('(https://example.com/writing.md): Link pages');
  expect(files.get('index.md')).toContain('(https://example.com/writing.md#start-with');
});

test('resolves links outside code and rejects missing pages', () => {
  expect(resolve('[a](./writing.md#b) ![c](/d.png)')).toBe(
    '[a](/help/v2/writing/#b) ![c](/help/v2/d.png)',
  );
  for (const code of ['`[a](./missing.md)`', '````md\n```\n[a](./missing.md)\n```\n````']) {
    expect(resolve(code)).toBe(code);
  }
  expect(resolve('[a](https://example.com/a.md)')).toBe('[a](https://example.com/a.md)');
  for (const page of ['./missing', 'missing', './api.v2', './없는문서', '../README']) {
    expect(() => resolve(`[a](${page}.md)`)).toThrow('Link to unknown page');
  }
});
