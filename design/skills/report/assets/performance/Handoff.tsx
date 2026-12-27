import { Box, Checkbox, CopyButton, SegmentedControl } from '@nkzw/design';
import { useState } from 'react';
import { Dashboard } from './Dashboard.js';
import { ms, timings } from './timings.js';

const checks = [
  {
    fix: 'Separate the history lookup from the music lookup.',
    label: 'History loads independently',
    no: 'Shared lookup',
    yes: 'Parallel reads',
  },
  {
    fix: 'Disable buffering on the streaming route.',
    label: 'The proxy forwards chunks',
    no: 'Buffered stream',
    yes: 'Immediate delivery',
  },
  {
    fix: 'Isolate history failures so the music stays visible.',
    label: 'History has its own error boundary',
    no: 'Page-wide failure',
    yes: 'Isolated errors',
  },
];
export function Handoff({ delay, mode }: { delay: number; mode: 'map' | 'list' | 'preview' }) {
  const [enabled, set] = useState(checks.map(() => true));
  const [history, select] = useState('History fails');
  const { first, json, measured } = timings(delay);
  const gain = json - first;
  const failed = history === 'History fails';
  const blocked = checks.filter((_, i) => !enabled[i]);
  const decision = !gain
    ? 'Keep one response'
    : blocked.length
      ? 'Hold the rollout'
      : 'Stream the music panels';
  const reason = !gain
    ? 'The music takes as long as the whole page.'
    : blocked.length
      ? 'Resolve the blocked prerequisites before enabling streaming.'
      : 'The music can appear ' + ms(gain) + ' earlier without waiting for history.';
  const actions = !gain
    ? ['Measure again if play history slows down.']
    : [
        ...blocked.map((item) => item.fix),
        'Stream the three music panels first and let history finish separately.',
        'Test a failed history request and verify the first three panels stay visible.',
      ];
  const prompt = [
    decision,
    (measured ? 'Measured' : 'Simulated') + ' history delay of ' + ms(delay) + '.',
    reason,
    ...actions,
    'Source: https://design.nakazawa.tech/report',
  ].join('\n');
  return (
    <Box className="nkzw-stack nkzw-plan" data-mode={mode}>
      <div className="nkzw-conditions">
        {checks.map(({ label, no, yes }, i) => (
          <div className="nkzw-stack" data-blocked={!enabled[i]} key={label}>
            <Checkbox
              checked={enabled[i]}
              label={label}
              onChange={(v) => set(enabled.map((value, j) => (i === j ? v : value)))}
            />
            {mode === 'map' && <strong>{enabled[i] ? yes : no}</strong>}
          </div>
        ))}
        {mode === 'map' && (
          <svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 40">
            {checks.map(({ label }, i) => (
              <path
                d={'M ' + (16.7 + i * 33.3) + ' 0 C ' + (16.7 + i * 33.3) + ' 28, 50 10, 50 40'}
                fill="none"
                key={label}
                stroke={enabled[i] ? 'var(--nkzw-accent)' : 'var(--nkzw-warning)'}
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
        )}
      </div>
      {mode === 'preview' && (
        <div className="nkzw-stack">
          <SegmentedControl
            label="History response"
            onChange={select}
            options={['History loads', 'History fails'].map((value) => ({ label: value, value }))}
            value={history}
          />
          <div className="nkzw-failure">
            {failed && !enabled[2] ? (
              <strong>Dashboard unavailable</strong>
            ) : (
              <Dashboard complete={!failed} error={failed} ready />
            )}
          </div>
        </div>
      )}
      <div className="nkzw-row nkzw-between nkzw-decision">
        <div>
          <strong>{decision}</strong>
          <p>{reason}</p>
        </div>
        <CopyButton text={prompt}>Copy instructions</CopyButton>
      </div>
      <ul>
        {actions.map((action) => (
          <li key={action}>{action}</li>
        ))}
      </ul>
    </Box>
  );
}
