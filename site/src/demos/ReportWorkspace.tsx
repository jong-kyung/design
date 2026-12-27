import { Box } from '@nkzw/design';
import { RankedBars } from '@nkzw/design/charts';
import { ReportWorkspace } from '@nkzw/design/report-workspace';
import { Scrubber } from '@nkzw/design/scrubber';
import { useState } from 'react';

export function Demo({ layout, reset }: { layout: 'rail' | 'column' | 'split'; reset: boolean }) {
  const [hits, set] = useState(60);
  const cached = 140 - hits;
  return (
    <div style={{ height: 420, width: '100%' }}>
      <ReportWorkspace
        embedded
        layout={layout}
        onReset={reset ? () => set(60) : undefined}
        sections={[
          {
            content: (
              <Box className="nkzw-stack">
                <span>
                  At{' '}
                  <Scrubber
                    label="Cache hit rate"
                    max={100}
                    min={0}
                    onChange={set}
                    unit="%"
                    value={hits}
                  />{' '}
                  hits, a cached search averages {cached} ms.
                </span>
                <RankedBars
                  items={[
                    { label: 'Cache', value: cached },
                    { label: 'Direct', value: 120 },
                  ]}
                  title="Simulated time per search"
                  unit="ms"
                />
              </Box>
            ),
            description: 'Change the hit rate to see when searching directly is faster.',
            id: 'experiment',
            label: 'Experiment',
            title: 'Cache above a 20% hit rate',
          },
          {
            content: (
              <p>
                Each cache hit costs 40 ms and each miss costs 140 ms, compared with 120 ms for a
                direct search.
              </p>
            ),
            id: 'evidence',
            label: 'Evidence',
            title: 'One hit offsets four misses',
          },
        ]}
        title="Search latency"
      />
    </div>
  );
}
