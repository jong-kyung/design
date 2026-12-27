import { Shimmer } from '@nkzw/design';
import type { ReactNode } from 'react';
import './dashboard.css';

export function Dashboard({
  first,
  last,
  time,
  title,
  waiting,
}: {
  first: number;
  last: number;
  time: number;
  title: string;
  waiting?: ReactNode;
}) {
  const ready = time >= first;
  const complete = time >= last;
  return (
    <section aria-label={title} className="musicPanel">
      <header>
        <strong>{title}</strong>
        <span>{first} ms</span>
      </header>
      <div className="musicGrid">
        <Shimmer className="album" loading={!ready}>
          <div className="sleeve" />
          <div>
            <strong>High tide</strong>
            <span>Harbor lights</span>
          </div>
        </Shimmer>
        <Shimmer loading={!ready}>
          <span>Listeners</span>
          <strong>14,285</strong>
        </Shimmer>
        <Shimmer loading={!ready}>
          <span>Saves</span>
          <strong>1,328</strong>
        </Shimmer>
        <Shimmer className="history" loading={!complete}>
          <span>Daily plays</span>
          <div aria-hidden>
            {[
              25, 31, 18, 39, 46, 34, 43, 68, 51, 46, 60, 73, 62, 86, 97, 74, 66, 78, 92, 83, 100,
            ].map((height, index) => (
              <i key={index} style={{ height: height + '%' }} />
            ))}
          </div>
        </Shimmer>
        {!ready && waiting}
      </div>
    </section>
  );
}
