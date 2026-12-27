import { Box, CopyButton, SegmentedControl, Switch } from '@nkzw/design';
import { ExplodedView } from '@nkzw/design/exploded-view';
import { ReportWorkspace } from '@nkzw/design/report-workspace';
import { useState } from 'react';

export const title = 'Offline maps';
const layers = [
  {
    art: '<rect width="360" height="240" fill="#dcefd7"/><path d="M0 120Q110 60 180 140T360 120V240H0Z" fill="#97cffa"/><path d="M0 0H130L65 80H0" fill="#9acda1"/>',
    label: 'Terrain',
  },
  {
    art: '<path d="M10 8L170 80 255 237M45 203L132 70 353 31" stroke="#d8a163" stroke-width="13" fill="none"/><path d="M10 8L170 80 255 237M45 203L132 70 353 31" stroke="#fffbe0" stroke-width="8" fill="none"/>',
    label: 'Roads',
  },
  {
    art: '<g fill="#1459cc" stroke="white" stroke-width="4"><circle cx="132" cy="70" r="12"/><circle cx="238" cy="205" r="12"/><circle cx="278" cy="45" r="12"/></g>',
    label: 'Saved places',
  },
].map(({ art, label }) => ({
  label,
  src:
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240">' + art + '</svg>',
    ),
}));
export default function Report() {
  const [offline, setOffline] = useState(true);
  const [policy, setPolicy] = useState('Separate');
  const [revision, reset] = useState(0);
  const visible = layers.filter((_, i) => !offline || i === 2 || policy === 'Separate');
  const message =
    visible.length === 3
      ? 'All three layers are available.'
      : 'Only saved places survive because the shared cache expired.';
  return (
    <ReportWorkspace
      onReset={() => {
        setOffline(true);
        setPolicy('Separate');
        reset((i) => i + 1);
      }}
      sections={[
        {
          content: (
            <Box className="nkzw-stack">
              <div className="nkzw-row nkzw-between">
                <SegmentedControl
                  label="Cache policy"
                  onChange={setPolicy}
                  options={['Shared', 'Separate'].map((value) => ({ label: value, value }))}
                  value={policy}
                />
                <Switch checked={offline} label="Offline" onChange={setOffline} />
              </div>
              <ExplodedView
                aspectRatio={1.5}
                defaultSeparation={65}
                key={revision + '-' + visible.length}
                label="Cached layers"
                layers={visible}
              />
              <strong aria-live="polite">{message}</strong>
            </Box>
          ),
          description:
            'Switch the cache policy after a pin edit and inspect which layers remain offline.',
          id: 'map',
          label: 'Map',
          title: (
            <>
              Keep map tiles <em>when pins change</em>
            </>
          ),
        },
        {
          content: (
            <Box className="nkzw-stack">
              {layers.map(({ label }, i) => (
                <div className="nkzw-row nkzw-between" key={label}>
                  <strong>{label}</strong>
                  {i === 2
                    ? 'Local store → map'
                    : policy === 'Separate'
                      ? 'Tile cache → map'
                      : offline
                        ? 'Cache miss → unavailable'
                        : 'Cache miss → network → map'}
                </div>
              ))}
            </Box>
          ),
          id: 'read',
          label: 'Read path',
          title: 'Follow the read after the edit',
        },
        {
          content: (
            <>
              <p>
                The simulation starts with cached roads and terrain and a local pin edit that
                invalidates the shared cache.
              </p>
              <p>
                Separate keys need their own expiry rules and cannot restore a tile that was never
                downloaded.
              </p>
              <div>
                <CopyButton
                  text={
                    'Test an offline pin edit with separate tile keys. The ' +
                    policy.toLowerCase() +
                    ' policy is currently ' +
                    (offline ? 'offline' : 'online') +
                    '. ' +
                    message
                  }
                >
                  Copy test case
                </CopyButton>
              </div>
            </>
          ),
          id: 'plan',
          label: 'Plan',
          title: 'Invalidate only the changed layer',
        },
      ]}
      title={title}
    />
  );
}
