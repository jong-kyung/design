import { MarkdownEditor } from '@nkzw/design-editor';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/ArrowCounterClockwise';
import { ArrowLeftIcon } from '@phosphor-icons/react/ArrowLeft';
import { ArrowRightIcon } from '@phosphor-icons/react/ArrowRight';
import { CaretDownIcon } from '@phosphor-icons/react/CaretDown';
import { ChatCircleDotsIcon } from '@phosphor-icons/react/ChatCircleDots';
import { CheckIcon } from '@phosphor-icons/react/Check';
import { DeviceMobileIcon } from '@phosphor-icons/react/DeviceMobile';
import { DotsThreeIcon } from '@phosphor-icons/react/DotsThree';
import { GridFourIcon } from '@phosphor-icons/react/GridFour';
import { KeyboardIcon } from '@phosphor-icons/react/Keyboard';
import { ListChecksIcon } from '@phosphor-icons/react/ListChecks';
import { NotePencilIcon } from '@phosphor-icons/react/NotePencil';
import { PlayIcon } from '@phosphor-icons/react/Play';
import { StarIcon } from '@phosphor-icons/react/Star';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  Button,
  CopyButton,
  Dialog,
  DropdownMenu,
  Popover,
  SegmentedControl,
  Tooltip,
} from './index.js';
import { useMessages } from './locale.js';
import { Markdown } from './Markdown.js';
import {
  readExport,
  summarize,
  validate,
  type MockupReview,
  type Records,
  type Entry,
} from './mockup-model.js';
import { useReviewStore } from './mockup-storage.js';
import { MockupCanvas } from './MockupCanvas.js';
import '#styles/layout';
import '#styles/mockups';

export type { MockupComment, MockupReview, MockupDecision, MockupOption } from './mockup-model.js';
type Mode = 'preview' | 'overview' | 'together' | 'choices' | 'chosen';
type View = { mode: Mode; screen: string; variant: string };
type Row = ReturnType<typeof summarize>['rows'][number];
type Option = Row['decision']['options'][number];
export type MockupWorkspaceProps = {
  appearance?: {
    actions?: 'tint' | 'neutral';
    flow?: 'toolbar' | 'sidebar';
    marker?: 'bubble' | 'cursor';
    recommendation?: 'star' | 'text';
    selection?: 'gold' | 'green';
  };
  /** Leave the host page’s URL and global keyboard shortcuts alone. */
  embedded?: boolean;
  endpoint?: string;
  /** Destination fragment for routers that mount the review before updating the URL. */
  initialHash?: string;
  /** Receive the current revision’s choices, notes and comments, keyed by decision ID. */
  onReviewChange?: (entries: Readonly<Records>) => void;
  render: (props: {
    choices: Readonly<Record<string, string>>;
    decision: string;
    thumbnail: boolean;
    variant: string;
  }) => ReactNode;
  /** Offer a combined preview when multiple decisions form a distinct end-to-end flow. */
  renderChoices?: (choices: Readonly<Record<string, string>>) => ReactNode;
  review: MockupReview;
  /** Keep lightweight, content-sized previews mounted so scrolling never swaps their height. */
  thumbnailMode?: 'fit' | 'natural';
};

function readView(review: MockupReview, embedded: boolean, hash = location.hash): View {
  const [base, screen, variant, mode] = hash.slice(1).split('/');
  if (!embedded && base === 'mockups' && screen && variant) {
    return {
      mode:
        mode === 'overview' || mode === 'together' || mode === 'choices' || mode === 'chosen'
          ? mode
          : 'preview',
      screen,
      variant,
    };
  }
  try {
    const saved = JSON.parse(localStorage.getItem('nkzw.mockups.' + review.id + '.view') ?? 'null');
    if (saved && review.decisions.some(({ id }) => id === saved.screen)) {
      return saved;
    }
  } catch {
    /* The queue also works without storage. */
  }
  return {
    mode: review.decisions.length > 1 ? 'overview' : 'preview',
    screen: review.decisions[0].id,
    variant: '',
  };
}

function Snapshot({ children }: { children: () => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useLayoutEffect(() => {
    const node = ref.current!;
    const resize = new ResizeObserver(() =>
      node.style.setProperty('--nkzw-fit', String(node.clientWidth / 960)),
    );
    resize.observe(node);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '360px',
    });
    observer.observe(node);
    return () => {
      resize.disconnect();
      observer.disconnect();
    };
  }, []);
  return (
    <div aria-hidden className="mock-fit" inert ref={ref}>
      <div>{visible && children()}</div>
    </div>
  );
}

function Import({
  replace,
  review,
}: {
  replace: (records: Records) => void;
  review: MockupReview;
}) {
  const m = useMessages();
  const picker = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Records | null>(null);
  const [invalid, setInvalid] = useState(false);
  return (
    <>
      <input
        accept=".json,application/json"
        hidden
        onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (!file) {
            return;
          }
          try {
            setDraft(readExport(review, JSON.parse(await file.text())));
            setInvalid(false);
          } catch {
            setDraft(null);
            setInvalid(true);
          }
        }}
        ref={picker}
        type="file"
      />
      <Button onClick={() => picker.current?.click()}>{m.importJSON}</Button>
      {invalid && <p role="alert">{m.invalidExport}</p>}
      {draft && (
        <div aria-label={m.confirmImport} className="nkzw-stack" role="group">
          <strong>{m.replaceChoices}</strong>
          <p>{summarize(review, draft, m).summary}</p>
          <div className="nkzw-row">
            <Button onClick={() => setDraft(null)}>{m.cancel}</Button>
            <Button onClick={() => replace(draft)} tone="danger">
              {m.replaceDecisions}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

// The initial screen depends on the URL fragment and the reader's local draft.
// Keep both out of server rendering and the matching hydration pass.
const subscribe = () => () => {};
export function MockupWorkspace(props: MockupWorkspaceProps) {
  const browser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  validate(props.review);
  if (!browser) {
    return null;
  }
  return (
    <Workspace key={JSON.stringify([props.review.id, props.endpoint, props.embedded])} {...props} />
  );
}

function useReviewKeys(
  root: React.RefObject<HTMLDivElement | null>,
  embedded: boolean,
  disabled: boolean,
  handle: (event: KeyboardEvent, target: Element) => void,
) {
  useEffect(() => {
    if (disabled) {
      return;
    }
    function onKey(e: KeyboardEvent) {
      const target = e.target as Element | null;
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        (e.shiftKey && e.key !== '?') ||
        e.metaKey ||
        e.isComposing ||
        !target?.closest
      ) {
        return;
      }
      if ((embedded || target !== document.body) && !root.current?.contains(target)) {
        return;
      }
      if (
        target.closest(
          'input:not([type="radio"]),textarea,select,[contenteditable],.mock-canvas,[role="dialog"],[role="menu"],[role="slider"]',
        )
      ) {
        return;
      }
      handle(e, target);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [disabled, embedded, handle, root]);
}

function Workspace({
  appearance,
  embedded = false,
  endpoint,
  initialHash,
  onReviewChange,
  render,
  renderChoices,
  review,
  thumbnailMode = 'fit',
}: MockupWorkspaceProps) {
  const m = useMessages();
  const shortcuts = [
    { keys: 'Shift + click', label: m.commentShortcut },
    { keys: '⌘ ↵', label: m.closeComment },
    { keys: '← →', label: m.browseOptions },
    { keys: '↑ ↓ / K J', label: m.switchDecision },
    { keys: 'Enter', label: m.focusedDesign },
    { keys: 'N', label: m.nextOpen },
    { keys: 'O', label: m.overview },
    { keys: 'C', label: m.reviewChoices },
    { keys: 'Esc', label: m.gridOrPreview },
    { keys: '?', label: m.keyboardShortcuts },
  ];
  const { loading, problem, records, store, warning } = useReviewStore(review, endpoint, embedded);
  const { choices, exportData, rows, summary } = summarize(review, records, m);
  const lastReview = useRef<string>(undefined);
  useEffect(() => {
    if (loading || !onReviewChange) {
      return;
    }
    const entries = Object.fromEntries(
      review.decisions.map(({ id, revision }) => [id, records[id + '/' + revision] ?? {}]),
    );
    // An embedded host may pass a new callback on every render.
    const key = JSON.stringify([review.decisions.map(({ revision }) => revision), entries]);
    if (lastReview.current !== key) {
      lastReview.current = key;
      onReviewChange(entries);
    }
  }, [lastReview, loading, onReviewChange, records, review.decisions]);
  const [view, setView] = useState(() => readView(review, embedded, initialHash));
  const [panel, dialog] = useState<'' | 'shortcuts' | 'decisions' | 'notes' | 'discard'>('');
  const [compact, narrow] = useState(false);
  const [pendingOnly, filter] = useState(false);
  const [generation, reset] = useState(0);
  const current = rows.find((row) => row.decision.id === view.screen) ?? rows[0];
  const { decision, entry, prior } = current;
  const picked = rows.filter((row) => row.selected);
  const chosen = view.mode === 'chosen' && !!current.selected;
  const gallery = view.mode === 'choices' || (view.mode === 'chosen' && !chosen);
  const choiceIndex = picked.indexOf(current);
  const option = chosen
    ? current.selected!
    : (decision.options.find((item) => item.id === view.variant) ??
      current.selected ??
      decision.options[0]);
  const overview = view.mode === 'overview';
  const renderCombined = rows.length > 1 ? renderChoices : undefined;
  const together = view.mode === 'together' && !!renderCombined && picked.length > 0;
  const [armed, arm] = useState(false);
  const [focusPin, focus] = useState<string>();
  const open = rows.filter((row) => !row.selected);
  const visibleRows = pendingOnly ? open : rows;
  const index = rows.indexOf(current);
  const next = [...rows.slice(index + 1), ...rows.slice(0, index)].find((row) => !row.selected);
  const restoreFocus = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const grid = root.current?.querySelector('.mock-scroll');
    if (!grid) {
      return;
    }
    const tile = grid.querySelector<HTMLButtonElement>('.mock-snapshot > button[data-current]');
    const group = tile?.closest<HTMLElement>(overview ? 'section' : '.mock-tile');
    grid.scrollTop = group?.offsetTop ?? 0;
    if (restoreFocus.current) {
      restoreFocus.current = false;
      tile?.focus({ preventScroll: true });
    }
  }, [overview, gallery]);

  function navigate(row: Row, item?: Option, mode: Mode = 'preview') {
    const selected = item ?? row.selected ?? row.decision.options[0];
    const value = { mode, screen: row.decision.id, variant: selected.id };
    arm(false);
    focus(undefined);
    setView(value);
    dialog('');
    if (mode !== 'overview') {
      filter(false);
    }
    if (!embedded) {
      const hash = '#mockups/' + [value.screen, value.variant, mode].join('/');
      try {
        history.replaceState(history.state, '', hash);
      } catch {
        /* File previews can restrict history. */
      }
    }
    try {
      localStorage.setItem('nkzw.mockups.' + review.id + '.view', JSON.stringify(value));
    } catch {
      /* The decision store reports storage errors. */
    }
  }
  useEffect(() => {
    if (embedded) {
      return;
    }
    const read = () => {
      arm(false);
      focus(undefined);
      setView(readView(review, embedded));
      dialog('');
      filter(false);
    };
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [embedded, review]);
  useReviewKeys(root, embedded, !!panel || !!loading || armed, (e, target) => {
    const key = e.key.toLowerCase();
    const horizontal = key === 'arrowleft' || key === 'arrowright';
    const vertical = key === 'arrowup' || key === 'arrowdown' || key === 'j' || key === 'k';
    if (e.repeat && !horizontal && !vertical) {
      return;
    }
    if (key === '?') {
      dialog('shortcuts');
    } else if (key === 'o') {
      navigate(current, option, 'overview');
    } else if (key === 'c') {
      navigate(current, option, 'choices');
    } else if (key === 'n' && next) {
      navigate(next);
    } else if (key === 'escape') {
      restoreFocus.current = !gallery && !together && !overview;
      navigate(
        current,
        option,
        chosen ? 'choices' : gallery || together || overview ? 'preview' : 'overview',
      );
    } else if ((horizontal || vertical) && !together) {
      if (target.closest('[role="radiogroup"]') && key.startsWith('arrow')) {
        return;
      }
      const delta = key === 'arrowleft' || key === 'arrowup' || key === 'k' ? -1 : 1;
      if (gallery || overview) {
        const buttons = Array.from(
          root.current!.querySelectorAll<HTMLButtonElement>('.mock-snapshot > button'),
        );
        const focused = buttons.indexOf(target as HTMLButtonElement);
        if (!buttons.length) {
          return;
        }
        let destination = (focused + delta + buttons.length) % buttons.length;
        if (focused < 0) {
          destination = Math.max(
            0,
            buttons.findIndex((button) => button.hasAttribute('data-current')),
          );
        } else if (overview && vertical) {
          const groups = Array.from(root.current!.querySelectorAll('.mock-overview > section'));
          const group = groups.indexOf(target.closest('section')!);
          const nextGroup = groups[(group + delta + groups.length) % groups.length];
          const column = buttons
            .filter((button) => groups[group].contains(button))
            .indexOf(target as HTMLButtonElement);
          const options = buttons.filter((button) => nextGroup.contains(button));
          destination = buttons.indexOf(options[Math.min(column, options.length - 1)]);
        }
        buttons[destination].focus();
      } else if (chosen) {
        navigate(
          picked[(choiceIndex + delta + picked.length) % picked.length],
          undefined,
          'chosen',
        );
      } else if (horizontal) {
        const { options } = decision;
        navigate(
          current,
          options[(options.indexOf(option) + delta + options.length) % options.length],
        );
      } else {
        navigate(rows[(index + delta + rows.length) % rows.length]);
      }
    } else {
      return;
    }
    e.preventDefault();
  });

  function change(row: Row, patch: Entry) {
    const updated = { ...records };
    delete updated[row.key];
    const value = { ...row.entry, ...patch };
    if (value.choice || value.note || value.revise || value.comments?.length) {
      updated[row.key] = value;
    }
    store.edit(updated);
  }
  function pick(row: Row, item: Option) {
    const chosen = row.selected === item;
    return (
      <Button
        aria-label={chosen ? m.clearOption(item.name) : m.chooseOption(item.name)}
        aria-pressed={chosen}
        className="mock-pick"
        icon={chosen ? <CheckIcon weight="bold" /> : undefined}
        onClick={() => change(row, { choice: chosen ? undefined : item.id, revise: false })}
        tone={chosen ? undefined : 'success'}
      >
        {chosen ? m.chosen : m.choose}
      </Button>
    );
  }
  function preview(row: Row, item: Option, thumbnail: boolean) {
    const id = row.decision.id;
    return render({
      choices: { ...choices, [id]: item.id },
      decision: id,
      thumbnail,
      variant: item.id,
    });
  }
  const noteLabel = m.notesOn(decision.title.toLowerCase());
  const notes = (
    <div className="mock-note nkzw-stack" data-nkzw-gap="8">
      {prior && !current.selected && (
        <div className="mock-prior">
          <strong>{m.previousDecision}</strong>
          <span>
            {decision.options.find((item) => item.id === prior.choice)?.label ??
              prior.choice ??
              (prior.revise ? m.changesRequested : m.open)}
          </span>
          {prior.comments?.map((pin) => (
            <Markdown headingOffset={2} key={pin.id}>
              {pin.text}
            </Markdown>
          ))}
          {prior.note && <Markdown headingOffset={2}>{prior.note}</Markdown>}
        </div>
      )}
      <strong>{noteLabel}</strong>
      <MarkdownEditor
        aria-label={noteLabel}
        key={current.key}
        onChange={(note) => change(current, { note })}
        placeholder={m.notePlaceholder}
        toolbar={false}
        value={entry.note ?? ''}
      />
    </div>
  );
  // Only the local review server gives the agent access to the saved choices.
  const handoff =
    store.local && picked.length > 0 && !problem && !loading ? (
      <div className="nkzw-review-handoff" role="status">
        <strong>{m.replyInChat}</strong>
        <span>{m.applyPicks}</span>
      </div>
    ) : null;
  const decisions = (
    <Popover
      align="end"
      className="nkzw-mock-decisions"
      label={m.decisions}
      onOpenChange={(open) => dialog(open ? 'decisions' : '')}
      open={panel === 'decisions'}
      title={m.decisions}
      trigger={
        <Button aria-label={m.decisions} icon={<ListChecksIcon />} iconOnly title={m.decisions} />
      }
    >
      <div className="mock-summary nkzw-stack" data-nkzw-gap="16">
        {rows.map((row) => (
          <div className="mock-record" key={row.key}>
            <div className="mock-line">
              <strong>{row.decision.title}</strong>
              <Button onClick={() => navigate(row)}>{row.state}</Button>
            </div>
            {row.entry.comments?.map((pin) => {
              const item = row.decision.options.find((i) => i.id === pin.variant);
              return (
                <div className="nkzw-review-record" key={pin.id}>
                  <Button
                    disabled={!item || (!!pin.composition && !picked.length)}
                    onClick={() => {
                      navigate(row, item, pin.composition ? 'together' : 'preview');
                      focus(pin.id);
                      reset((n) => n + 1);
                    }}
                    variant="quiet"
                  >
                    {(pin.composition ? m.combinedPreview : (item?.name ?? pin.variant)) +
                      ' · ' +
                      pin.target}
                  </Button>
                  <Markdown headingOffset={2}>{pin.text}</Markdown>
                </div>
              );
            })}
            {row.entry.note && <Markdown headingOffset={2}>{row.entry.note}</Markdown>}
          </div>
        ))}
        <div className="mock-line">
          <CopyButton text={summary}>{m.copyDecisions}</CopyButton>
          <a
            className="nkzw-button"
            download={review.id + '.json'}
            href={
              'data:application/json;charset=utf-8,' +
              encodeURIComponent(JSON.stringify(exportData, null, 2))
            }
          >
            {m.exportJSON}
          </a>
          <Import
            replace={(records) => {
              store.edit(records);
              dialog('');
            }}
            review={review}
          />
        </div>
      </div>
    </Popover>
  );
  const restart = () => {
    focus(undefined);
    reset((n) => n + 1);
  };
  const toggleLabel = together
    ? m.backToReview
    : chosen
      ? m.choices
      : overview
        ? m.preview
        : m.overview;
  const flow = renderCombined && !together && (
    <Button
      aria-label={m.combinedPreview}
      className="nkzw-review-flow"
      data-complete={open.length === 0 || undefined}
      disabled={!picked.length}
      icon={<PlayIcon weight="fill" />}
      onClick={() => navigate(current, option, 'together')}
      title={m.combinedPreview}
    >
      <span>{m.combinedPreview}</span>
    </Button>
  );
  const toggle = (
    <Button
      aria-label={toggleLabel}
      className="nkzw-review-browse"
      icon={overview || together ? <ArrowLeftIcon /> : <GridFourIcon />}
      onClick={() =>
        navigate(
          current,
          option,
          chosen ? 'choices' : overview || together ? 'preview' : 'overview',
        )
      }
    >
      <span>{toggleLabel}</span>
    </Button>
  );
  function badge(row: Row, item: Option) {
    const advice = row.data.recommendation;
    const suggested = advice?.option === item.id;
    const selected = row.selected === item;
    if (!selected && !suggested) {
      return null;
    }
    const label = selected ? (suggested ? m.chosenRecommendation : m.chosen) : m.recommended;
    return (
      <Tooltip
        content={label}
        delay={150}
        description={suggested ? advice.reason : undefined}
        side="bottom"
      >
        <span
          aria-label={label}
          className="nkzw-review-badge"
          data-choice={selected ? (appearance?.selection ?? 'gold') : undefined}
        >
          {suggested ? (
            appearance?.recommendation === 'text' ? (
              m.recommended
            ) : (
              <StarIcon size={13} weight="fill" />
            )
          ) : (
            <CheckIcon size={13} weight="bold" />
          )}
        </span>
      </Tooltip>
    );
  }
  function tile(row: Row, item: Option) {
    return (
      <div
        className="mock-tile"
        data-picked={!gallery && row.selected === item}
        key={row.key + '/' + item.id}
      >
        <div className="mock-snapshot">
          {thumbnailMode === 'natural' ? (
            <div aria-hidden className="mock-natural" inert>
              {preview(row, item, true)}
            </div>
          ) : (
            <Snapshot>{() => preview(row, item, true)}</Snapshot>
          )}
          <button
            aria-label={m.openOption((gallery ? row.decision.title + ' · ' : '') + item.name)}
            data-current={(current === row && (gallery || option === item)) || undefined}
            onClick={() => navigate(row, item, gallery ? 'chosen' : 'preview')}
            type="button"
          />
        </div>
        <div className="mock-line">
          <strong className="nkzw-review-option">
            {gallery ? row.decision.title : item.name}
            {!gallery && badge(row, item)}
          </strong>
          {gallery ? (
            <Button onClick={() => navigate(row, item)}>{m.compare}</Button>
          ) : (
            pick(row, item)
          )}
        </div>
        {gallery ? <p>{item.name}</p> : item.description && <p>{item.description}</p>}
      </div>
    );
  }
  return (
    <div className="mock-host" data-actions={appearance?.actions} data-nkzw="auto" ref={root}>
      {(warning || problem) && (
        <div className="mock-error" role="alert">
          {warning && m[warning]}
          {problem === 'conflict' ? (
            <>
              {m.conflict}
              <Button onClick={() => dialog('discard')}>{m.reloadShared}</Button>
            </>
          ) : problem === 'offline' ? (
            <>
              {m.syncFailure}
              <Button onClick={() => void store.load()}>{m.retry}</Button>
            </>
          ) : null}
        </div>
      )}
      <div aria-busy={loading} className="mock-shell" inert={!!loading}>
        <aside className="mock-side">
          <div className="mock-side-title">
            <strong>{review.title}</strong>
            <span>{m.itemCount(String(rows.length - open.length), String(rows.length))}</span>
          </div>
          <nav aria-label={m.decisions}>
            {rows.map((row) => (
              <button
                aria-current={!gallery && !together && current === row ? 'page' : undefined}
                key={row.key}
                onClick={() =>
                  navigate(
                    row,
                    undefined,
                    (chosen || gallery) && row.selected ? 'chosen' : 'preview',
                  )
                }
                type="button"
              >
                {row.decision.icon}
                <span>
                  {row.decision.title}
                  <small>
                    {row.state}
                    {row.entry.comments?.length
                      ? ' · ' +
                        (row.entry.comments.length === 1
                          ? m.oneComment
                          : m.commentCount(String(row.entry.comments.length)))
                      : ''}
                  </small>
                </span>
                {row.selected && <CheckIcon size={16} weight="bold" />}
              </button>
            ))}
          </nav>
          <Button
            aria-pressed={gallery || chosen}
            icon={<GridFourIcon />}
            onClick={() => navigate(current, option, 'choices')}
          >
            {m.reviewChoices}
          </Button>
          {appearance?.flow === 'sidebar' && flow}
          {handoff}
          <div className="mock-grow" />
          {!together && !gallery && !overview && (
            <Button icon={<NotePencilIcon />} onClick={() => dialog('notes')} variant="quiet">
              {entry.note ? m.editNote : m.addNote}
            </Button>
          )}
          <Button icon={<KeyboardIcon />} onClick={() => dialog('shortcuts')} variant="quiet">
            {m.keyboardShortcuts}
          </Button>
        </aside>
        <div className="mock-main">
          <div className="mock-toolbar">
            {gallery ? (
              <strong>{m.reviewChoices}</strong>
            ) : chosen ? (
              <strong>
                {decision.title} · {option.name}
              </strong>
            ) : overview ? (
              <strong>{m.overview}</strong>
            ) : together ? (
              <strong>{m.combinedPreview}</strong>
            ) : (
              <div className="mock-mobile nkzw-review-jump">
                <DropdownMenu
                  items={rows.map((row) => ({ label: row.decision.title, value: row.decision.id }))}
                  label={m.decision}
                  onChange={(id) => navigate(rows.find((row) => row.decision.id === id) ?? current)}
                  trigger={
                    <Button icon={<CaretDownIcon />} iconPosition="end" variant="quiet">
                      <span>{decision.title}</span>
                    </Button>
                  }
                  value={decision.id}
                />
              </div>
            )}
            {!together && !gallery && !chosen && (
              <div className="mock-options">
                {overview ? (
                  <SegmentedControl
                    label={m.filterDecisions}
                    onChange={(id) => filter(id === 'open')}
                    options={[
                      { label: m.allDecisions, value: 'all' },
                      { label: m.needsReview(String(open.length)), value: 'open' },
                    ]}
                    value={pendingOnly ? 'open' : 'all'}
                  />
                ) : (
                  decision.options.length > 1 && (
                    <SegmentedControl
                      label={m.preview}
                      onChange={(id) =>
                        navigate(
                          current,
                          decision.options.find((item) => item.id === id),
                        )
                      }
                      options={decision.options.map((item) => ({
                        ariaLabel: item.name,
                        label: (
                          <span
                            className="nkzw-review-option"
                            data-reserve={
                              current.data.recommendation?.option !== item.id || undefined
                            }
                          >
                            {item.name}
                            {badge(current, item)}
                          </span>
                        ),
                        value: item.id,
                      }))}
                      value={option.id}
                    />
                  )
                )}
              </div>
            )}
            <div className="mock-tools">
              {!overview && !gallery && (
                <>
                  <Button
                    aria-label={m.resetPreview}
                    icon={<ArrowCounterClockwiseIcon />}
                    iconOnly
                    onClick={restart}
                    title={m.resetPreview}
                    variant="quiet"
                  />
                  <Button
                    aria-label={m.narrowPreview}
                    aria-pressed={compact}
                    icon={<DeviceMobileIcon />}
                    iconOnly
                    onClick={() => narrow(!compact)}
                    title={m.narrowPreview}
                    variant="quiet"
                  />
                </>
              )}
              {!overview && !gallery && (
                <Tooltip content={m.commentShortcut} shortcut="Shift" side="bottom">
                  <Button
                    aria-label={m.comment}
                    aria-pressed={armed}
                    className="nkzw-review-comment-tool"
                    icon={<ChatCircleDotsIcon weight={armed ? 'fill' : 'regular'} />}
                    onClick={() => arm(!armed)}
                  >
                    <span>{m.comment}</span>
                  </Button>
                </Tooltip>
              )}
              {appearance?.flow === 'sidebar' ? <div className="mock-mobile">{flow}</div> : flow}
              {toggle}
              {decisions}
              <div className="mock-mobile">
                <DropdownMenu
                  action={(id) => {
                    if (id === 'reset') {
                      restart();
                    } else if (id === 'choices') {
                      navigate(current, option, 'choices');
                    } else {
                      dialog(id === 'notes' ? 'notes' : 'shortcuts');
                    }
                  }}
                  align="end"
                  items={[
                    ...(!gallery && !chosen ? [{ label: m.reviewChoices, value: 'choices' }] : []),
                    { label: m.keyboardShortcuts, value: 'shortcuts' },
                    ...(!together && !gallery ? [{ label: m.notes, value: 'notes' }] : []),
                    ...(!overview && !gallery ? [{ label: m.resetPreview, value: 'reset' }] : []),
                  ]}
                  label={m.more}
                  trigger={
                    <Button aria-label={m.more} icon={<DotsThreeIcon weight="bold" />} iconOnly />
                  }
                />
              </div>
            </div>
          </div>
          {gallery ? (
            <div className="mock-scroll">
              {picked.length ? (
                <>
                  <div className="mock-tiles nkzw-mock-choices">
                    {picked.map((row) => tile(row, row.selected!))}
                  </div>
                  {handoff}
                </>
              ) : (
                <div className="nkzw-panel nkzw-row nkzw-between">
                  {m.chooseInOverview}
                  <Button onClick={() => navigate(current, option, 'overview')}>
                    {m.browseDesigns}
                  </Button>
                </div>
              )}
            </div>
          ) : overview ? (
            <div className="mock-scroll">
              <div className="mock-overview">
                {pendingOnly && !open.length && (
                  <Button onClick={() => filter(false)}>{m.showAll}</Button>
                )}
                {visibleRows.map((row) => (
                  <section key={row.key}>
                    <div className="mock-heading">
                      <h2>{row.decision.title}</h2>
                      <span className="mock-status">{row.decision.task}</span>
                      <Button
                        onClick={() => {
                          navigate(row, current === row ? option : undefined, 'overview');
                          dialog('notes');
                        }}
                        variant="quiet"
                      >
                        {row.entry.note ? m.editNote : m.addNote}
                      </Button>
                    </div>
                    <div
                      className="mock-tiles"
                      style={
                        {
                          '--nkzw-columns': Math.min(row.decision.options.length, 3),
                        } as React.CSSProperties
                      }
                    >
                      {row.decision.options.map((item) => tile(row, item))}
                    </div>
                  </section>
                ))}
              </div>
              {handoff}
            </div>
          ) : (
            <>
              <div className="mock-stage" data-narrow={compact}>
                <MockupCanvas
                  armed={armed}
                  comments={entry.comments ?? []}
                  composition={together ? choices : undefined}
                  cursor={appearance?.marker === 'cursor'}
                  disarm={() => arm(false)}
                  focus={focusPin}
                  key={[current.key, option.id, together, generation].join('/')}
                  onChange={(comments) => change(current, { comments })}
                  variant={together ? choices[decision.id] : option.id}
                >
                  {together ? renderCombined(choices) : preview(current, option, false)}
                </MockupCanvas>
              </div>
              <div className="mock-footer">
                {chosen ? (
                  <>
                    <Button onClick={() => navigate(current, option)}>{m.compare}</Button>
                    <div className="mock-tools">
                      <Button
                        disabled={!choiceIndex}
                        icon={<ArrowLeftIcon />}
                        onClick={() => navigate(picked[choiceIndex - 1], undefined, 'chosen')}
                      >
                        {m.previous}
                      </Button>
                      <span>{m.itemCount(String(choiceIndex + 1), String(picked.length))}</span>
                      <Button
                        disabled={choiceIndex === picked.length - 1}
                        icon={<ArrowRightIcon />}
                        iconPosition="end"
                        onClick={() => navigate(picked[choiceIndex + 1], undefined, 'chosen')}
                      >
                        {m.next}
                      </Button>
                    </div>
                  </>
                ) : together ? (
                  <div className="mock-wrap">
                    {rows.map((row) => (
                      <Button key={row.key} onClick={() => navigate(row)} variant="quiet">
                        {row.decision.title +
                          ' · ' +
                          (row.selected?.name ?? m.defaultOption(row.decision.options[0].name))}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="nkzw-review-caption">
                      <div className="mock-caption">
                        <strong>{decision.task}</strong>
                        {decision.options.length === 1 && <span>{option.name}</span>}
                        {option.description && <span>{option.description}</span>}
                      </div>
                      {current.selected === option && handoff}
                    </div>
                    <div className="mock-tools">
                      <Button
                        aria-pressed={!!entry.revise}
                        className="nkzw-review-request"
                        onClick={() =>
                          change(current, { choice: undefined, revise: !entry.revise })
                        }
                        tone="danger"
                      >
                        {entry.revise ? m.withdraw : m.requestChanges}
                      </Button>
                      {pick(current, option)}
                      {next ? (
                        <Button
                          icon={<ArrowRightIcon />}
                          iconPosition="end"
                          onClick={() => navigate(next)}
                        >
                          {m.next}
                        </Button>
                      ) : (
                        <Button onClick={() => navigate(current, option, 'choices')}>
                          {m.reviewChoices}
                        </Button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <Dialog
        onOpenChange={(open) => {
          if (!open) {
            dialog('');
          }
        }}
        open={!!panel && panel !== 'decisions'}
        size={panel === 'shortcuts' ? 'small' : 'default'}
        title={
          panel === 'notes'
            ? decision.title
            : panel === 'discard'
              ? m.discardDraft
              : m.keyboardShortcuts
        }
      >
        {panel === 'notes' ? (
          notes
        ) : panel === 'discard' ? (
          <div className="nkzw-row">
            <Button onClick={() => dialog('')}>{m.cancel}</Button>
            <Button
              onClick={() => {
                dialog('');
                void store.load(true);
              }}
              tone="danger"
            >
              {m.discardReload}
            </Button>
          </div>
        ) : panel === 'shortcuts' ? (
          <div className="nkzw-shortcuts">
            <div>
              {shortcuts.map(({ keys, label }) => (
                <div className="nkzw-row nkzw-between" key={label}>
                  {label}
                  <kbd>{keys}</kbd>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
