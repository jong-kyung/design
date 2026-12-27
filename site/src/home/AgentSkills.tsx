import { Popover } from '@base-ui/react/popover';
import {
  AdaptiveSelect,
  Button,
  CopyButton,
  Progress,
  SegmentedControl,
  Slider,
} from '@nkzw/design';
import { ExplodedView } from '@nkzw/design/exploded-view';
import { ArrowRightIcon } from '@phosphor-icons/react/ArrowRight';
import { CornersOutIcon } from '@phosphor-icons/react/CornersOut';
import { PauseIcon } from '@phosphor-icons/react/Pause';
import { PlayIcon } from '@phosphor-icons/react/Play';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Scene, lineLength } from '../examples/BusyPort.js';
import { Dashboard } from '../examples/Dashboard.js';
import { runs } from '../examples/measurements.js';
import { agents, skills, skillPrompt, useAgent, type Skill } from '../examples/skills.js';
import { usePlayback } from '../examples/usePlayback.js';
import { layers } from '../printLayers.js';
import { SiteLink } from '../SiteLink.js';
import { Terminal } from './SetupPreview.js';
import './agentSkills.css';

const tasks: ReadonlyArray<Skill> = ['mockup', 'report', 'design'];
const layouts = [
  { label: 'Inline', value: 'balloon' },
  { label: 'Bottom', value: 'portrait' },
  { label: 'Compact', value: 'rail' },
];
function CommentPin({ container }: { container: React.RefObject<HTMLDivElement | null> }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Comment on the dialogue"
        className="skillPin"
        delay={60}
        openOnHover
      >
        <svg aria-hidden height="31" viewBox="0 0 33 33" width="31">
          <path
            d="M2 30L3 16a14 14 0 1 1 9 13Z"
            fill="currentColor"
            stroke="white"
            strokeWidth="2"
          />
          <g fill="white">
            <circle cx="11" cy="16" r="1.65" />
            <circle cx="17" cy="16" r="1.65" />
            <circle cx="23" cy="16" r="1.65" />
          </g>
        </svg>
      </Popover.Trigger>
      <Popover.Portal className="nkzw-portal" container={container}>
        <Popover.Positioner
          align="end"
          className="nkzw-positioner"
          collisionPadding={24}
          side="top"
          sideOffset={0}
        >
          <Popover.Popup
            aria-label="Comment"
            className="nkzw-popover skillComment"
            initialFocus={false}
          >
            move the chat bubble and message up
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Dialogue({ dialogue, show }: { dialogue: string; show: (value: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [line, advance] = useState(0);
  const [pick, choose] = useState<string>();
  const selected = pick === dialogue;
  return (
    <>
      <SegmentedControl
        label="Dialogue layout"
        onChange={show}
        options={layouts}
        value={dialogue}
        wide
      />
      <div className="skillScene">
        <div className="nkzw-portal" ref={container} />
        <Scene
          advance={() => advance((line + 1) % 3)}
          annotation={dialogue === 'balloon' && <CommentPin container={container} />}
          choices={{ dialogue }}
          decision="dialogue"
          time={(line + 0.875) * lineLength}
        />
      </div>
      <div className="skillResult">
        <div aria-live="polite" className="skillReply">
          <span aria-hidden={selected}>Choose the layout you prefer.</span>
          <div aria-hidden={!selected}>
            Reply in the same chat
            <strong>“Apply my picks and build the feature.”</strong>
          </div>
        </div>
        <Button
          appearance="tinted"
          aria-pressed={selected}
          onClick={() => choose(selected ? undefined : dialogue)}
          tone={selected ? 'neutral' : 'success'}
        >
          {selected ? 'Chosen' : 'Choose'}
        </Button>
      </div>
    </>
  );
}

function Streaming() {
  const [delay, select] = useState(String(runs[0].delay));
  const { first, json, last } = runs.find((run) => String(run.delay) === delay)!;
  const { playing, seek, time, toggle } = usePlayback(json, first, 0.5);
  return (
    <>
      <SegmentedControl
        label="Panel delay"
        onChange={(value) => {
          select(value);
          seek(null);
        }}
        options={runs.toReversed().map((run) => ({
          label: run.delay + ' ms delay',
          value: String(run.delay),
        }))}
        value={delay}
        wide
      />
      <div className="skillReplay">
        <div className="skillFinding">
          {first === json ? (
            'Both versions load together'
          ) : (
            <>
              Three panels load <em>{json - first} ms sooner</em>
            </>
          )}
        </div>
        {[
          { first, last, title: 'Streaming' },
          { first: json, last: json, title: 'One response' },
        ].map((panel) => (
          <Dashboard
            {...panel}
            key={panel.title}
            time={time}
            waiting={
              <Progress
                label={`Waiting for data · ${panel.first - time} ms left`}
                max={panel.first}
                showValue={false}
                value={time}
              />
            }
          />
        ))}
      </div>
      <div className="skillResult skillPlayback">
        <Button
          aria-label={playing ? 'Pause replay' : 'Play replay'}
          icon={playing ? <PauseIcon weight="fill" /> : <PlayIcon weight="fill" />}
          iconOnly
          onClick={toggle}
        />
        <Slider
          inline
          label="Replay time"
          max={json}
          min={0}
          onChange={seek}
          step={1}
          unit=" ms"
          value={time}
        />
        <output aria-live="off">{time} ms</output>
      </div>
    </>
  );
}

const arrangements = [
  { label: 'Stack', value: 'depth' },
  { label: 'Side by side', value: 'spread' },
] as const;

function PrintStudio() {
  const [view, arrange] = useState<'depth' | 'spread'>('depth');
  return (
    <>
      <SegmentedControl
        label="Layer layout"
        onChange={arrange}
        options={arrangements}
        value={view}
        wide
      />
      <div className="skillStudio">
        <ExplodedView aspectRatio={5 / 6} label="Blue hour" layers={layers} variant={view} />
      </div>
    </>
  );
}

const examples = {
  design: { Demo: PrintStudio, label: 'Explore layers', link: '/components#exploded-view' },
  mockup: { Demo: Dialogue, label: 'Open full review', link: '/mockup' },
  report: { Demo: Streaming, label: 'Open full report', link: '/report' },
};

function useTaskPreview() {
  const [active, show] = useState<Skill>('mockup');
  const preview = useRef<HTMLDivElement>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const timer = useRef<number>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function reset() {
    clearTimeout(timer.current);
    origin.current = null;
  }

  function activate(key: Skill) {
    reset();
    show(key);
  }

  function hover(key: Skill, event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== 'mouse' || !matchMedia('(any-hover: hover)').matches) {
      return;
    }
    clearTimeout(timer.current);
    const { clientX: x, clientY: y } = event;
    const start = origin.current;
    function select() {
      origin.current = { x, y };
      if (key !== active) {
        show(key);
      }
    }

    if (key !== active && start && x > start.x && preview.current) {
      const { bottom, left, top } = preview.current.getBoundingClientRect();
      // Keep the last point on the active row as the tip of a triangle to the preview.
      // The stacked layout has no preview to the right.
      if (left > x) {
        const fraction = (x - start.x) / (left - start.x);
        const upper = start.y + fraction * (top - start.y);
        const lower = start.y + fraction * (bottom - start.y);
        if (y >= upper - 2 && y <= lower + 2) {
          // A pause on a crossed row is intentional, even inside the triangle.
          timer.current = window.setTimeout(select, 150);
          return;
        }
      }
    }
    select();
  }

  return { activate, active, cancel: () => clearTimeout(timer.current), hover, preview, reset };
}

export function AgentSkills() {
  const { agent, select } = useAgent();
  const [dialogue, setDialogue] = useState(layouts[0].value);
  const { activate, active, cancel, hover, preview, reset } = useTaskPreview();
  const command = 'pnpx @nkzw/design install --agent ' + agent.value;
  return (
    <section aria-labelledby="agent-skills-heading" className="agentSkills" id="agent-skills">
      <div className="skillIntro">
        <h2 id="agent-skills-heading">Use Apollo with your agent</h2>
        <p>A skill gives your coding agent instructions and examples for a specific task.</p>
        <div aria-label="Choose a task" className="skillTasks" onPointerLeave={reset} role="group">
          {tasks.map((key) => (
            <button
              aria-pressed={active === key}
              key={key}
              onClick={() => activate(key)}
              onFocus={() => activate(key)}
              onPointerLeave={cancel}
              onPointerMove={(event) => hover(key, event)}
              type="button"
            >
              {skills[key].goal}
              <code>
                {agent.prefix}
                {key}
              </code>
              <ArrowRightIcon aria-hidden />
            </button>
          ))}
        </div>
        <div className="skillInstall">
          <strong>Install skills</strong>
          <AdaptiveSelect
            label="Coding agent"
            onChange={select}
            options={agents}
            overflow="order"
            value={agent.value}
            wide
          />
          <div className="skillCommand">
            <Terminal command={command} inline />
            <CopyButton iconOnly inline text={command}>
              Copy install command
            </CopyButton>
          </div>
          <p>Run this in your terminal, restart your agent and paste a prompt into chat.</p>
        </div>
      </div>
      <div className="skillExamples" ref={preview}>
        {tasks.map((key) => {
          const { name, prompt, request } = skillPrompt(agent.prefix, key);
          const { Demo, label, link } = examples[key];
          return (
            <div className="skillExample" inert={active !== key} key={key}>
              <div className="skillLine">
                <strong>Ask in chat</strong>
                <SiteLink
                  href={
                    key === 'mockup' ? link + '#mockups/dialogue/' + dialogue + '/preview' : link
                  }
                >
                  <CornersOutIcon aria-hidden weight="bold" />
                  {label}
                </SiteLink>
              </div>
              <div className="skillPrompt">
                <div>
                  <code>{name}</code> {request}
                </div>
                <CopyButton iconOnly inline text={prompt}>
                  {'Copy ' + key + ' prompt'}
                </CopyButton>
              </div>
              <Demo dialogue={dialogue} show={setDialogue} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
