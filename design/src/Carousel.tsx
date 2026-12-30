import { CaretLeftIcon } from '@phosphor-icons/react/CaretLeft';
import { CaretRightIcon } from '@phosphor-icons/react/CaretRight';
import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import { useMessages } from './locale.js';

export type CarouselProps = {
  children: ReactNode;
  className?: string;
  controls?: boolean;
  label: string;
  layout?: 'pages' | 'peek';
  onIndexChange?: (index: number) => void;
};

function stride(el: HTMLElement) {
  return (el.scrollWidth - el.clientWidth) / Math.max(1, el.childElementCount - 1);
}

function direction(el: HTMLElement) {
  return el.matches(':dir(rtl)') ? -1 : 1;
}

// Touch and wheel gestures stay on the browser's scroll path. Mouse dragging
// only disables snap until the selected slide is already centered.
function mouseDragging(el: HTMLDivElement) {
  let frame = 0;
  let drag:
    | { id: number; last: number; speed: number; start: number; time: number; x: number }
    | undefined;
  let suppressClick = false;
  function down(e: PointerEvent) {
    if (
      e.pointerType !== 'mouse' ||
      e.button !== 0 ||
      !stride(el) ||
      (e.target as Element).closest('input,textarea,select,[contenteditable]')
    ) {
      return;
    }
    suppressClick = false;
    drag = {
      id: e.pointerId,
      last: e.clientX,
      speed: 0,
      start: el.scrollLeft,
      time: e.timeStamp,
      x: e.clientX,
    };
  }
  function move(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) {
      return;
    }
    const distance = drag.x - e.clientX;
    if (!suppressClick) {
      if (Math.abs(distance) < 5) {
        return;
      }
      suppressClick = true;
      cancelAnimationFrame(frame);
      el.setPointerCapture(e.pointerId);
      el.style.scrollSnapType = 'none';
    }
    const dt = e.timeStamp - drag.time;
    if (dt > 0) {
      drag.speed = 0.35 * drag.speed + (0.65 * (drag.last - e.clientX)) / dt;
    }
    drag.last = e.clientX;
    drag.time = e.timeStamp;
    el.scrollLeft = drag.start + distance;
  }
  function end(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) {
      return;
    }
    const speed = e.timeStamp - drag.time > 75 ? 0 : drag.speed;
    drag = undefined;
    if (!suppressClick) {
      return;
    }
    const step = stride(el);
    const origin = el.scrollLeft;
    const target = step
      ? Math.round((origin + Math.max(-step * 0.45, Math.min(step * 0.45, speed * 145))) / step) *
        step
      : 0;
    const start = performance.now();
    const instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function settle(now: number) {
      const t = instant ? 1 : Math.min(1, Math.max(0, (now - start) / 260));
      el.scrollLeft = target + (origin - target) * (1 - t) ** 3;
      if (t === 1) {
        el.style.removeProperty('scroll-snap-type');
      } else {
        frame = requestAnimationFrame(settle);
      }
    }
    settle(start);
  }
  function click(e: MouseEvent) {
    if (suppressClick && e.detail) {
      e.preventDefault();
      e.stopPropagation();
      suppressClick = false;
    }
  }
  const ac = new AbortController();
  const { signal } = ac;
  el.addEventListener('pointerdown', down, { signal });
  el.addEventListener('pointermove', move, { signal });
  el.addEventListener('dragstart', (e) => e.preventDefault(), { signal });
  el.addEventListener('click', click, { capture: true, signal });
  window.addEventListener('pointerup', end, { signal });
  window.addEventListener('pointercancel', end, { signal });
  el.addEventListener('lostpointercapture', end, { signal });
  return () => {
    ac.abort();
    cancelAnimationFrame(frame);
    el.style.removeProperty('scroll-snap-type');
  };
}

export function Carousel({
  children,
  className,
  controls = false,
  label,
  layout = 'peek',
  onIndexChange,
}: CarouselProps) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const m = useMessages();
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const current = Math.min(count - 1, index);
  useEffect(() => {
    if (strip.current && count > 1) {
      return mouseDragging(strip.current);
    }
  }, [count]);
  if (!count) {
    return null;
  }
  function go(next: number) {
    const el = strip.current!;
    el.scrollTo({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      left: direction(el) * stride(el) * Math.min(count - 1, Math.max(0, next)),
    });
  }
  return (
    <div
      className={className ? 'nkzw-carousel ' + className : 'nkzw-carousel'}
      data-layout={layout}
    >
      <div
        aria-label={label}
        className="nkzw-carousel-strip"
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget || e.altKey || e.metaKey || e.ctrlKey) {
            return;
          }
          const dir = direction(e.currentTarget);
          const next = new Map([
            ['Home', 0],
            ['End', count - 1],
            ['ArrowLeft', current - dir],
            ['ArrowRight', current + dir],
          ]).get(e.key);
          if (next !== undefined) {
            e.preventDefault();
            e.stopPropagation();
            go(next);
          }
        }}
        onScroll={(e) => {
          const el = e.currentTarget;
          const step = stride(el);
          const next = step
            ? Math.max(0, Math.min(count - 1, Math.round(Math.abs(el.scrollLeft) / step)))
            : 0;
          if (next !== index) {
            setIndex(next);
            onIndexChange?.(next);
          }
        }}
        ref={strip}
        role="region"
        tabIndex={count > 1 ? 0 : undefined}
      >
        {Children.map(slides, (slide, i) => (
          <div
            aria-label={m.itemCount(String(i + 1), String(count))}
            className="nkzw-carousel-slide"
            inert={i !== current}
            role="group"
          >
            {slide}
          </div>
        ))}
      </div>
      {controls && count > 1 && (
        <div className="nkzw-carousel-nav">
          <button
            aria-disabled={current === 0}
            aria-label={m.previousItem}
            onClick={() => go(current - 1)}
            type="button"
          >
            <CaretLeftIcon aria-hidden />
          </button>
          <span aria-atomic aria-live="polite">
            {m.itemCount(String(current + 1), String(count))}
          </span>
          <button
            aria-disabled={current === count - 1}
            aria-label={m.nextItem}
            onClick={() => go(current + 1)}
            type="button"
          >
            <CaretRightIcon aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
