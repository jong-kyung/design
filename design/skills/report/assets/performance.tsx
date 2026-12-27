import { ReportWorkspace } from '@nkzw/design/report-workspace';
import { useState } from 'react';
import { Evidence } from './performance/Evidence.js';
import { Experiment } from './performance/Experiment.js';
import { Handoff } from './performance/Handoff.js';

export const title = 'Streaming in fate';

export default function Report() {
  const [delay, setDelay] = useState(900);
  const [revision, reset] = useState(0);
  return (
    <ReportWorkspace
      key={revision}
      onReset={() => {
        setDelay(900);
        reset((n) => n + 1);
      }}
      sections={[
        {
          content: <Experiment change={setDelay} delay={delay} mode="replay" />,
          description: 'Stream independent panels when slow play history would hold up the page.',
          id: 'experiment',
          label: 'Experiment',
          title: (
            <>
              Show the album <em>before history</em>
            </>
          ),
        },
        {
          content: (
            <Evidence
              delay={delay}
              key={delay}
              mode="linked"
              run={(n) => {
                setDelay(n);
                document.getElementById('experiment')?.scrollIntoView();
              }}
            />
          ),
          description: 'The model keeps the first render at 302 ms and ignores network overhead.',
          id: 'evidence',
          label: 'Evidence',
          title: (
            <>
              The advantage starts <em>after 302 ms</em>
            </>
          ),
        },
        {
          content: <Handoff delay={delay} mode="map" />,
          description: 'Change the assumptions to see what the agent should do next.',
          id: 'plan',
          label: 'Plan',
          title: (
            <>
              Should we <em>ship streaming?</em>
            </>
          ),
        },
      ]}
      title={title}
    />
  );
}
