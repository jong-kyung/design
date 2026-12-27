import type { CSSProperties } from 'react';
import type { ShimmerVariant } from './Shimmer.js';

export const textShimmerDefaults = {
  pearl: { duration: 2400, intensity: 70 },
  pulse: { duration: 2000, intensity: 80 },
  silver: { duration: 2100, intensity: 85 },
} as const satisfies Record<ShimmerVariant, { duration: number; intensity: number }>;

export type TextShimmerProps = {
  children: string;
  className?: string;
  /** Length of one cycle in milliseconds. */
  duration?: number;
  /** Highlight strength from 0 to 100. */
  intensity?: number;
  loading?: boolean;
  paused?: boolean;
  style?: CSSProperties;
  variant?: ShimmerVariant;
};

export function TextShimmer({
  children,
  className,
  variant = 'silver',
  duration = textShimmerDefaults[variant].duration,
  intensity = textShimmerDefaults[variant].intensity,
  loading = true,
  paused = false,
  style,
}: TextShimmerProps) {
  const animate = loading && duration > 0 && Number.isFinite(duration) && intensity > 0;
  return (
    <span
      className={className ? 'nkzw-text-shimmer ' + className : 'nkzw-text-shimmer'}
      data-nkzw-paused={paused || undefined}
      data-nkzw-shimmer={animate ? variant : undefined}
      style={
        animate
          ? ({
              '--nkzw-text-shimmer-duration': duration + 'ms',
              '--nkzw-text-shimmer-intensity': Math.min(100, intensity) + '%',
              ...style,
            } as CSSProperties)
          : style
      }
    >
      {children}
    </span>
  );
}
