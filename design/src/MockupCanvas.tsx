import { MarkdownEditor } from '@nkzw/design-editor';
import {
  useCallback,
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useMessages } from './locale.js';
import type { MockupComment } from './mockup-model.js';
import { DropdownMenu } from './Overlay.js';

type Point = { clientX: number; clientY: number };
const anchorAttribute = 'data-nkzw-anchor';
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

function hit(canvas: HTMLElement, point: Point) {
  const { clientX, clientY } = point;
  const element =
    document.elementsFromPoint(clientX, clientY).find((el) => canvas.contains(el)) ?? canvas;
  const target = element.closest('[' + anchorAttribute + '],button,a,label,svg,[role="button"]');
  return target && canvas.contains(target) ? target : element;
}

function locate(canvas: HTMLElement, point: Point) {
  const target = hit(canvas, point);
  const rect = target.getBoundingClientRect();
  const box = canvas.getBoundingClientRect();
  const path: Array<number> = [];
  for (let node = target; node !== canvas && node.parentElement; node = node.parentElement) {
    path.unshift(Array.prototype.indexOf.call(node.parentElement.children, node));
  }
  const anchor = target.getAttribute(anchorAttribute) ?? undefined;
  const label =
    anchor ||
    target.getAttribute('aria-label') ||
    target.getAttribute('alt') ||
    (target.childElementCount === 0 && target.textContent?.trim().slice(0, 80)) ||
    target.localName;
  return {
    anchor,
    height: canvas.scrollHeight,
    path,
    target: label,
    u: clamp((point.clientX - rect.left) / Math.max(1, rect.width), 0, 1),
    v: clamp((point.clientY - rect.top) / Math.max(1, rect.height), 0, 1),
    width: canvas.scrollWidth,
    x: Math.round(point.clientX - box.left + canvas.scrollLeft),
    y: Math.round(point.clientY - box.top + canvas.scrollTop),
  };
}

function resolve(canvas: HTMLElement, pin: MockupComment) {
  if (pin.anchor) {
    return [...canvas.querySelectorAll('[data-nkzw-anchor]')].find(
      (node) => node.getAttribute(anchorAttribute) === pin.anchor,
    );
  }
  let node: Element | null = canvas;
  for (const index of pin.path ?? []) {
    node = node?.children.item(index) ?? null;
  }
  return node === canvas ? null : node;
}

function placeCard(
  card: HTMLElement,
  x: number,
  y: number,
  width: number,
  height: number,
  centerY: number,
) {
  const w = card.offsetWidth,
    h = card.offsetHeight;
  const right = x + 36,
    left = x - w - 12;
  const beside = right + w <= width - 8 || left >= 8;
  // Keep the first line centered on the marker as the editor grows downward.
  const style = getComputedStyle(card);
  const firstLine = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.lineHeight) / 2;
  const top = beside ? centerY - firstLine : y + h + 20 <= height ? y + 10 : y - h - 40;
  const start = right + w <= width - 8 ? right : left >= 8 ? left : x - w / 2;
  const a = clamp(start, 8, width - w - 8),
    b = clamp(top, 8, height - h - 8);
  card.style.left = a + 'px';
  card.style.top = b + 'px';
  card.style.transformOrigin = x - a + 'px ' + (centerY - b) + 'px';
  return b + h <= y ? 'bottom' : 'top';
}

function Mark({ cursor }: { cursor: boolean }) {
  return cursor ? (
    <svg aria-hidden="true" fill="currentColor" height="31" viewBox="0 0 30 32" width="29">
      <path
        d="M2 4Q1 0 5 2L26 15Q30 17 25 18L17 19.5 12 28Q10 31 9 27Z"
        stroke="white"
        strokeWidth="2"
      />
    </svg>
  ) : (
    <svg aria-hidden="true" height="31" viewBox="0 0 33 33" width="31">
      <path d="M2 30L3 16a14 14 0 1 1 9 13Z" fill="currentColor" stroke="white" strokeWidth="2" />
      <g fill="white">
        <circle cx="11" cy="16" r="1.65" />
        <circle cx="17" cy="16" r="1.65" />
        <circle cx="23" cy="16" r="1.65" />
      </g>
    </svg>
  );
}

type Props = {
  armed: boolean;
  children: ReactNode;
  comments: Array<MockupComment>;
  composition?: Record<string, string>;
  cursor: boolean;
  disarm: () => void;
  focus?: string;
  onChange: (comments: Array<MockupComment>) => void;
  variant: string;
};

export function MockupCanvas({
  armed,
  children,
  comments,
  composition,
  cursor,
  disarm,
  focus,
  onChange,
  variant,
}: Props) {
  const m = useMessages();
  const canvas = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const outline = useRef<HTMLDivElement>(null);
  const pointer = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const last = useRef<Point | null>(null);
  const timer = useRef(0);
  const [shift, setShift] = useState(false);
  const [menuSide, setMenuSide] = useState<'top' | 'bottom'>('top');
  const [hover, setHover] = useState('');
  const [initial] = useState(() => comments.find((pin) => pin.id === focus) ?? null);
  const [draft, setDraft] = useState(initial);
  const pins = useMemo(
    () =>
      comments.filter((pin) =>
        composition ? !!pin.composition : !pin.composition && pin.variant === variant,
      ),
    [comments, composition, variant],
  );
  const active = draft ?? pins.find((pin) => pin.id === hover);
  const editing = !!draft && pins.some((pin) => pin.id === draft.id);
  const visible = useMemo(
    () => (draft && !editing ? [...pins, draft] : pins),
    [draft, editing, pins],
  );
  const aiming = (shift || armed) && !draft;
  const stay = () => clearTimeout(timer.current);
  function leave() {
    stay();
    timer.current = window.setTimeout(() => setHover(''), 250);
  }
  const close = useCallback(() => {
    clearTimeout(timer.current);
    setHover('');
    setDraft(null);
    disarm();
  }, [disarm, setDraft]);
  function edit(pin: MockupComment) {
    stay();
    setHover('');
    setDraft((current) => (current?.id === pin.id ? current : pin));
    disarm();
  }
  function updateComment(text: string) {
    if (!active) {
      return;
    }
    const next = { ...active, text };
    setDraft(next);
    // Clearing the editor while replacing text should never delete a saved comment.
    if (text.trim()) {
      onChange(
        comments.some((pin) => pin.id === next.id)
          ? comments.map((pin) => (pin.id === next.id ? next : pin))
          : [...comments, next],
      );
    }
  }
  function removeComment(id: string) {
    onChange(comments.filter((pin) => pin.id !== id));
    close();
  }
  const pointAt = useCallback((point: Point) => {
    const surface = canvas.current!;
    const bounds = surface.getBoundingClientRect();
    const target = hit(surface, point);
    const rect = target.getBoundingClientRect();
    Object.assign(outline.current!.style, {
      borderRadius: getComputedStyle(target).borderRadius,
      height: rect.height + 'px',
      left: rect.left - bounds.left + 'px',
      opacity: '1',
      top: rect.top - bounds.top + 'px',
      width: rect.width + 'px',
    });
    pointer.current!.style.transform =
      'translate(' + (point.clientX - bounds.left) + 'px,' + (point.clientY - bounds.top) + 'px)';
  }, []);

  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (e.key === 'Escape' && (active || armed)) {
        if (
          document.querySelector('.nkzw-emoji-completion') ||
          (e.target as Element)?.closest?.('.nkzw-portal')
        ) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === 'Shift' && !draft && last.current) {
        setShift(true);
      }
    }
    function up(e: Event) {
      if (e.type === 'blur' || (e as KeyboardEvent).key === 'Shift') {
        setShift(false);
      }
    }
    function outside(e: PointerEvent) {
      const el = e.target as Element;
      if (
        active &&
        !layer.current?.contains(el) &&
        !el.closest('.nkzw-portal,.nkzw-emoji-completion')
      ) {
        close();
      }
    }
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', up);
    document.addEventListener('pointerdown', outside, true);
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', up);
      document.removeEventListener('pointerdown', outside, true);
    };
  }, [active, armed, draft, close]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    if (aiming && last.current) {
      pointAt(last.current);
    }
  }, [aiming, pointAt]);
  useLayoutEffect(() => {
    if (initial) {
      resolve(canvas.current!, initial)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [initial]);

  // Track layout outside render. Keep the coordinates in the export unchanged when the
  // preview reflows, a nested container scrolls or the comment grows.
  useLayoutEffect(() => {
    if (!visible.length) {
      return;
    }
    const surface = canvas.current!;
    const markers = layer.current!.querySelectorAll<HTMLElement>('.nkzw-review-pin');
    const anchors = visible.map((pin) => resolve(surface, pin));
    function update() {
      const box = surface.getBoundingClientRect();
      visible.forEach((pin, i) => {
        const target = anchors[i]?.getBoundingClientRect();
        const x = target?.width
          ? target.left - box.left + pin.u * target.width
          : (pin.x * surface.scrollWidth) / pin.width - surface.scrollLeft;
        const y = target?.height
          ? target.top - box.top + pin.v * target.height
          : (pin.y * surface.scrollHeight) / pin.height - surface.scrollTop;
        const node = markers[i];
        node.style.left = x + 'px';
        node.style.top = y + 'px';
        node.hidden = x < 0 || y < 0 || x > box.width || y > box.height;
        node.style.setProperty('--nkzw-flip-x', x > box.width - 30 ? '-1' : '1');
        node.style.setProperty(
          '--nkzw-flip-y',
          (cursor ? y > box.height - 30 : y < 30) ? '-1' : '1',
        );
        if (pin.id === active?.id && card.current) {
          const marker = node.getBoundingClientRect();
          const centerY = marker.top + marker.height / 2 - box.top;
          setMenuSide(placeCard(card.current, x, y, box.width, box.height, centerY));
        }
      });
    }
    const observer = new ResizeObserver(update);
    observer.observe(surface);
    if (card.current) {
      observer.observe(card.current);
    }
    for (const el of anchors) {
      if (el) {
        observer.observe(el);
      }
    }
    surface.addEventListener('scroll', update, true);
    update();
    return () => {
      observer.disconnect();
      surface.removeEventListener('scroll', update, true);
    };
  }, [visible, active, cursor]);
  return (
    <div
      className="nkzw-review-frame"
      onPointerLeave={() => {
        last.current = null;
        setShift(false);
        outline.current!.style.opacity = '0';
      }}
      onPointerMove={(e) => {
        last.current = { clientX: e.clientX, clientY: e.clientY };
        if (e.shiftKey && !shift) {
          setShift(true);
        }
        if (aiming) {
          pointAt(e);
        }
      }}
    >
      <div className="mock-canvas" ref={canvas}>
        {children}
      </div>
      <div className="nkzw-review-layer" data-cursor={cursor || undefined} ref={layer}>
        <div
          aria-hidden="true"
          className="nkzw-review-aim"
          hidden={!aiming}
          onClick={(e) => {
            e.stopPropagation();
            edit({
              ...locate(canvas.current!, e),
              composition,
              id: crypto.randomUUID(),
              text: '',
              variant,
            });
          }}
        >
          <div ref={outline} />
          <span ref={pointer}>
            <Mark cursor={cursor} />
          </span>
        </div>
        {visible.map((pin) => {
          const marker = (
            <button
              aria-label={m.commentOn(pin.target)}
              className="nkzw-review-pin"
              key={pin.id}
              onBlur={leave}
              onClick={() => edit(pin)}
              onFocus={() => {
                stay();
                setHover(pin.id);
              }}
              onPointerEnter={(e) => {
                if (!draft && e.pointerType !== 'touch') {
                  stay();
                  setHover(pin.id);
                }
              }}
              onPointerLeave={leave}
              type="button"
            >
              <Mark cursor={cursor} />
            </button>
          );
          return pin.id === draft?.id && !editing ? (
            marker
          ) : (
            <DropdownMenu
              action={() => removeComment(pin.id)}
              items={[{ label: m.deleteComment, tone: 'danger', value: 'delete' }]}
              key={pin.id}
              label={m.commentOn(pin.target)}
              side={menuSide}
              trigger={marker}
            />
          );
        })}
        {active && (
          <div
            aria-label={m.commentOn(active.target)}
            className="nkzw-review-comment"
            key={active.id}
            onFocusCapture={() => edit(active)}
            onPointerDownCapture={() => edit(active)}
            onPointerEnter={stay}
            onPointerLeave={leave}
            ref={card}
            role="dialog"
          >
            <MarkdownEditor
              action={close}
              aria-label={m.comment}
              autoFocus={!!draft && (!editing || draft === initial)}
              onChange={updateComment}
              placeholder={m.commentPlaceholder}
              toolbar={false}
              value={active.text}
              variant="plain"
            />
          </div>
        )}
      </div>
    </div>
  );
}
