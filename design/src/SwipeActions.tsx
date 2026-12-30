import { DotsThreeIcon } from '@phosphor-icons/react/DotsThree';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { useMessages } from './locale.js';
import { DropdownMenu } from './Overlay.js';
import { Button } from './react.js';
import { useAction, type Action } from './useAction.js';

export type SwipeAction = {
  action: Action;
  disabled?: boolean;
  icon?: ReactNode;
  label: string;
  tone?: 'accent' | 'success' | 'danger' | 'warning';
};
type Side = 'start' | 'end';
export type SwipeActionsProps = {
  children: ReactNode;
  className?: string;
  collapsed?: boolean;
  defaultOpen?: Side;
  end?: ReadonlyArray<SwipeAction>;
  fullSwipe?: Side | 'both';
  label?: string;
  start?: ReadonlyArray<SwipeAction>;
};
type Drag = {
  base: number;
  direction: number;
  id: number;
  last: number;
  locked: boolean;
  time: number;
  velocity: number;
  x: number;
  y: number;
};
const empty: ReadonlyArray<SwipeAction> = [];
const size = (count: number, width: number) => Math.min(count * 76, width * 0.8);
export function SwipeActions({
  children,
  className,
  collapsed = false,
  defaultOpen,
  end = empty,
  fullSwipe,
  label,
  start = empty,
}: SwipeActionsProps) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const position = useRef(0);
  const frame = useRef(0);
  const skip = useRef(false);
  const armed = useRef(false);
  const initial = defaultOpen === 'start' ? start.length : defaultOpen === 'end' ? -end.length : 0;
  const [side, setSide] = useState<Side | null>(initial ? defaultOpen! : null);
  const initialCount = useRef(initial);
  const m = useMessages();
  const { pending, run } = useAction<SwipeAction>((item) => item.action());
  const items = [...start, ...end];
  const paint = useCallback((value: number, commit = false) => {
    const el = root.current;
    if (!el) {
      return;
    }
    position.current = value;
    el.style.setProperty('--nkzw-swipe', value + 'px');
    if (armed.current !== commit) {
      armed.current = commit;
      el.toggleAttribute('data-armed', commit);
    }
  }, []);
  const settle = useCallback(
    (target: Side | null, velocity = 0) => {
      setSide(target);
      cancelAnimationFrame(frame.current);
      const width = root.current?.clientWidth ?? 0;
      const destination =
        target === 'start'
          ? size(start.length, width)
          : target === 'end'
            ? -size(end.length, width)
            : 0;
      const delta = position.current - destination;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(delta) < 0.5) {
        paint(destination);
        return;
      }
      // A critically damped spring carries the release velocity into the snap.
      const time = performance.now();
      const speed = Math.max(-2.4, Math.min(2.4, velocity));
      function tick(now: number) {
        const elapsed = now - time;
        const d = (delta + (speed + 0.025 * delta) * elapsed) * Math.exp(-0.025 * elapsed);
        if (elapsed > 360 || (elapsed > 80 && Math.abs(d) < 0.45)) {
          paint(destination);
        } else {
          paint(destination + d);
          frame.current = requestAnimationFrame(tick);
        }
      }
      tick(time);
    },
    [paint, start.length, end.length],
  );
  useLayoutEffect(() => {
    const n = initialCount.current;
    if (n) {
      paint(Math.sign(n) * size(Math.abs(n), root.current!.clientWidth));
    }
    return () => cancelAnimationFrame(frame.current);
  }, [paint]);
  useLayoutEffect(() => {
    if (!collapsed) {
      return;
    }
    drag.current = null;
    cancelAnimationFrame(frame.current);
    // Finish the swipe in its original direction while the row folds away.
    const offset = position.current;
    if (Math.abs(offset) > 1) {
      paint(Math.sign(offset) * root.current!.clientWidth, armed.current);
    }
    return () => paint(0);
  }, [collapsed, paint]);
  useEffect(() => {
    if (!side || collapsed) {
      return;
    }
    const row = root.current!;
    const ac = new AbortController();
    const options = { capture: true, signal: ac.signal };
    function close() {
      if (!drag.current?.locked) {
        settle(null);
      }
    }
    function outside(e: Event) {
      if (!e.composedPath().includes(row)) {
        close();
      }
    }
    document.addEventListener('pointerdown', outside, options);
    document.addEventListener('focusin', outside, options);
    document.addEventListener('scroll', outside, options);
    window.addEventListener('resize', close, options);
    return () => ac.abort();
  }, [side, settle, collapsed]);
  function down(e: PointerEvent<HTMLDivElement>) {
    if (
      pending ||
      !e.isPrimary ||
      e.button !== 0 ||
      (e.target as Element).closest('input,select,textarea,[contenteditable]')
    ) {
      return;
    }
    skip.current = false;
    drag.current = {
      base: 0,
      direction: e.currentTarget.matches(':dir(rtl)') ? -1 : 1,
      id: e.pointerId,
      last: e.clientX,
      locked: false,
      time: e.timeStamp,
      velocity: 0,
      x: e.clientX,
      y: e.clientY,
    };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) {
      return;
    }
    const distance = (e.clientX - d.x) * d.direction;
    if (!d.locked) {
      const dy = Math.abs(e.clientY - d.y);
      if (Math.max(Math.abs(distance), dy) < 6) {
        return;
      }
      if (dy * 1.15 >= Math.abs(distance)) {
        drag.current = null;
        return;
      }
      d.locked = true;
      d.base = position.current;
      skip.current = true;
      cancelAnimationFrame(frame.current);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const dt = e.timeStamp - d.time;
    if (dt > 0) {
      d.velocity = 0.38 * d.velocity + (0.62 * d.direction * (e.clientX - d.last)) / dt;
      d.time = e.timeStamp;
      d.last = e.clientX;
    }
    const raw = d.base + distance;
    const edge = raw > 0 ? 'start' : 'end';
    const actions = edge === 'start' ? start : end;
    if (!actions.length) {
      paint(0);
      return;
    }
    const width = e.currentTarget.clientWidth;
    const canCommit = (fullSwipe === edge || fullSwipe === 'both') && !actions[0].disabled;
    const limit = canCommit ? width : size(actions.length, width);
    const x = Math.abs(raw);
    const resisted = x <= limit ? x : limit + 44 * (1 - Math.exp((limit - x) / 78));
    paint(Math.sign(raw) * resisted, canCommit && x >= width * (armed.current ? 0.55 : 0.62));
  }
  function activate(item: SwipeAction) {
    settle(null);
    if (!item.disabled) {
      run(item);
    }
  }
  function finish(e: PointerEvent<HTMLDivElement>, cancel = false) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) {
      return;
    }
    drag.current = null;
    if (!d.locked) {
      return;
    }
    if (cancel) {
      settle(side);
      return;
    }
    const x = position.current;
    const edge = x > 0 ? 'start' : 'end';
    const actions = edge === 'start' ? start : end;
    const v = e.timeStamp - d.time > 85 ? 0 : d.velocity;
    if (armed.current && actions[0] && v * Math.sign(x) > -0.75) {
      activate(actions[0]);
      return;
    }
    const projected = (x + Math.max(-80, Math.min(80, v * 95))) * Math.sign(x);
    settle(projected > size(actions.length, e.currentTarget.clientWidth) / 2 ? edge : null, v);
  }
  const menuLabel = label ?? m.more;
  function buttons(edge: Side, actions: ReadonlyArray<SwipeAction>) {
    return (
      actions.length > 0 && (
        <div className="nkzw-swipe-options" data-side={edge} inert={side !== edge}>
          {actions.map((item) => (
            <button
              data-tone={item.tone}
              disabled={pending || item.disabled}
              key={item.label}
              onClick={() => activate(item)}
              type="button"
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      )
    );
  }
  return (
    <div
      aria-busy={pending || undefined}
      className={className ? 'nkzw-swipe ' + className : 'nkzw-swipe'}
      inert={collapsed}
      onClickCapture={(e) => {
        if (skip.current && e.detail) {
          skip.current = false;
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onKeyDown={(e) => {
        if (side && e.key === 'Escape') {
          e.stopPropagation();
          settle(null);
          root.current?.querySelector<HTMLButtonElement>('.nkzw-swipe-menu')?.focus();
        }
      }}
      onLostPointerCapture={(e) => {
        if (e.currentTarget === e.target) {
          finish(e, true);
        }
      }}
      onPointerCancel={(e) => finish(e, true)}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => finish(e)}
      ref={root}
    >
      <div className="nkzw-swipe-clip">
        <div
          className="nkzw-swipe-face"
          onClickCapture={(e) => {
            if (side) {
              e.preventDefault();
              e.stopPropagation();
              settle(null);
            }
          }}
        >
          <div className="nkzw-swipe-content">{children}</div>
          {items.length > 0 && (
            <DropdownMenu
              action={(value) => activate(items[Number(value)])}
              align="end"
              disabled={pending}
              items={items.map(({ disabled, label, tone }, i) => ({
                disabled,
                label,
                tone: tone === 'danger' ? 'danger' : undefined,
                value: String(i),
              }))}
              label={menuLabel}
              trigger={
                <Button
                  aria-label={menuLabel}
                  className="nkzw-swipe-menu"
                  icon={<DotsThreeIcon weight="bold" />}
                  iconOnly
                  variant="quiet"
                />
              }
            />
          )}
        </div>
      </div>
      {buttons('start', start)}
      {buttons('end', end)}
    </div>
  );
}
