import { Box, Button, DataTable, SegmentedControl } from '@nkzw/design';
import { RankedBars } from '@nkzw/design/charts';
import { InteractiveEquation } from '@nkzw/design/interactive-equation';
import { LinkedExploration } from '@nkzw/design/linked-exploration';
import { Scrubber } from '@nkzw/design/scrubber';
import { useState } from 'react';
import { model, ms, runs } from './timings.js';

const delays = Array.from({ length: 196 }, (_, i) => 50 + i * 10);
const labels = delays.map(ms);
const samples = delays.map(model);
const gains = samples.map((row) => row.json - row.first);
export function Evidence({
  delay,
  mode,
  run,
}: {
  delay: number;
  mode: 'linked' | 'curve' | 'runs';
  run: (n: number) => void;
}) {
  const [index, setIndex] = useState(delays.indexOf(delay));
  const [sample, pick] = useState(delay === 90 ? 1 : 0);
  const row = runs[sample];
  const replay = (n: number) => <Button onClick={() => run(n)}>View at {ms(n)}</Button>;
  return (
    <>
      <Box className="nkzw-stack">
        {mode === 'linked' ? (
          <LinkedExploration
            defaultIndex={index}
            labels={labels}
            series={[
              { format: ms, name: 'One response', values: samples.map((r) => r.json) },
              {
                accent: 'teal',
                format: ms,
                name: 'First streamed panels',
                values: samples.map((r) => r.first),
              },
            ]}
          >
            {(i, pin) => (
              <div className="nkzw-stack">
                <strong className="nkzw-gain">{ms(gains[i])}</strong>
                <b>Head start</b>
                <span>
                  {gains[i]
                    ? 'Music is ready while history is still loading.'
                    : 'The music takes as long as the whole page.'}
                </span>
                {replay(delays[i])}
                <Button onClick={() => pin(delays.indexOf(300))} variant="quiet">
                  Pin 300 ms
                </Button>
              </div>
            )}
          </LinkedExploration>
        ) : mode === 'curve' ? (
          <>
            <InteractiveEquation
              axis="History delay"
              format={ms}
              index={index}
              labels={labels}
              name="Head start"
              onChange={setIndex}
              values={gains}
            >
              A{' '}
              <Scrubber
                label="Model delay"
                max={2000}
                min={50}
                onChange={(n) => setIndex(delays.indexOf(n))}
                step={10}
                unit=" ms"
                value={delays[index]}
              />{' '}
              delay gives streaming a {ms(gains[index])} head start.
            </InteractiveEquation>
            <div className="nkzw-row nkzw-between">
              <Button onClick={() => setIndex(delays.indexOf(300))}>Test 300 ms</Button>
              {replay(delays[index])}
            </div>
          </>
        ) : (
          <>
            <div className="nkzw-row nkzw-between">
              <b>History delay</b>
              <SegmentedControl
                label="Recorded delay"
                onChange={(v) => pick(Number(v))}
                options={runs.map((r, i) => ({ label: ms(r.delay), value: String(i) }))}
                value={String(sample)}
              />
            </div>
            <RankedBars
              items={[
                { label: 'Streaming', value: row.first },
                { label: 'One response', value: row.json },
              ]}
              title="Time to see the first three panels"
              unit="ms"
            />
            <RankedBars
              items={[
                { label: 'Streaming', value: row.last },
                { label: 'One response', value: row.json },
              ]}
              title="Time to see all four panels"
              unit="ms"
            />
            {replay(row.delay)}
          </>
        )}
      </Box>
      {mode !== 'runs' && (
        <p>
          At a 900 ms delay, the model predicts a 598 ms head start and the measured run shows 604
          ms.
        </p>
      )}
      <h3>What we measured</h3>
      <p>
        Median of five local Chromium runs per mode with production React 19.3.1 and the fate 3.3.1
        HTTP prototype, timed from the fallback to the visible update.
      </p>
      <DataTable
        columns={['Delay', 'Response', 'First three', 'All four']}
        download="timings.csv"
        label="Recorded timings"
        rows={runs.flatMap((r) => [
          [ms(r.delay), 'Streaming', ms(r.first), ms(r.last)],
          [ms(r.delay), 'JSON', ms(r.json), ms(r.json)],
        ])}
      />
      <a href="https://design.nakazawa.tech/report">Streaming in fate</a>
    </>
  );
}
