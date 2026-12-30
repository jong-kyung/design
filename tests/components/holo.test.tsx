import { Holo } from '@nkzw/design/holo';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, onTestFinished, test } from 'vitest';
import { page } from 'vitest/browser';
import { enableMotion } from './motion.js';

test.each(['a', 'button'] as const)(
  'Holo follows the whole %s across an icon and label',
  async (Tag) => {
    await enableMotion();
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    onTestFinished(() => {
      root.unmount();
      host.remove();
    });
    flushSync(() =>
      root.render(
        <>
          <Tag
            aria-label="Brand"
            href={Tag === 'a' ? '#' : undefined}
            style={{ border: 0, display: 'flex', gap: 24, padding: 0, width: 200 }}
          >
            <span aria-hidden="true" style={{ width: 40 }}>
              *
            </span>
            <Holo>Example</Holo>
          </Tag>
          <button type="button">Outside</button>
        </>,
      ),
    );
    const control = page.getByLabelText('Brand');
    const label = host.querySelector<HTMLElement>('.nkzw-holo')!;
    const position = () => label.style.getPropertyValue('--nkzw-holo-x');
    for (const x of [20, 52, 90, 180, 20]) {
      await control.hover({ position: { x, y: 8 } });
      expect(Number.parseFloat(position())).toBeCloseTo(x / 2, 0);
    }
    await expect.poll(() => getComputedStyle(label.firstElementChild!).opacity).toBe('1');
    await page.getByText('Outside').hover();
    await expect.poll(position).toBe('');
  },
);
