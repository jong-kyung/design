import { Box, CopyButton, SegmentedControl } from '@nkzw/design';
import { RankedBars } from '@nkzw/design/charts';
import { ElasticBudget } from '@nkzw/design/elastic-budget';
import { ReportWorkspace } from '@nkzw/design/report-workspace';
import { useState } from 'react';

export const title = 'Frame budget';
const stages = ['Input', 'Layout', 'Paint'];
const baseline = [2, 6, 8];
const costs = [2, 9, 5];
const ms = (n: number) => n + ' ms';
export default function Report() {
  const [amounts, set] = useState<ReadonlyArray<number>>(baseline);
  const [revision, reset] = useState(0);
  const [variant, choose] = useState('sliders');
  const issues = stages.flatMap((label, i) =>
    amounts[i] < costs[i] ? [label + ' needs ' + ms(costs[i] - amounts[i]) + ' more.'] : [],
  );
  const summary = issues.join(' ') || 'All three stages fit with no headroom.';
  const split = stages.map((s, i) => s + ' ' + ms(amounts[i])).join(', ');
  return (
    <ReportWorkspace
      onReset={() => {
        set(baseline);
        reset((n) => n + 1);
        choose('sliders');
      }}
      sections={[
        {
          content: (
            <Box className="nkzw-stack">
              <div className="nkzw-row nkzw-between">
                <strong>{split}</strong>
                <SegmentedControl
                  label="Allocation control"
                  onChange={choose}
                  options={[
                    { label: 'Sliders', value: 'sliders' },
                    { label: 'Mix pad', value: 'mix' },
                  ]}
                  value={variant}
                />
              </div>
              <ElasticBudget
                format={ms}
                items={stages.map((label, i) => ({
                  detail: () => ms(costs[i]) + ' required',
                  label,
                  minimum: 1,
                }))}
                key={variant + '-' + revision}
                label="Frame budget"
                onChange={set}
                value={amounts}
                variant={variant === 'mix' ? 'mix' : 'sliders'}
              />
              <strong aria-live="polite">{summary}</strong>
            </Box>
          ),
          description:
            'Lock input at 2 ms and adjust layout until every stage fits the simulated 16 ms frame.',
          id: 'allocation',
          label: 'Allocation',
          title: (
            <>
              Move 3 ms from paint <em>to layout</em>
            </>
          ),
        },
        {
          content: (
            <>
              <RankedBars
                items={stages.map((label, i) => ({ label, value: costs[i] }))}
                title="Simulated work per frame"
                unit="ms"
              />
              <p>The original split reserves 2 ms for input, 6 ms for layout and 8 ms for paint.</p>
              <p>Reassigning limits cannot speed up work or absorb a slower frame.</p>
            </>
          ),
          id: 'demand',
          label: 'Demand',
          title: 'What the frame needs',
        },
        {
          content: (
            <div>
              <CopyButton
                text={
                  'Test the proposed frame budget against a recorded trace. ' +
                  split +
                  '. ' +
                  summary
                }
              >
                Copy allocation
              </CopyButton>
            </div>
          ),
          id: 'plan',
          label: 'Plan',
          title: 'Check the allocation against a real trace',
        },
      ]}
      title={title}
    />
  );
}
