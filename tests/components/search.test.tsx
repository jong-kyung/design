import { SearchField, useSearch } from '@nkzw/design';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, test } from 'vitest';
import { page } from 'vitest/browser';

const labels = [
  'Research',
  'Improve project search',
  'Search settings',
  'Search',
  'Other',
  'Search',
];

function Example({ substringFallback = true }: { substringFallback?: boolean }) {
  const { query, results, setQuery } = useSearch(labels, {
    getKeywords: (label) => (label === 'Other' ? ['Search'] : []),
    getLabel: (label) => label,
    substringFallback,
  });
  const all = useSearch(
    Array.from({ length: 14 }, (_, i) => i),
    {
      getLabel: (i) => 'Search ' + i,
      onChange: setQuery,
      query,
    },
  );
  return (
    <>
      <SearchField label="Find" onChange={setQuery} value={query} />
      <output>{results.join('|')}</output>
      <span>{all.results.length}</span>
    </>
  );
}

test('inline search ranks prefixes before keywords and literal matches without limiting results', async ({
  onTestFinished,
}) => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(() => {
    root.unmount();
    host.remove();
  });
  flushSync(() => root.render(<Example />));
  const input = page.getByLabelText('Find');
  const results = () => host.querySelector('output')?.textContent?.split('|');
  await input.fill('SEARCH');
  expect(results()).toEqual([
    'Search',
    'Search',
    'Search settings',
    'Improve project search',
    'Other',
    'Research',
  ]);
  expect(host.lastElementChild?.textContent).toBe('14');
  await input.fill('proj se');
  expect(results()).toEqual(['Improve project search']);
  await input.fill('   ');
  expect(results()).toEqual(labels);
  await input.fill('ear');
  expect(results()).toHaveLength(6);
  flushSync(() => root.render(<Example substringFallback={false} />));
  expect(host.querySelector('output')?.textContent).toBe('');
});
