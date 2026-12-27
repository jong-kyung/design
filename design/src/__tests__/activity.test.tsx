import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vite-plus/test';
import { ActivityList, ChangeCount } from '../Activity.js';
import { DesignProvider } from '../locale.js';

test('activity keeps the name and detail readable while only the running item is busy', () => {
  const html = renderToStaticMarkup(
    <ActivityList
      items={[
        { detail: 'Three albums', id: 'read', title: 'Read files' },
        { id: 'save', loading: true, meta: '3 / 7', title: 'Saving' },
      ]}
      label="Import"
    />,
  );
  expect(html).toContain('aria-label="Import"');
  expect(html.match(/aria-busy="true"/g)).toHaveLength(1);
  expect(html).toMatch(/Read files.*Three albums.*aria-busy="true".*Saving.*3 \/ 7/);
});

test('change counts use a localized description and keep both signs visible at zero', () => {
  const html = renderToStaticMarkup(
    <DesignProvider
      messages={{ changeCount: (added, removed) => `Entfernt ${removed}, neu ${added}` }}
    >
      <ChangeCount additions={0} deletions={18} />
    </DesignProvider>,
  );
  expect(html).toContain('aria-label="Entfernt 18, neu 0"');
  expect(html).toContain('+0</span><span>−18');
});
