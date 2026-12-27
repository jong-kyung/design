import { Box, Button, CopyButton, Grid } from '@nkzw/design';
import { InteractiveEquation } from '@nkzw/design/interactive-equation';
import { ReportWorkspace } from '@nkzw/design/report-workspace';
import { Scrubber } from '@nkzw/design/scrubber';
import { useState } from 'react';

export const title = 'Search latency';
const samples = Array.from({ length: 101 }, (_, i) => i);
const direct = 120;
const cached = (hits: number) => 140 - hits;
export default function Report() {
  const [hits, set] = useState(60);
  const saving = direct - cached(hits);
  const decision =
    saving > 0
      ? 'Cache the results to save ' + saving + ' ms per search.'
      : saving === 0
        ? 'Both take 120 ms, so skip the additional storage.'
        : 'Search directly to save ' + -saving + ' ms per search.';
  return (
    <ReportWorkspace
      onReset={() => set(60)}
      sections={[
        {
          content: (
            <>
              <Box className="nkzw-stack">
                <div className="nkzw-row nkzw-between">
                  <span>
                    Serve{' '}
                    <Scrubber label="Cache hits" max={100} min={0} onChange={set} value={hits} /> of
                    100 searches from cache.
                  </span>
                  <div className="nkzw-row">
                    {[10, 20, 60].map((n) => (
                      <Button key={n} onClick={() => set(n)}>
                        {n}%
                      </Button>
                    ))}
                  </div>
                </div>
                <Grid style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                  {[direct, cached(hits)].map((value, i) => (
                    <div className="nkzw-stack" key={i}>
                      <strong>
                        {i ? 'With cache' : 'Direct'} · {value} ms
                      </strong>
                      <div
                        aria-hidden="true"
                        style={{ display: 'grid', gap: 4, gridTemplateColumns: 'repeat(10,1fr)' }}
                      >
                        {samples.slice(0, 100).map((n) => (
                          <div
                            key={n}
                            style={{
                              background: i
                                ? n < hits
                                  ? 'var(--nkzw-accent-fill)'
                                  : 'var(--nkzw-orange-surface)'
                                : 'var(--nkzw-border)',
                              borderRadius: 'var(--nkzw-radius)',
                              height: 14,
                            }}
                          />
                        ))}
                      </div>
                      <span>
                        {i ? hits + ' hits and ' + (100 - hits) + ' misses' : '100 direct reads'}
                      </span>
                    </div>
                  ))}
                </Grid>
                <strong aria-live="polite">{decision}</strong>
              </Box>
            </>
          ),
          description:
            'Change the number of hits and compare the same hundred searches with and without a cache.',
          id: 'compare',
          label: 'Compare',
          title: (
            <>
              Cache above a <em>20% hit rate</em>
            </>
          ),
        },
        {
          content: (
            <Box>
              <InteractiveEquation
                axis="Cache hit rate"
                format={(n) => n + ' ms'}
                index={hits}
                labels={samples.map((n) => n + '%')}
                name="Mean cached search"
                onChange={set}
                target={direct}
                values={samples.map(cached)}
              >
                At {hits}%, the cache averages {cached(hits)} ms per search.
              </InteractiveEquation>
            </Box>
          ),
          id: 'threshold',
          label: 'Threshold',
          title: 'When does the cache pay off?',
        },
        {
          content: (
            <>
              <p>
                This simulation assumes 40 ms per hit, 140 ms per miss and 120 ms per direct read.
              </p>
              <p>Storage, invalidation and changes in query mix could change the decision.</p>
              <div>
                <CopyButton
                  text={
                    'Validate a ' +
                    hits +
                    '% hit rate against real queries. Simulated result — ' +
                    decision
                  }
                >
                  Copy comparison
                </CopyButton>
              </div>
            </>
          ),
          id: 'cost',
          label: 'Costs',
          title: 'One hit offsets four misses',
        },
      ]}
      title={title}
    />
  );
}
