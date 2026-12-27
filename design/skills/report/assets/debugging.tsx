import { Box, Button, CopyButton, Grid, Switch } from '@nkzw/design';
import { ReportWorkspace } from '@nkzw/design/report-workspace';
import { useState } from 'react';
export const title = 'Failed deletions';
const initial = ['Willow', 'Cedar', 'Birch'];
export default function Report() {
  const [failure, setFailure] = useState(true);
  const [attempts, setAttempts] = useState<Array<{ failed: boolean; name: string }>>([]);
  const original = initial.filter((name) => !attempts.some((item) => item.name === name));
  const restored = initial.filter(
    (name) => !attempts.some((item) => item.name === name && !item.failed),
  );
  const missing = restored.filter((name) => !original.includes(name));
  const remove = (name: string) => setAttempts([...attempts, { failed: failure, name }]);
  const reset = () => {
    setAttempts([]);
    setFailure(true);
  };
  return (
    <ReportWorkspace
      onReset={reset}
      sections={[
        {
          content: (
            <Box className="nkzw-stack">
              <div className="nkzw-row nkzw-between">
                <Switch checked={failure} label="Reject deletes" onChange={setFailure} />
                <Button onClick={reset}>Restore rows</Button>
              </div>
              <Grid columns={2}>
                {[original, restored].map((rows, i) => (
                  <div className="nkzw-stack" key={i}>
                    <h3>{i ? 'Restore on error' : 'Remove immediately'}</h3>
                    {initial.map((name) => (
                      <div className="nkzw-row nkzw-between" key={name} style={{ minHeight: 40 }}>
                        {rows.includes(name) ? (
                          <>
                            <b>{name}</b>
                            <Button onClick={() => remove(name)}>
                              {missing.includes(name) ? 'Retry' : 'Delete'} {name}
                            </Button>
                          </>
                        ) : (
                          <span className="nkzw-muted">Row removed</span>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </Grid>
              <strong aria-live="polite">
                {missing.length
                  ? 'Only the restored list matches the server for ' + missing.join(', ') + '.'
                  : 'Both lists match the server.'}
              </strong>
            </Box>
          ),
          description: 'Delete Cedar, then allow the request to succeed and retry it.',
          id: 'reproduce',
          label: 'Reproduce',
          title: (
            <>
              Restore the row <em>when deletion fails</em>
            </>
          ),
        },
        {
          content: (
            <Box className="nkzw-stack">
              <b>Server rows · {restored.join(', ') || 'None'}</b>
              {attempts.length ? (
                attempts.map((item, i) => (
                  <div className="nkzw-row nkzw-between" key={i}>
                    <span>Delete {item.name}</span>
                    <strong>{item.failed ? 'Rejected' : 'Accepted'}</strong>
                  </div>
                ))
              ) : (
                <p>Delete a row to trace the response.</p>
              )}
            </Box>
          ),
          id: 'events',
          label: 'Trace',
          title: 'What the server accepted',
        },
        {
          content: (
            <>
              <p>This local simulation resolves requests in order and excludes concurrent edits.</p>
              <div>
                <CopyButton
                  text={
                    'Restore the affected row on a rejected delete and offer retry. Verify server and client agree after this sequence. ' +
                    (attempts
                      .map((a) => a.name + (a.failed ? ' rejected' : ' accepted'))
                      .join(', ') || 'Cedar rejected, Cedar accepted')
                  }
                >
                  Copy regression case
                </CopyButton>
              </div>
            </>
          ),
          id: 'fix',
          label: 'Fix',
          title: 'Keep the retry attached to the restored row',
        },
      ]}
      title={title}
    />
  );
}
