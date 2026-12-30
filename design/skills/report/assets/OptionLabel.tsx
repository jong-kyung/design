import { Tooltip } from '@nkzw/design';
import { StarIcon } from '@phosphor-icons/react/Star';

// Use the original option order even when the chart is sorted by outcome.
export function OptionLabel({
  index,
  name,
  reason,
}: {
  index: number;
  name: string;
  reason?: string;
}) {
  return (
    <strong
      style={{
        alignItems: 'baseline',
        display: 'inline-flex',
        fontSize: 14,
        fontWeight: 560,
        gap: 8,
        lineHeight: 1.45,
      }}
    >
      <span style={{ color: 'var(--nkzw-accent)' }}>{String.fromCharCode(65 + index)}</span>
      <span>{name}</span>
      {reason && (
        <Tooltip content="Recommended" delay={150} description={reason} side="bottom">
          <span
            aria-label="Recommended"
            role="img"
            style={{
              alignSelf: 'center',
              background: 'var(--nkzw-selected)',
              borderRadius: 'var(--nkzw-radius)',
              color: 'var(--nkzw-accent)',
              display: 'inline-grid',
              flex: 'none',
              lineHeight: '13px',
              padding: 4,
              placeItems: 'center',
            }}
          >
            <StarIcon size={13} weight="fill" />
          </span>
        </Tooltip>
      )}
    </strong>
  );
}
