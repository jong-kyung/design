export const holoVariants = [
  'spectrum',
  'opal',
  'prism',
  'aurora',
  'gold-leaf',
  'titanium',
] as const;
export type HoloVariant = (typeof holoVariants)[number];
export type HoloProps = {
  children: string;
  className?: string;
  /** Reveal on interaction, keep the reflection visible, or use a fixed light. */
  mode?: 'hover' | 'always' | 'static';
  variant?: HoloVariant;
};

export function positionLight(node: HTMLElement, x: number, y = 50) {
  node.style.setProperty('--nkzw-holo-x', x + '%');
  node.style.setProperty('--nkzw-holo-y', y + '%');
  node.style.setProperty('--nkzw-holo-angle', 95 + y * 0.45 + 'deg');
}

function bindLight(node: HTMLSpanElement | null) {
  if (!node) {
    return;
  }

  // Match the hover target in holo.css, including sibling icons and gaps.
  const target = node.closest<HTMLElement>('a, button') ?? node;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const track = (event: PointerEvent) => {
    if (motion.matches) {
      return;
    }
    const rect = target.getBoundingClientRect();
    if (rect.width && rect.height) {
      positionLight(
        node,
        (100 * (event.clientX - rect.left)) / rect.width,
        (100 * (event.clientY - rect.top)) / rect.height,
      );
    }
  };
  const reset = () => {
    node.style.removeProperty('--nkzw-holo-x');
    node.style.removeProperty('--nkzw-holo-y');
    node.style.removeProperty('--nkzw-holo-angle');
  };
  const endFade = (event: TransitionEvent) => {
    // Keep the last position until the reflection is completely invisible.
    if (
      event.propertyName === 'opacity' &&
      getComputedStyle(event.target as Element).opacity === '0'
    ) {
      reset();
    }
  };

  const controller = new AbortController();
  const { signal } = controller;
  target.addEventListener('pointerenter', track, { signal });
  target.addEventListener('pointermove', track, { signal });
  target.addEventListener('pointerdown', track, { signal });
  if (node.dataset.mode === 'hover') {
    node.addEventListener('transitionend', endFade, { signal });
  } else {
    target.addEventListener('pointerleave', reset, { signal });
  }
  target.addEventListener('pointercancel', reset, { signal });
  motion.addEventListener('change', reset, { signal });
  return () => controller.abort();
}

export function Holo({ children, className, mode = 'hover', variant = 'spectrum' }: HoloProps) {
  return (
    <span
      className={className ? 'nkzw-holo ' + className : 'nkzw-holo'}
      data-mode={mode}
      data-nkzw-holo={variant}
      key={mode}
      ref={mode === 'static' ? undefined : bindLight}
    >
      {children}
      <span aria-hidden="true">{children}</span>
    </span>
  );
}
