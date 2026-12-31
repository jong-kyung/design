import {
  AdaptiveSelect,
  Carousel,
  BottomSheet,
  SwipeActions,
  Button,
  CopyButton,
  Dialog,
  DropdownMenu,
  Image,
  Notice,
  Notification,
  NumberInput,
  Search,
  Select,
  TableOfContents,
  TagInput,
  Textarea,
  TextField,
  Typeahead,
} from '@nkzw/design';
import { ComparisonLens } from '@nkzw/design/comparison-lens';
import { DirectManipulation } from '@nkzw/design/direct-manipulation';
import { InteractiveEquation } from '@nkzw/design/interactive-equation';
import { Header } from '@nkzw/design/site';
import { TypeaheadDataSource, TypeaheadDataSourceEntry } from '@nkzw/typeahead';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect, test, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { enableMotion } from './motion.js';

function mount(children: React.ReactNode) {
  const host = document.createElement('div');
  host.dataset.nkzw = 'auto';
  host.style.width = '480px';
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(children));
  return () => {
    root.unmount();
    host.remove();
  };
}

test('a context submenu opens with the keyboard and returns focus to its parent', async ({
  onTestFinished,
}) => {
  const close = vi.fn();
  const choose = vi.fn();
  onTestFinished(
    mount(
      <DropdownMenu anchor={new DOMRect(30, 30)} label="Actions" onClose={close}>
        <DropdownMenu.Submenu label="Move to">
          <DropdownMenu.Item onClick={choose}>Archive</DropdownMenu.Item>
        </DropdownMenu.Submenu>
      </DropdownMenu>,
    ),
  );
  const trigger = page.getByRole('menuitem', { name: 'Move to' });
  const child = page.getByRole('menuitem', { name: 'Archive' });
  await expect.element(trigger).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(child).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  await expect.element(trigger).toHaveFocus();
  expect(close).not.toHaveBeenCalled();
  await trigger.hover();
  await child.click();
  expect(choose).toHaveBeenCalledOnce();
});

test('reopening a search filter during its exit animation discards canceled edits', async ({
  onTestFinished,
}) => {
  await enableMotion();
  const onChange = vi.fn();
  onTestFinished(
    mount(
      <Search
        applyOn="done"
        fields={[{ key: 'lines', label: 'Lines', thresholds: [80] }]}
        label="Search"
        onChange={onChange}
        value={{ filters: [{ field: 'lines', operator: '>', value: 80 }], query: '' }}
      />,
    ),
  );
  const edit = page.getByRole('button', { name: 'Edit Lines > 80' });
  const lines = page.getByRole('textbox', { name: 'Lines' });
  await edit.click();
  await lines.fill('100');
  // Hold the popover open through dismissal without relying on the browser's frame rate.
  const exit = page
    .getByRole('dialog')
    .element()
    .animate({ opacity: [1, 0] }, 1000);
  exit.pause();
  await userEvent.keyboard('{Escape}');
  await edit.click();
  exit.cancel();
  await expect.element(lines).toHaveValue('80');
  expect(onChange).not.toHaveBeenCalled();
});

function center(element: Element) {
  const rect = element.getBoundingClientRect();
  return rect.top + rect.height / 2;
}

test('a colored contents marker jumps directly to its entry', async ({ onTestFinished }) => {
  const select = vi.fn();
  onTestFinished(
    mount(
      <div style={{ height: 360, position: 'relative' }}>
        <TableOfContents
          items={[
            { id: 'first', label: 'Start' },
            { id: 'review', label: 'Review', markerColor: '#e5aa00' },
          ]}
          label="Sections"
          onChange={select}
          value="first"
        />
      </div>,
    ),
  );
  const marker = page.getByTitle('Review').first();
  await marker.click();
  expect(select).toHaveBeenCalledWith('review');
});

test.for(['default', 'left', 'right'] as const)(
  'persistent contents position the track correctly (%s)',
  async (side, { onTestFinished }) => {
    const select = vi.fn();
    const items = [
      { id: 'first', label: 'A long heading that needs more than one line' },
      { id: 'last', label: 'Summary', level: 3 },
    ];
    onTestFinished(
      mount(
        <div style={{ width: 180 }}>
          <TableOfContents
            items={items}
            label="Outline"
            onChange={select}
            persistent
            side={side === 'default' ? undefined : side}
            value="last"
          />
          <button type="button">Outside</button>
        </div>,
      ),
    );
    const nav = page.getByRole('navigation', { name: 'Outline' }).element();
    const row = page.getByRole('button', { name: 'Summary' });
    await expect.element(row).toHaveAttribute('aria-current', 'location');
    const dot = () => getComputedStyle(nav, '::after');
    await expect
      .poll(() =>
        Math.abs(
          Number.parseFloat(dot().top) + nav.getBoundingClientRect().top - center(row.element()),
        ),
      )
      .toBeLessThan(1);
    expect(Number.parseFloat(dot().left) < nav.clientWidth / 2).toBe(side !== 'right');
    await row.click();
    expect(select).toHaveBeenCalledWith('last');
    await userEvent.keyboard('{ArrowUp}');
    await expect.element(page.getByRole('button', { name: /A long heading/ })).toHaveFocus();
    await page.getByRole('button', { name: 'Outside' }).click();
    await userEvent.keyboard('{Escape}');
    await expect.element(row).toBeVisible();
  },
);

test('an overflowing table of contents aligns its dot and click targets with visible rows', async ({
  onTestFinished,
}) => {
  const items = Array.from({ length: 60 }, (_, i) => ({ id: String(i), label: 'Section ' + i }));
  function Outline() {
    const [value, setValue] = useState('0');
    return (
      <div style={{ height: 380, position: 'relative' }}>
        <TableOfContents items={items} label="Contents" onChange={setValue} value={value} />
      </div>
    );
  }
  onTestFinished(mount(<Outline />));
  const rail = page.getByRole('button', { name: /^Contents,/ });
  await rail.hover();
  const nav = page.getByRole('navigation', { name: 'Contents' }).element();
  const list = nav.querySelector<HTMLElement>('.nkzw-contents-list')!;
  const dot = nav.querySelector('.nkzw-contents-dot')!;
  const row = list.children[34];
  row.scrollIntoView({ block: 'center' });
  await page.getByRole('button', { exact: true, name: 'Section 34' }).click();
  await expect.element(rail).toHaveAccessibleName('Contents, Section 34');
  await expect.poll(() => center(dot)).toBeCloseTo(center(row));
  list.scrollTop += 17;
  await expect.poll(() => center(dot)).toBeCloseTo(center(row));
  const next = list.children[35];
  await rail.click({
    position: { x: 22, y: center(next) - rail.element().getBoundingClientRect().top },
  });
  await expect.element(rail).toHaveAccessibleName('Contents, Section 35');
  await expect.poll(() => center(dot)).toBeCloseTo(center(next));
});

test('arrow keys move the lens from its current position, including after hover', async ({
  onTestFinished,
}) => {
  onTestFinished(mount(<ComparisonLens after="After" before="Before" label="Compare" />));
  const lens = page.getByRole('button', { name: 'Compare' });
  const position = () =>
    Number.parseFloat((lens.element() as HTMLElement).style.getPropertyValue('--nkzw-lens-x'));
  await lens.hover({ position: { x: 120, y: 60 } });
  await expect.poll(position).toBeCloseTo(25, 0);
  const start = position();
  (lens.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(position).toBeCloseTo(start + 5);
  await userEvent.keyboard('{ArrowLeft}');
  await expect.poll(position).toBeCloseTo(start);
  await userEvent.keyboard('{Enter}');
  await expect.element(lens).toHaveAttribute('aria-pressed', 'true');
});

function Filmstrip() {
  const [value, setValue] = useState(0);
  return (
    <DirectManipulation
      label="Time"
      max={240}
      onChange={setValue}
      value={value}
      variant="filmstrip"
    >
      {(minute) => <span>{minute}</span>}
    </DirectManipulation>
  );
}

test('a filmstrip keeps the final drag sample after release', async ({ onTestFinished }) => {
  onTestFinished(mount(<Filmstrip />));
  const slider = page.getByRole('slider', { name: 'Time' });
  try {
    await commands.dragSlider('Time', 0.625);
    await expect.element(slider).toHaveAttribute('aria-valuenow', '150');
  } finally {
    await commands.releaseSlider();
  }
  await expect.element(slider).toHaveAttribute('aria-valuenow', '150');
  (slider.element() as HTMLElement).focus();
  await userEvent.keyboard('{End}');
  await expect.element(slider).toHaveAttribute('aria-valuenow', '240');
});

test('the overflow menu promotes a pending selection and rolls back without a commit', async ({
  onTestFinished,
}) => {
  const request = Promise.withResolvers<void>();
  const action = vi.fn(() => request.promise);
  onTestFinished(
    mount(
      <div style={{ width: 210 }}>
        <AdaptiveSelect
          action={action}
          label="Range"
          options={['Day', 'Week', 'Month', 'Quarter', 'Year'].map((value) => ({
            label: value,
            value,
          }))}
          value="Day"
        />
      </div>,
    ),
  );
  const trigger = page.getByRole('button', { name: 'Range, More' });
  const day = page.getByRole('radio', { name: 'Day' });
  const year = page.getByRole('radio', { name: 'Year' });
  await expect.element(day).toBeChecked();
  await trigger.click();
  await page.getByRole('menuitemradio', { name: 'Year' }).click();
  await expect.element(year).toBeChecked();
  await expect.element(trigger).toBeDisabled();
  await expect.element(day).toBeDisabled();
  expect(action).toHaveBeenCalledExactlyOnceWith('Year');
  request.resolve();
  await expect.element(day).toBeChecked();
  await expect.element(year).not.toBeInTheDocument();
  await expect.element(trigger).toBeEnabled();
});

test('a drag previews locally, submits once on release and rolls back an uncommitted value', async ({
  onTestFinished,
}) => {
  const request = Promise.withResolvers<void>();
  const action = vi.fn(() => request.promise);
  onTestFinished(
    mount(
      <InteractiveEquation
        action={action}
        axis="Workers"
        index={0}
        labels={['1', '2', '3']}
        name="Time"
        values={[30, 20, 12]}
      />,
    ),
  );
  const slider = page.getByRole('slider', { name: 'Workers' });
  try {
    await commands.dragSlider('Workers', 0.95);
    await expect.element(slider).toHaveAttribute('aria-valuenow', '2');
    expect(action).not.toHaveBeenCalled();
  } finally {
    await commands.releaseSlider();
  }
  await expect.element(slider).toHaveAttribute('aria-disabled', 'true');
  expect(action).toHaveBeenCalledExactlyOnceWith(2);
  request.resolve();
  await expect.element(slider).toHaveAttribute('aria-valuenow', '0');
  expect(action).toHaveBeenCalledTimes(1);
});

test('pending buttons block reentry without moving their neighbors', async ({ onTestFinished }) => {
  const request = Promise.withResolvers<void>();
  const action = vi.fn(() => request.promise);
  onTestFinished(
    mount(
      <>
        <Button action={action}>Save</Button>
        <Button>Cancel</Button>
      </>,
    ),
  );
  const save = page.getByRole('button', { name: 'Save' });
  const cancel = page.getByRole('button', { name: 'Cancel' });
  const left = () => cancel.element().getBoundingClientRect().left;
  const before = left();
  await save.click();
  await expect.element(save).toBeDisabled();
  (save.element() as HTMLButtonElement).click();
  expect(action).toHaveBeenCalledTimes(1);
  expect(left()).toBe(before);
  request.resolve();
  await expect.element(save).toBeEnabled();
  expect(left()).toBe(before);
});

test('Escape dismisses a pointer-opened mobile menu and restores focus', async ({
  onTestFinished,
}) => {
  onTestFinished(
    mount(
      <Header brand="Studio">
        <a href="#guide">Guide</a>
      </Header>,
    ),
  );
  const menu = page.getByRole('button', { name: 'Menu' });
  await menu.click();
  await expect.element(menu).toHaveAttribute('aria-expanded', 'true');
  await userEvent.keyboard('{Escape}');
  await expect.element(menu).toHaveAttribute('aria-expanded', 'false');
  await expect.element(menu).toHaveFocus();
});

test('the four field variants share surface, edge and inset across controls', ({
  onTestFinished,
}) => {
  const variants = ['outline', 'filled', 'quiet', 'inset'] as const;
  const dataSource = new TypeaheadDataSource<string>(null, 6);
  onTestFinished(
    mount(
      <>
        {variants.map((variant) => (
          <section aria-label={variant} key={variant}>
            <TextField aria-label="Name" variant={variant} />
            <NumberInput aria-label="Quantity" variant={variant} />
            <Textarea aria-label="Description" variant={variant} />
            <Typeahead
              dataSource={dataSource}
              inputProps={{ 'aria-label': 'Person' }}
              variant={variant}
            />
            <Select aria-label="Choice" onChange={vi.fn()} value="A" variant={variant}>
              <option>A</option>
            </Select>
          </section>
        ))}
      </>,
    ),
  );
  const styles = variants.map((name) => {
    const group = page.getByRole('region', { name }).element();
    const fields = group.querySelectorAll('input,textarea,select');
    const surfaces = Array.from(fields, (control) => {
      const { backgroundColor, borderTopColor, boxShadow } = getComputedStyle(control);
      return [backgroundColor, borderTopColor, boxShadow].join('/');
    });
    expect(surfaces).toHaveLength(5);
    expect(surfaces).toEqual(Array(5).fill(surfaces[0]));
    for (const field of fields) {
      field.setAttribute('aria-invalid', 'true');
    }
    const borders = Array.from(fields, (field) => getComputedStyle(field).borderTopColor);
    expect(new Set(borders).size).toBe(1);
    expect(surfaces[0]).not.toContain('/' + borders[0] + '/');
    return surfaces[0];
  });
  expect(new Set(styles).size).toBe(4);
});

test('typeahead accepts legacy icon choices and an explicit override', ({ onTestFinished }) => {
  const dataSource = new TypeaheadDataSource<string>(null, 6);
  onTestFinished(
    mount(
      <>
        <Typeahead dataSource={dataSource} inputProps={{ 'aria-label': 'Plain' }} variant="plain" />
        <Typeahead
          dataSource={dataSource}
          inputProps={{ 'aria-label': 'With icon' }}
          variant="with-icon"
        />
        <Typeahead
          dataSource={dataSource}
          icon
          inputProps={{ 'aria-label': 'Override' }}
          variant="plain"
        />
      </>,
    ),
  );
  const icons = page
    .getByRole('combobox')
    .elements()
    .map((input) => Boolean(input.parentElement?.querySelector(':scope > svg')));
  expect(icons).toEqual([false, true, true]);
});

test('feedback announces danger urgently and respects a role override', async ({
  onTestFinished,
}) => {
  onTestFinished(
    mount(
      <>
        <Notice title="Review" tone="warning">
          Check the totals
        </Notice>
        <Notification tone="danger">Save failed</Notification>
        <Notification role="status" tone="danger">
          Retrying
        </Notification>
      </>,
    ),
  );
  await expect.element(page.getByRole('alert')).toHaveTextContent('Save failed');
  expect(
    page
      .getByRole('status')
      .elements()
      .map((node) => node.textContent),
  ).toEqual(['ReviewCheck the totals', 'Retrying']);
});

test('tag edits stay interactive and save in order, rolling back only uncommitted changes', async ({
  onTestFinished,
}) => {
  const source = new TypeaheadDataSource<string>();
  source.addEntries([new TypeaheadDataSourceEntry('Web', 'Web', 'Web')]);
  const first = Promise.withResolvers<boolean>();
  const second = Promise.withResolvers<boolean>();
  const save = vi
    .fn<(tags: ReadonlyArray<string>) => Promise<boolean>>()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise);

  function Tags() {
    const [tags, setTags] = useState<ReadonlyArray<string>>(['Design', 'UI']);
    return (
      <TagInput
        action={async (next) => {
          if (await save(next)) {
            setTags(next);
          }
        }}
        dataSource={source}
        label="Tags"
        value={tags}
      />
    );
  }

  onTestFinished(mount(<Tags />));
  const input = page.getByRole('combobox', { name: 'Tags' });
  const remove = page.getByRole('button', { name: 'Remove Web' });
  await page.getByRole('button', { name: 'Remove Design' }).click();
  await expect.element(input).toHaveFocus();
  await userEvent.keyboard('We');
  await expect.element(page.getByRole('option', { name: 'Web' })).toBeVisible();
  await userEvent.keyboard('{Enter}');
  await expect.element(remove).toBeEnabled();
  expect(save).toHaveBeenCalledExactlyOnceWith(['UI']);

  first.resolve(true);
  await expect.poll(() => save.mock.calls).toHaveLength(2);
  expect(save).toHaveBeenLastCalledWith(['UI', 'Web']);
  await expect.element(remove).toBeEnabled();
  second.resolve(false);
  await expect.element(remove).not.toBeInTheDocument();
  await expect.element(page.getByRole('button', { name: 'Remove Design' })).not.toBeInTheDocument();
  await expect.element(page.getByRole('button', { name: 'Remove UI' })).toBeEnabled();
});

test('quiet copy icons match other quiet buttons while copy links keep the accent', ({
  onTestFinished,
}) => {
  onTestFinished(
    mount(
      <>
        <Button variant="quiet">Dismiss</Button>
        <CopyButton iconOnly text="Review" variant="quiet">
          Copy review
        </CopyButton>
        <CopyButton text="Link" variant="quiet">
          Copy link
        </CopyButton>
      </>,
    ),
  );
  const muted = getComputedStyle(page.getByRole('button', { name: 'Dismiss' }).element()).color;
  expect(getComputedStyle(page.getByRole('button', { name: 'Copy review' }).element()).color).toBe(
    muted,
  );
  expect(
    getComputedStyle(page.getByRole('button', { name: 'Copy link' }).element()).color,
  ).not.toBe(muted);
});

test('canonical and legacy props agree for tags, copy controls and image sizing', async ({
  onTestFinished,
}) => {
  const change = vi.fn();
  const dataSource = new TypeaheadDataSource<string>(null, 6);
  onTestFinished(
    mount(
      <>
        <TagInput dataSource={dataSource} label="Current" onChange={change} value={['A', 'B']} />
        <TagInput dataSource={dataSource} label="Legacy" setTags={change} tags={['C', 'D']} />
        <CopyButton iconOnly size="small" text="Current">
          Current
        </CopyButton>
        <CopyButton size="small" text="Legacy" variant="icon-only">
          Legacy
        </CopyButton>
        <Image alt="New image" aspectRatio={2} src="" />
        <Image alt="Old image" ratio="2 / 1" src="" />
      </>,
    ),
  );
  await page.getByRole('button', { name: 'Remove A' }).click();
  await page.getByRole('button', { name: 'Remove C' }).click();
  expect(change.mock.calls).toEqual([[['B']], [['D']]]);
  for (const name of ['Current', 'Legacy']) {
    const button = page.getByRole('button', { name }).element();
    expect(button.textContent).toBe('');
    expect(button.getAttribute('data-size')).toBe('small');
  }
  for (const name of ['New image', 'Old image']) {
    const frame = page.getByRole('img', { name }).element().parentElement!;
    expect(frame.clientWidth / frame.clientHeight).toBeCloseTo(2, 1);
  }
});

function Dialogs({ nested }: { nested: boolean }) {
  const [depth, setDepth] = useState(0);
  const layer = (level: number) => ({
    onOpenChange: (open: boolean) => setDepth(open ? level : level - 1),
    open: depth >= level,
    title: 'Dialog ' + level,
  });
  const last = <Dialog {...layer(3)}>Confirmation</Dialog>;
  const middle = (
    <Dialog {...layer(2)}>
      <button onClick={() => setDepth(3)} type="button">
        Confirm
      </button>
      {nested && last}
    </Dialog>
  );
  return (
    <>
      <button onClick={() => setDepth(1)} type="button">
        Start
      </button>
      {!nested && last}
      {!nested && middle}
      <Dialog {...layer(1)} size="wide">
        <button onClick={() => setDepth(2)} type="button">
          Continue
        </button>
        {nested && middle}
      </Dialog>
    </>
  );
}

const button = (name: string) => page.getByRole('button', { exact: true, name });
const checkStack = async (count: number, focus = 'Close') => {
  const dialog = page.getByRole('dialog', { name: 'Dialog ' + count });
  await expect.element(dialog).toBeVisible();
  // Use the browser assertion budget for WebKit focus handoff between portals.
  await expect.element(dialog.getByRole('button', { exact: true, name: focus })).toHaveFocus();
  await expect.poll(() => document.querySelectorAll('.nkzw-dialog').length).toBe(count);
  const backdrops = [...document.querySelectorAll('.nkzw-backdrop')].filter(
    (node) => getComputedStyle(node).visibility === 'visible',
  );
  expect(backdrops).toHaveLength(1);
  const backdrop = backdrops[0]!;
  const style = getComputedStyle(backdrop);
  if (count > 1) {
    expect(style.opacity).toBe('1');
  }
  const front = dialog.element();
  for (const popup of document.querySelectorAll('.nkzw-dialog')) {
    const above = Number(getComputedStyle(popup).zIndex) > Number(style.zIndex);
    expect(above).toBe(popup === front);
  }
  expect(document.elementFromPoint(10, 10)).toBe(backdrop);
  return backdrop;
};

test.for([false, true])(
  'one backdrop separates three dialogs (nested: %s)',
  async (nested, { onTestFinished }) => {
    onTestFinished(mount(<Dialogs nested={nested} />));
    for (const [index, label] of ['Start', 'Continue', 'Confirm'].entries()) {
      (button(label).element() as HTMLElement).focus();
      await userEvent.keyboard('{Enter}');
      await checkStack(index + 1);
    }
    await userEvent.keyboard('{Escape}');
    const backdrop = await checkStack(2, 'Confirm');
    await userEvent.click(backdrop, { position: { x: 10, y: 10 } });
    await checkStack(1, 'Continue');
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => document.querySelectorAll('.nkzw-backdrop').length).toBe(0);
  },
);

test('a second dialog animates without fading the backdrop again', async ({ onTestFinished }) => {
  await enableMotion();
  onTestFinished(mount(<Dialogs nested />));
  await button('Start').click();
  await button('Continue').click();
  const top = page.getByRole('dialog', { name: 'Dialog 2' });
  await expect.element(top).toBeVisible();
  const popup = top.element();
  const backdrop = popup.parentElement!.querySelector('.nkzw-backdrop')!;
  expect(getComputedStyle(popup).transitionDuration).not.toBe('0s');
  expect(getComputedStyle(backdrop).transitionDuration).toBe('0s');
  expect(getComputedStyle(backdrop).opacity).toBe('1');
});

test('each theme container owns its own backdrop', async ({ onTestFinished }) => {
  onTestFinished(
    mount(
      <>
        <div data-nkzw="light">
          <Dialog onOpenChange={() => {}} open title="Light" />
        </div>
        <div data-nkzw="dark">
          <Dialog onOpenChange={() => {}} open title="Dark" />
        </div>
      </>,
    ),
  );
  await expect.poll(() => document.querySelectorAll('.nkzw-backdrop').length).toBe(2);
  for (const backdrop of document.querySelectorAll('.nkzw-backdrop')) {
    expect(getComputedStyle(backdrop).visibility).toBe('visible');
  }
});

test('carousel hides navigation controls by default', ({ onTestFinished }) => {
  onTestFinished(
    mount(
      <Carousel label="Resorts">
        <span>One</span>
        <span>Two</span>
      </Carousel>,
    ),
  );
  expect(document.querySelector('.nkzw-carousel-nav')).toBeNull();
});

test('carousel centers slides from the keyboard and exposes only the current slide', async ({
  onTestFinished,
}) => {
  const changed = vi.fn();
  onTestFinished(
    mount(
      <Carousel controls label="Resorts" onIndexChange={changed}>
        <a href="#one">One</a>
        <a href="#two">Two</a>
        <a href="#three">Three</a>
      </Carousel>,
    ),
  );
  const strip = document.querySelector<HTMLElement>('.nkzw-carousel-strip')!;
  strip.focus();
  await userEvent.keyboard('{ArrowRight}');
  const active = () => strip.querySelector('.nkzw-carousel-slide:not([inert])')?.textContent;
  await expect.poll(active).toBe('Two');
  expect(changed).toHaveBeenLastCalledWith(1);
  expect(Math.abs(strip.scrollLeft * 2 - (strip.scrollWidth - strip.clientWidth))).toBeLessThan(2);
  await userEvent.keyboard('{End}');
  await expect.poll(active).toBe('Three');
  await page.getByRole('button', { name: 'Previous item' }).click();
  await expect.poll(active).toBe('Two');
});

function Sheet() {
  const container = useRef<HTMLDivElement>(null);
  return (
    <div ref={container} style={{ height: 400, position: 'relative' }}>
      <BottomSheet
        container={container}
        dismissible={false}
        modal={false}
        snapPoints={['120px', 0.5, 1]}
        title="Route"
      >
        Places
      </BottomSheet>
    </div>
  );
}
const sheetHeight = () => {
  const sheet = document.querySelector<HTMLElement>('.nkzw-bottom-sheet');
  return sheet
    ? sheet.closest('.nkzw-sheet-view')!.getBoundingClientRect().bottom -
        sheet.getBoundingClientRect().top
    : 0;
};
test('a persistent sheet mixes fixed and relative stops inside its own viewport', async ({
  onTestFinished,
}) => {
  onTestFinished(mount(<Sheet />));
  await expect.poll(sheetHeight).toBeCloseTo(120, 0);
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect.poll(sheetHeight).toBeCloseTo(200, 0);
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect.poll(sheetHeight).toBeCloseTo(400, 0);
  await userEvent.keyboard('{Escape}');
  await expect.element(page.getByRole('dialog', { name: 'Route' })).toBeVisible();
});

test('swipe actions reveal both edges and only commit the enabled full swipe', async ({
  onTestFinished,
}) => {
  const read = vi.fn(),
    archive = vi.fn();
  onTestFinished(
    mount(
      <SwipeActions
        end={[{ action: archive, label: 'Archive' }]}
        fullSwipe="end"
        label="Message actions"
        start={[{ action: read, label: 'Read' }]}
      >
        Report
      </SwipeActions>,
    ),
  );
  await commands.swipeRow(0.1, 0.88);
  await expect.element(page.getByRole('button', { name: 'Read' })).toBeVisible();
  expect(read).not.toHaveBeenCalled();
  await page.getByRole('button', { name: 'Read' }).click();
  await expect.poll(() => read.mock.calls.length).toBe(1);
  await commands.swipeRow(0.9, 0.1);
  await expect.poll(() => archive.mock.calls.length).toBe(1);
  await page.getByRole('button', { name: 'Message actions' }).click();
  await page.getByRole('menuitem', { name: 'Read' }).click();
  await expect.poll(() => read.mock.calls.length).toBe(2);
});

function Inbox() {
  const [archived, setArchived] = useState(false);
  return (
    <>
      <SwipeActions
        collapsed={archived}
        defaultOpen="end"
        end={[{ action: () => setArchived(true), label: 'Archive' }]}
      >
        Snow report
      </SwipeActions>
      <Button onClick={() => setArchived(false)}>Undo</Button>
    </>
  );
}

test('swipe archive collapses the row and undo restores its height', async ({ onTestFinished }) => {
  await enableMotion();
  onTestFinished(mount(<Inbox />));
  const row = document.querySelector<HTMLElement>('.nkzw-swipe')!;
  const height = row.offsetHeight;
  expect(height).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Archive' }).click();
  await expect.poll(() => row.inert).toBe(true);
  await expect.poll(() => row.offsetHeight).toBe(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => row.offsetHeight).toBe(height);
  expect(row.inert).toBe(false);
});
