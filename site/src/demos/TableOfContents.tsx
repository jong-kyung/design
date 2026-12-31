import { TableOfContents } from '@nkzw/design';
import { useRef, useState } from 'react';

const route = [
  {
    id: 'coast',
    label: 'Along the coast',
    level: 1,
    text: 'Take the ferry across the strait and follow the coast road to the first bridge.',
  },
  {
    id: 'lunch',
    label: 'Lunch',
    level: 2,
    text: 'Stop at the bakery by the pier. Pick up a box of lemon cakes for the ride home.',
  },
  {
    id: 'port',
    label: 'At the port',
    level: 2,
    text: 'Leave the bikes at the inn and walk down the old shopping street before dinner.',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    level: 3,
    markerColor: '#e9af22',
    text: 'Bring the camera to the end of the pier. The last ferry turns just as the mountain peaks catch the evening light.',
  },
  {
    id: 'morning',
    label: 'Across the bay',
    level: 1,
    text: 'Catch the morning ferry. The crew keeps a few straps on deck for bikes.',
  },
  {
    id: 'market',
    label: 'Fish market',
    level: 2,
    text: 'Look for the stall with the blue awning for breakfast.',
  },
  {
    id: 'beach',
    label: 'The quiet beach',
    level: 2,
    text: 'Follow the trail through the pines to a sheltered cove.',
  },
  {
    id: 'lighthouse',
    label: 'Lighthouse',
    level: 2,
    text: 'Leave the bikes by the gate and walk the last stretch to the headland.',
  },
  {
    id: 'train',
    label: 'Last train',
    level: 2,
    text: 'Allow a little extra time to pack the bikes before boarding.',
  },
  {
    id: 'home',
    label: 'Heading home',
    level: 2,
    text: 'Return the bikes and collect the bags at the station.',
  },
];

const highlights = route.filter(({ id }) =>
  ['coast', 'lunch', 'port', 'sunset', 'home'].includes(id),
);

type Options = { persistent: boolean; side: 'default' | 'left' | 'right' };

export function Demo({ longNote, persistent, side }: Options & { longNote: boolean }) {
  const sections = longNote ? route : highlights;
  return <Note key={sections.length} persistent={persistent} sections={sections} side={side} />;
}

function Note({ persistent, sections, side }: Options & { sections: typeof route }) {
  const document = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(sections[0].id);
  return (
    <div style={{ display: 'flex', gap: 12, position: 'relative', width: '100%' }}>
      <div
        onScroll={({ currentTarget: el }) => {
          const bottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 10;
          const section = sections.findLast(
            (_, index) =>
              bottom || (el.children[index] as HTMLElement).offsetTop <= el.scrollTop + 16,
          );
          if (section) {
            setCurrent(section.id);
          }
        }}
        ref={document}
        style={{
          flex: 1,
          height: 232,
          minWidth: 0,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          paddingBottom: 112,
          paddingLeft: !persistent && side === 'left' ? 48 : 0,
          paddingRight: !persistent && side !== 'left' ? 48 : 0,
          scrollbarWidth: 'none',
        }}
      >
        {sections.map(({ id, label, text }) => (
          <section key={id} style={{ paddingTop: 12 }}>
            <strong>{label}</strong>
            <p style={{ lineHeight: 1.6, marginBlock: 8 }}>{text}</p>
          </section>
        ))}
      </div>
      <div
        style={
          persistent
            ? { display: 'grid', gridTemplateRows: '232px', minWidth: 0, width: '44%' }
            : { display: 'contents' }
        }
      >
        <TableOfContents
          items={sections}
          label="Trip notes"
          onChange={(id) => {
            const index = sections.findIndex((section) => section.id === id);
            const el = document.current!;
            el.scrollTo({ top: (el.children[index] as HTMLElement).offsetTop });
          }}
          persistent={persistent}
          side={side === 'default' ? undefined : side}
          value={current}
        />
      </div>
    </div>
  );
}
