import { Box, Button, SegmentedControl, Slider } from '@nkzw/design';
import { Scrubber } from '@nkzw/design/scrubber';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { PauseIcon } from '@phosphor-icons/react/Pause';
import { PlayIcon } from '@phosphor-icons/react/Play';
import { useState } from 'react';
import { usePlayback } from '../streaming/usePlayback.js';
import { Dashboard } from './Dashboard.js';
import { ms, timings } from './timings.js';

type Mode = 'replay' | 'trace' | 'steps';
function Clock({ delay, mode }: { delay: number; mode: Mode }) {
  const { first, json, last, measured } = timings(delay);
  const { playing, replay, seek, time, toggle } = usePlayback(json, (first + json) / 2, 0.25);
  const [frame, setFrame] = useState('First render');
  const steps = mode === 'steps';
  const clock = steps ? (frame === 'Request' ? 0 : frame === 'Complete' ? json : first) : time;
  const scale = (n: number) => (100 * n) / json + '%';
  return (
    <>
      {steps && (
        <div className="nkzw-row nkzw-between">
          <SegmentedControl
            label="Moment"
            onChange={setFrame}
            options={['Request', 'First render', 'Complete'].map((value) => ({
              label: value,
              value,
            }))}
            value={frame}
          />
          <strong>{ms(clock)}</strong>
        </div>
      )}
      <div className="nkzw-race" data-trace={mode === 'trace'}>
        {[
          { history: json, music: json, name: 'One response' },
          { history: last, music: first, name: 'Streaming' },
        ].map(({ history, music, name }) => {
          const ready = clock >= music,
            complete = clock >= history;
          return (
            <div className="nkzw-racer" key={name}>
              <div className="nkzw-row nkzw-between">
                <strong>{name}</strong>
                <span>{(ready ? 3 : 0) + Number(complete)} of 4</span>
              </div>
              {mode === 'trace' ? (
                <div className="nkzw-lanes">
                  {[
                    { at: music, label: 'Music' },
                    { at: history, label: 'History' },
                  ].map(({ at, label }) => (
                    <div className="nkzw-lane" key={label}>
                      <div style={{ width: scale(at) }} />
                      <div style={{ width: scale(Math.min(clock, at)) }} />
                      <span className="nkzw-row nkzw-between">
                        <b>{label}</b>
                        {clock >= at ? 'Visible' : 'Waiting'} · {ms(at)}
                      </span>
                    </div>
                  ))}
                  <div className="nkzw-clock" style={{ left: scale(clock) }} />
                </div>
              ) : (
                <Dashboard complete={complete} ready={ready} />
              )}
            </div>
          );
        })}
      </div>
      {!steps && (
        <div className="nkzw-transport">
          <Button
            aria-label={playing ? 'Pause' : 'Play'}
            icon={playing ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
            iconOnly
            onClick={toggle}
          />
          <Button
            aria-label="Replay from start"
            icon={<ArrowCounterClockwiseIcon />}
            iconOnly
            onClick={replay}
          />
          <Slider
            inline
            label="Elapsed time"
            max={json}
            min={0}
            onChange={seek}
            step={1}
            value={clock}
          />
          <strong>{ms(clock)}</strong>
        </div>
      )}
      <div className="nkzw-row nkzw-between">
        <span className="nkzw-muted">
          {measured ? 'Measured' : 'Simulated'}
          {!steps && ' · ¼ speed'}
        </span>
        <strong>
          {json > first
            ? 'Three panels appear ' + ms(json - first) + ' earlier.'
            : 'Both show all four panels at 302 ms.'}
        </strong>
      </div>
    </>
  );
}
export function Experiment({
  change,
  delay,
  mode,
}: {
  change: (n: number) => void;
  delay: number;
  mode: Mode;
}) {
  return (
    <Box className="nkzw-stack nkzw-lab">
      <div className="nkzw-row nkzw-between">
        <span>
          Delay play history by{' '}
          <Scrubber
            label="History delay"
            max={2000}
            min={50}
            onChange={change}
            pixelsPerStep={1.25}
            step={10}
            unit=" ms"
            value={delay}
          />
        </span>
        <div className="nkzw-row">
          {[90, 900].map((n) => (
            <Button aria-pressed={delay === n} key={n} onClick={() => change(n)} size="small">
              {ms(n)}
            </Button>
          ))}
        </div>
      </div>
      <Clock delay={delay} key={delay} mode={mode} />
    </Box>
  );
}
