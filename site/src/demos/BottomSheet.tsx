import { BottomSheet, Button, type BottomSheetSnapPoint } from '@nkzw/design';
import { BinocularsIcon } from '@phosphor-icons/react/Binoculars';
import { BridgeIcon } from '@phosphor-icons/react/Bridge';
import { CableCarIcon } from '@phosphor-icons/react/CableCar';
import { CoffeeIcon } from '@phosphor-icons/react/Coffee';
import { DropIcon } from '@phosphor-icons/react/Drop';
import { MountainsIcon } from '@phosphor-icons/react/Mountains';
import { TentIcon } from '@phosphor-icons/react/Tent';
import { TreeEvergreenIcon } from '@phosphor-icons/react/TreeEvergreen';
import { useRef, useState } from 'react';
import { Trail } from '../Alpine.js';
const stops = [
  [62, 343, 'Gondola station', '1,130 m', 0, CableCarIcon],
  [123, 292, 'Cedar grove', '1,186 m', 0.6, TreeEvergreenIcon],
  [92, 227, 'Birch bridge', '1,210 m', 1.2, BridgeIcon],
  [168, 207, 'Blue spring', '1,246 m', 1.5, DropIcon],
  [190, 136, 'Alpine hut', '1,304 m', 2.4, TentIcon],
  [259, 183, 'West ridge', '1,375 m', 3.2, MountainsIcon],
  [317, 133, 'North lookout', '1,420 m', 3.7, BinocularsIcon],
  [269, 64, 'Ridge café', '1,450 m', 4.2, CoffeeIcon],
] as const;
export function Demo({
  initialPoint = '144px',
  positions,
  sequential,
}: {
  initialPoint?: BottomSheetSnapPoint;
  positions: 'three' | 'two';
  sequential: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [selected, select] = useState(4);
  const [point, setPoint] = useState<BottomSheetSnapPoint>(initialPoint);
  const [x, y, title] = stops[selected];
  function choose(i: number) {
    select(i);
    setPoint('144px');
  }
  return (
    <div
      ref={container}
      style={{
        borderRadius: 'var(--nkzw-panel-radius)',
        height: 480,
        isolation: 'isolate',
        maxWidth: 390,
        overflow: 'hidden',
        position: 'relative',
        width: '100%',
      }}
    >
      <Trail />
      {stops.map(([left, top, label, , , Icon], i) => (
        <button
          aria-label={label}
          aria-pressed={selected === i}
          key={label}
          onClick={() => choose(i)}
          style={{
            background: 'transparent',
            border: 0,
            cursor: 'pointer',
            display: 'grid',
            height: 44,
            left: left / 3.9 + '%',
            placeItems: 'center',
            position: 'absolute',
            top: top / 5.7 + '%',
            transform: 'translate(-50%,-50%)',
            width: 44,
          }}
          type="button"
        >
          <span
            className="nkzw-round"
            style={{
              background: selected === i ? 'var(--nkzw-accent-fill)' : 'var(--nkzw-surface)',
              boxShadow: '0 2px 8px #18264533',
              color: selected === i ? 'white' : 'var(--nkzw-accent)',
              display: 'grid',
              height: 32,
              placeItems: 'center',
              width: 32,
            }}
          >
            <Icon size={16} weight="fill" />
          </span>
        </button>
      ))}
      <strong
        style={{
          background: 'var(--nkzw-surface)',
          borderRadius: 'var(--nkzw-radius)',
          fontSize: 13,
          left: 'clamp(74px,' + x / 3.9 + '%,100% - 74px)',
          padding: '6px 12px',
          pointerEvents: 'none',
          position: 'absolute',
          top: 'calc(' + y / 5.7 + '% - 20px)',
          transform: 'translate(-50%,-100%)',
          whiteSpace: 'nowrap',
        }}
      >
        {title}
      </strong>
      <BottomSheet
        container={container}
        dismissible={false}
        modal={false}
        onSnapPointChange={setPoint}
        snapPoint={positions === 'two' && point === 0.5 ? 1 : point}
        snapPoints={positions === 'three' ? ['144px', 0.5, 1] : ['144px', 1]}
        snapToSequentialPoints={sequential}
        summary={
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
            {Object.entries({ Ascent: '320 m', Distance: '4.2 km', Duration: '1 hr 35 min' }).map(
              ([name, value]) => (
                <div key={name}>
                  <div className="nkzw-hint">{name}</div>
                  <strong>{value}</strong>
                </div>
              ),
            )}
          </div>
        }
        title="Ridge trail"
      >
        {stops.map(([, , label, alt, distance, Icon], i) => (
          <Button
            aria-pressed={selected === i}
            icon={<Icon size={22} weight="duotone" />}
            key={label}
            onClick={() => choose(i)}
            style={{ gap: 12, height: 64, justifyContent: 'start', width: '100%' }}
            variant="quiet"
          >
            <span style={{ textAlign: 'start' }}>
              {label}
              <span className="nkzw-hint" style={{ display: 'block' }}>
                {alt}
              </span>
            </span>
            <span className="nkzw-hint" style={{ marginInlineStart: 'auto' }}>
              {distance} km
            </span>
          </Button>
        ))}
      </BottomSheet>
    </div>
  );
}
