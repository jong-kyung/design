import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react';

export type TableOfContentsProps = {
  className?: string;
  items: ReadonlyArray<{ id: string; label: string; level?: number; markerColor?: string }>;
  label: string;
  onChange: (id: string) => void;
  value: string;
};

export function TableOfContents(props: TableOfContentsProps) {
  return props.items.length > 1 || props.items.some((item) => item.markerColor) ? (
    <Contents {...props} />
  ) : null;
}

function Contents({ className, items, label, onChange, value }: TableOfContentsProps) {
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const rail = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'closed' | 'hover' | 'list'>('closed');
  const [preview, setPreview] = useState<number | null>(null);
  const active = Math.max(
    0,
    items.findIndex((item) => item.id === value),
  );
  const count = items.length;
  const open = mode !== 'closed';

  const dismiss = useCallback(() => {
    setMode('closed');
    setPreview(null);
  }, []);

  function focus(index: number) {
    setMode('list');
    setPreview(null);
    requestAnimationFrame(() => {
      const row = list.current?.querySelectorAll('button')[index];
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: 'nearest' });
    });
  }

  function indexAt(event: MouseEvent<HTMLButtonElement>) {
    const first = list.current!.children[0].getBoundingClientRect();
    const index = (event.clientY - first.top) / first.height;
    return Math.max(0, Math.min(count - 1, Math.floor(index)));
  }

  useEffect(() => {
    if (!open) {
      return;
    }
    const doc = root.current!.ownerDocument;
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) {
        dismiss();
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        if (root.current?.contains(doc.activeElement)) {
          rail.current?.focus({ preventScroll: true });
        }
        dismiss();
      }
    }
    doc.addEventListener('pointerdown', outside, true);
    doc.addEventListener('focusin', outside, true);
    doc.addEventListener('keydown', escape, true);
    return () => {
      doc.removeEventListener('pointerdown', outside, true);
      doc.removeEventListener('focusin', outside, true);
      doc.removeEventListener('keydown', escape, true);
    };
  }, [dismiss, open]);

  useLayoutEffect(() => {
    if (!open) {
      return;
    }
    const container = list.current!;
    const track = rail.current!;
    const row = container.children[active] as HTMLElement;
    if (
      row.offsetTop < container.scrollTop ||
      row.offsetTop + row.offsetHeight > container.scrollTop + container.clientHeight
    ) {
      container.scrollTop = row.offsetTop - (container.clientHeight - row.offsetHeight) / 2;
    }
    // Follow the rows directly while scrolling, and animate only heading changes.
    function syncScroll() {
      track.style.setProperty('--nkzw-contents-scroll', container.scrollTop + 'px');
      track.style.setProperty('--nkzw-contents-duration', '0s');
    }
    track.style.setProperty('--nkzw-contents-scroll', container.scrollTop + 'px');
    container.addEventListener('scroll', syncScroll);
    return () => {
      container.removeEventListener('scroll', syncScroll);
      track.style.removeProperty('--nkzw-contents-scroll');
      track.style.removeProperty('--nkzw-contents-duration');
    };
  }, [active, open, count]);

  return (
    <nav
      aria-label={label}
      className={['nkzw-contents', className].filter(Boolean).join(' ')}
      data-nkzw-open={open}
      onKeyDown={(event) => {
        const key = event.key;
        if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        const i = Number((event.target as HTMLElement).dataset.nkzwIndex ?? -1);
        focus(
          key === 'Home'
            ? 0
            : key === 'End'
              ? count - 1
              : i < 0
                ? active
                : (i + count + (key === 'ArrowDown' ? 1 : -1)) % count,
        );
      }}
      onPointerLeave={(event) => {
        if (mode === 'hover' && event.pointerType !== 'touch') {
          dismiss();
        }
      }}
      ref={root}
      style={
        {
          '--nkzw-contents-count': count,
          '--nkzw-contents-index': active,
        } as CSSProperties
      }
    >
      <button
        aria-controls={id}
        aria-expanded={open}
        aria-label={label + ', ' + items[active].label}
        className="nkzw-contents-rail"
        onClick={(event) => {
          const marker = (event.target as HTMLElement).dataset.nkzwMarker;
          if (marker) {
            onChange(marker);
          } else if (event.detail === 0) {
            focus(active);
          } else if (mode === 'hover') {
            onChange(items[indexAt(event)].id);
          } else if (open) {
            dismiss();
          } else {
            setMode('list');
          }
        }}
        onPointerEnter={(event) => {
          if (
            event.currentTarget.ownerDocument
              .elementFromPoint(event.clientX, event.clientY)
              ?.hasAttribute('data-nkzw-marker')
          ) {
            return;
          }
          if (event.pointerType !== 'touch' && !event.buttons && mode !== 'list') {
            setMode('hover');
            setPreview(null);
          }
        }}
        onPointerMove={(event) => {
          if (
            event.pointerType !== 'touch' &&
            mode === 'closed' &&
            !event.buttons &&
            !(event.target as HTMLElement).hasAttribute('data-nkzw-marker')
          ) {
            setMode('hover');
          }
          if (event.pointerType !== 'touch' && mode === 'hover') {
            setPreview(indexAt(event));
          }
        }}
        ref={rail}
        type="button"
      >
        <span className="nkzw-contents-dot nkzw-round" />
        {items.map(
          (item, index) =>
            item.markerColor && (
              <span
                aria-hidden="true"
                className="nkzw-contents-dot nkzw-round"
                data-nkzw-marker={item.id}
                key={item.id}
                style={
                  {
                    '--nkzw-contents-index': index,
                    backgroundColor: item.markerColor,
                  } as CSSProperties
                }
                title={item.label}
              />
            ),
        )}
      </button>
      <div className="nkzw-contents-list" id={id} inert={!open} ref={list}>
        {items.map((item, i) => (
          <button
            aria-current={active === i ? 'location' : undefined}
            data-nkzw-index={i}
            data-nkzw-level={item.level}
            data-nkzw-preview={preview === i}
            key={item.id}
            onClick={() => onChange(item.id)}
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch') {
                setPreview(i);
              }
            }}
            tabIndex={mode === 'list' && i === active ? 0 : -1}
            title={item.label}
            type="button"
          >
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
