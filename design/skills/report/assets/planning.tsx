import { Box, Checkbox, CopyButton, Grid, Note } from '@nkzw/design';
import { ReportWorkspace } from '@nkzw/design/report-workspace';
import { useState } from 'react';

export const title = 'Offline search';
const tasks = [
  { effect: 'Find notes by title', lines: 80, name: 'Index titles', needs: [], risk: 'Low' },
  {
    effect: 'Keep edited titles current',
    lines: 60,
    name: 'Update on save',
    needs: [0],
    risk: 'Medium',
  },
  {
    effect: 'Find text inside a note',
    lines: 180,
    name: 'Search note bodies',
    needs: [0, 1],
    risk: 'High',
  },
  {
    effect: 'Jump to the matching text',
    lines: 75,
    name: 'Highlight matches',
    needs: [2],
    risk: 'Medium',
  },
];
const initial = [true, true, false, false];
export default function Report() {
  const [include, set] = useState(initial);
  const selected = tasks.filter((_, i) => include[i]);
  const missing = tasks.filter((_, i) => !include[i] && selected.some((t) => t.needs.includes(i)));
  const risks = selected.map((t) => t.risk);
  const lines = selected.reduce((total, t) => total + t.lines, 0);
  const ready = selected.length > 0 && !missing.length;
  const status = !selected.length
    ? 'Choose a change to start.'
    : missing.length
      ? 'Add ' + missing.map((t) => t.name).join(' and ') + ' before shipping.'
      : include[2]
        ? 'Test large notebooks before shipping.'
        : 'Ship title search first.';
  const plan = selected.map((t) => '- ' + t.name + ' — ' + t.effect).join('\n');
  return (
    <ReportWorkspace
      onReset={() => set(initial)}
      sections={[
        {
          content: (
            <>
              <Grid columns={2}>
                <Box className="nkzw-stack">
                  <strong>Include in this release</strong>
                  {tasks.map(({ lines, name }, i) => (
                    <div className="nkzw-row nkzw-between" key={name}>
                      <Checkbox
                        checked={include[i]}
                        label={name}
                        onChange={(next) =>
                          set(include.map((value, j) => (i === j ? next : value)))
                        }
                      />
                      <span className="nkzw-muted">~{lines} lines</span>
                    </div>
                  ))}
                </Box>
                <Box className="nkzw-stack">
                  <h3>
                    ~{lines} lines ·{' '}
                    {risks.includes('High')
                      ? 'High'
                      : risks.includes('Medium')
                        ? 'Medium'
                        : risks.length
                          ? 'Low'
                          : 'No'}{' '}
                    risk
                  </h3>
                  {selected.map((t) => (
                    <span key={t.name}>{t.effect}</span>
                  ))}
                  <div aria-live="polite">
                    <Note tone={ready ? 'success' : 'warning'}>{status}</Note>
                  </div>
                </Box>
              </Grid>
            </>
          ),
          description:
            'Add body search only if finding words inside a note justifies the extra index and invalidation work.',
          id: 'scope',
          label: 'Scope',
          title: (
            <>
              Ship title search <em>first</em>
            </>
          ),
        },
        {
          content: (
            <Box className="nkzw-stack">
              {tasks.map((t, i) => (
                <div className="nkzw-row" key={t.name}>
                  <strong>{t.name}</strong>
                  <span>
                    {t.needs.length
                      ? 'Requires ' + t.needs.map((n) => tasks[n].name).join(' and ')
                      : 'Independent'}
                  </span>
                  <span
                    style={{
                      color: missing.includes(t) ? 'var(--nkzw-danger)' : 'var(--nkzw-muted)',
                    }}
                  >
                    {missing.includes(t) ? 'Missing' : include[i] ? 'Included' : 'Deferred'}
                  </span>
                </div>
              ))}
              <p>
                Illustrative estimates assume a local store with save events and exclude migrations.
              </p>
            </Box>
          ),
          id: 'dependencies',
          label: 'Dependencies',
          title: 'What has to land first?',
        },
        {
          content: (
            <>
              <p>{status}</p>
              {ready && (
                <div>
                  <CopyButton
                    text={
                      'Implement offline search in dependency order.\n' +
                      plan +
                      '\n' +
                      status +
                      '\nVerify search after editing and reopening a note.'
                    }
                  >
                    Copy plan
                  </CopyButton>
                </div>
              )}
            </>
          ),
          id: 'plan',
          label: 'Plan',
          title: 'Hand off the chosen scope',
        },
      ]}
      title={title}
    />
  );
}
