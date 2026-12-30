import { Carousel, Box } from '@nkzw/design';
import { SnowflakeIcon } from '@phosphor-icons/react/Snowflake';
import { Scene } from '../Alpine.js';
const resorts = [
  { base: 170, lifts: '18 / 20', name: 'Happo-one', snow: 12, temp: -7 },
  { base: 125, lifts: '8 / 9', name: 'Iwatake', snow: 8, temp: -4 },
  { base: 195, lifts: '6 / 7', name: 'Cortina', snow: 21, temp: -9 },
];
export function Demo({ controls, layout }: { controls: boolean; layout: 'pages' | 'peek' }) {
  return (
    <div style={{ maxWidth: 390, width: '100%' }}>
      <Carousel controls={controls} label="Overnight snow" layout={layout}>
        {resorts.map(({ base, lifts, name, snow, temp }, n) => (
          <Box key={name} style={{ overflow: 'hidden', padding: 0 }}>
            <div style={{ color: 'white', height: 240, position: 'relative' }}>
              <Scene n={n} />
              <div style={{ bottom: 16, insetInlineStart: 16, position: 'absolute' }}>
                <strong style={{ fontSize: 'clamp(24px,9cqw,34px)', letterSpacing: '-.05em' }}>
                  {name}
                </strong>
                <div style={{ alignItems: 'center', display: 'flex', fontSize: 19, gap: 8 }}>
                  <SnowflakeIcon weight="bold" />
                  {snow} cm
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 4cqw' }}>
              {Object.entries({ Base: base + ' cm', 'Lifts open': lifts, Summit: temp + '°C' }).map(
                ([label, value]) => (
                  <div key={label}>
                    <div className="nkzw-hint">{label}</div>
                    <strong>{value}</strong>
                  </div>
                ),
              )}
            </div>
          </Box>
        ))}
      </Carousel>
    </div>
  );
}
