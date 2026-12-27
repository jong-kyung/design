# Build a report with React

Create an editable project with the [installed script](../scripts/create.mjs) or `pnpx @nkzw/design report --new my-report` using a package that includes the workspace. This creates a clean workspace. Design the interaction for your reader and keep the source for follow-ups. The build renders the initial React page in Node and hydrates it with bundled JavaScript, CSS, imported media and fonts. Share just `report.html`.

The project's `Report.tsx` exports a plain string named `title` and a default React component. Render under the existing theme root and main landmark. Import from public Apollo entries. Install optional peers such as `@nkzw/design-editor` in the report project when needed. Use the local [component guide](../../design/interactions.md) and the package's `docs/index.md`. Use React state for shared selections and callbacks. Keep browser APIs in event handlers or effects so the initial render works under Node.

```tsx
import { Box, CopyButton } from '@nkzw/design';
import { ReportWorkspace } from '@nkzw/design/report-workspace';
import { Scrubber } from '@nkzw/design/scrubber';
import { useState } from 'react';

export const title = 'Release scope';

export default function Report() {
  const [limit, setLimit] = useState(2);
  const items = ['Index titles', 'Update on save', 'Index note bodies'];
  const plan = items.slice(0, limit);
  return (
    <ReportWorkspace
      title={title}
      onReset={() => setLimit(2)}
      sections={[
        {
          id: 'scope',
          label: 'Scope',
          title: (
            <>
              Keep <em>title search</em> current
            </>
          ),
          description: 'Defer indexing bodies until edits reliably refresh the index.',
          content: (
            <Box className="nkzw-stack">
              <span>
                Include{' '}
                <Scrubber label="Changes" min={1} max={3} value={limit} onChange={setLimit} />{' '}
                changes.
              </span>
              <ol>
                {plan.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
              <CopyButton text={plan.join('\n')}>Copy scope</CopyButton>
            </Box>
          ),
        },
        {
          id: 'dependencies',
          label: 'Dependencies',
          title: 'What happens after an edit?',
          content: (
            <p>{limit < 2 ? 'Titles go stale until reindexing.' : 'Each save refreshes search.'}</p>
          ),
        },
      ]}
    />
  );
}
```

## Compose the workspace

The default `rail` layout links to stable section IDs and tracks the active section. `column` fits a focused linear comparison and `split` pairs each explanation with its experiment on wide screens. Use `embedded` inside a height-constrained panel to keep navigation local. Use `Box` for controls and results that belong together, keeping titles and prose on the page.

Explore the [performance example](../assets/performance.tsx) by appending `performance` to the creation command. Its three views have independent `mode` props. These props belong to the example. The workspace accepts any React content.

| View                                               | Choices                                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| [Experiment](../assets/performance/Experiment.tsx) | `replay` compares visible experiences, `trace` explains overlapping work, `steps` inspects milestones. |
| [Evidence](../assets/performance/Evidence.tsx)     | `linked` pins aligned series, `curve` tests a model, `runs` compares recorded cases.                   |
| [Handoff](../assets/performance/Handoff.tsx)       | `list` checks assumptions, `map` surfaces prerequisites, `preview` shows what a failure affects.       |

Adapt the actual [streaming example](../assets/streaming/Report.tsx), its [styles](../assets/streaming/report.css) and [shared clock](../assets/streaming/usePlayback.ts) when timing is central. For a different subject, replace the dashboard with the real interface, process or artifact. Avoid a generic dashboard of cards.

## Deliver offline

Import local assets with Vite, including images via `?inline` when necessary. Avoid external fonts, runtime fetches and absolute asset paths. External source links are fine. Escape untrusted content as React text. Keep sensitive material out of the source and bundle. Keep controls stable across changes and test the final file without the dev server. Use a descriptive filename when delivering multiple reports.
