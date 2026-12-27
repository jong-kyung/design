import type { ReactNode } from 'react';
import { useMessages } from './locale.js';
import { TextShimmer } from './TextShimmer.js';

export type ChangeCountProps = {
  additions: number;
  deletions: number;
};

export function ChangeCount({ additions, deletions }: ChangeCountProps) {
  const messages = useMessages();
  return (
    <span
      aria-label={messages.changeCount(String(additions), String(deletions))}
      className="nkzw-change-count"
      role="img"
    >
      <span>+{additions}</span>
      <span>−{deletions}</span>
    </span>
  );
}

export type ActivityItem = {
  detail?: ReactNode;
  id: string;
  loading?: boolean;
  meta?: ReactNode;
  title: string;
};

export type ActivityListProps = {
  items: ReadonlyArray<ActivityItem>;
  label: string;
};

export function ActivityList({ items, label }: ActivityListProps) {
  return (
    <ol aria-label={label} className="nkzw-activity-list" role="list">
      {items.map(({ detail, id, loading, meta, title }) => (
        <li aria-busy={loading || undefined} key={id}>
          <div>
            <strong>
              <TextShimmer loading={!!loading}>{title}</TextShimmer>
            </strong>
            {meta != null && <span>{meta}</span>}
          </div>
          {detail != null && <div>{detail}</div>}
        </li>
      ))}
    </ol>
  );
}
