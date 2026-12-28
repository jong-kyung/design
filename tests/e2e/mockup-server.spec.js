import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { expect } from 'playwright/test';
import { fixture, test } from './fixtures.js';

test('local reviews save a portable export and reject stale edits', async ({
  button,
  page,
  request,
}, info) => {
  const output = await fixture('scripts/mockup-fixture.tsx');
  const html = info.outputPath('book review.html');
  const decisions = info.outputPath('book review.decisions.json');
  const script = output.find((item) => item.type === 'chunk').code;
  const css = output.find((item) => item.fileName.endsWith('.css')).source;
  writeFileSync(
    html,
    `<!doctype html><html lang="en"><style>${css}</style><body><div id="root"></div><script>${script.replaceAll('</script', String.raw`<\/script`)}</script></body></html>`,
  );
  const read = () => (existsSync(decisions) ? JSON.parse(readFileSync(decisions, 'utf8')) : null);
  const child = spawn(process.execPath, [resolve('design/scripts/cli.js'), 'mockup', html], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: child.stdout });
  try {
    const [first] = await Promise.race([once(lines, 'line'), once(child, 'exit')]);
    expect(first).toMatch(/^Review http:\/\/127\.0\.0\.1:/);
    const url = new URL(first.slice('Review '.length));
    const endpoint = new URL('/_nkzw/decisions', url).href;
    const initial = await request.get(endpoint);
    expect(await initial.json()).toBeNull();
    expect((await request.get(new URL('/book%20review.html', url).href)).status()).toBe(404);
    await page.goto(url.href);
    await button('Open A · Rows').first().click();
    const target = page.locator('.mock-canvas > div').first();
    await target.hover();
    await page.keyboard.down('Shift');
    await page.locator('.nkzw-review-aim').click({ position: { x: 15, y: 8 } });
    await page.keyboard.up('Shift');
    const comment = page.getByRole('textbox', { exact: true, name: 'Comment' });
    const box = page.locator('.nkzw-review-comment');
    await comment.waitFor();
    await expect(box.locator('button,.nkzw-markdown-tools')).toHaveCount(0);
    const boxHeight = () => box.evaluate((element) => element.offsetHeight);
    const initialHeight = await boxHeight();
    const lineHeight = await comment.evaluate((el) =>
      Number.parseFloat(getComputedStyle(el).lineHeight),
    );
    expect(await comment.evaluate((element) => element.offsetHeight)).toBe(Math.round(lineHeight));
    await comment.fill(
      'Keep this illustration aligned with the title when the window gets narrower.',
    );
    await expect.poll(boxHeight).toBeGreaterThan(initialHeight);
    await comment.fill('Keep');
    await comment.pressSequentially(' this :sparkles:');
    await expect(comment).toContainText('✨');
    expect(await boxHeight()).toBe(initialHeight);
    await comment.press('Enter');
    await comment.pressSequentially('near the title');
    await expect.poll(boxHeight).toBeGreaterThan(initialHeight);
    await expect.poll(() => read()?.decisions[0].comments?.[0]?.text).toContain('near the title');
    await page.locator('.mock-canvas').click({ position: { x: 400, y: 130 } });
    await expect(box).toHaveCount(0);
    await expect.poll(() => read()?.decisions[0].comments?.length).toBe(1);
    expect(read().decisions[0].status).toBe('open');
    await button('Add note').click();
    await page.getByRole('textbox', { name: 'Notes on search' }).fill('Keep the filters.');
    await page.keyboard.press('Escape');
    const handoff = page
      .getByText('“Apply my picks and build the feature.”')
      .filter({ visible: true });
    await expect(handoff).toHaveCount(0);
    await button('Choose A · Rows').click();
    await expect(handoff).toBeVisible();
    await expect.poll(() => read()?.decisions[0].choice).toBe('rows');
    const saved = read();
    expect(saved).toMatchObject({
      decisions: [
        {
          choice: 'rows',
          comments: [{ text: expect.stringContaining('✨'), variant: 'rows', x: 15, y: 8 }],
          label: 'Rows',
          letter: 'A',
          note: 'Keep the filters.',
          recommendation: { option: 'cards' },
          revision: 'first',
          status: 'chosen',
        },
        { choice: null, status: 'open' },
      ],
      records: { 'Search/first': { choice: 'rows', note: 'Keep the filters.' } },
      review: 'results',
      schema: 1,
    });
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await button('Clear A · Rows').waitFor();
    await page.locator('.nkzw-review-pin').hover();
    await expect(comment).toContainText('near the title');
    const hover = await box.boundingBox();
    await comment.click();
    expect(await box.boundingBox()).toEqual(hover);
    await page.keyboard.press('Escape');
    await button('Edit note').click();
    await expect(page.getByRole('textbox', { name: 'Notes on search' })).toHaveText(
      'Keep the filters.',
    );
    const put = (origin, etag, data) =>
      request.put(endpoint, { data, headers: { 'If-Match': etag, Origin: origin } });
    const etag = (await request.get(endpoint)).headers().etag;
    expect((await put(url.origin, initial.headers().etag, saved)).status()).toBe(412);
    expect((await put('https://example.org', etag, saved)).status()).toBe(403);
    expect((await put(url.origin, etag, { ...saved, records: { bad: {} } })).status()).toBe(400);
    expect(read()).toEqual(saved);

    // Rebuilding in place preserves the note but reopens a revised decision.
    writeFileSync(
      html,
      readFileSync(html, 'utf8').replace('<body>', '<body data-revision="second">'),
    );
    await page.reload();
    await expect.poll(() => read().decisions[0].revision).toBe('second');
    expect(read().decisions[0]).toMatchObject({ choice: null, status: 'updated' });
    expect(read().records).toEqual(saved.records);
    await expect(handoff).toHaveCount(0);
    await button('Comment').click();
    await page.locator('.nkzw-review-aim').click({ position: { x: 120, y: 90 } });
    await comment.press('Escape');
    await expect(page.locator('.nkzw-review-pin')).toHaveCount(0);
    await button('Comment').click();
    await page.locator('.nkzw-review-aim').click({ position: { x: 120, y: 90 } });
    await comment.click();
    await comment.fill('Draft');
    const pin = page.locator('.nkzw-review-pin');
    const marker = await pin.boundingBox();
    const centerY = marker.y + marker.height / 2;
    await expect
      .poll(async () => {
        const bounds = await box.boundingBox();
        return Math.abs(bounds.y + bounds.height / 2 - centerY);
      })
      .toBeLessThan(1);
    await expect.poll(() => read()?.decisions[0].comments?.[0]?.text).toBe('Draft');
    const commentId = read().decisions[0].comments[0].id;
    await comment.press('Control+Enter');
    await expect(box).toHaveCount(0);
    // On narrow screens the menu must leave the editor available for a tap.
    await page.setViewportSize({ height: 844, width: 390 });
    const remove = page.getByRole('menuitem', { name: 'Delete comment' });
    await page.locator('.nkzw-review-pin').click();
    await expect(remove).toBeVisible();
    await expect(comment).toHaveText('Draft');
    await comment.click();
    await expect(remove).toBeHidden();
    await comment.fill('This revision');
    await expect.poll(() => read()?.decisions[0].comments?.[0]?.text).toBe('This revision');
    await page.locator('.nkzw-review-pin').click();
    expect(read().decisions[0].comments[0].id).toBe(commentId);
    await remove.click();
    await expect(box).toHaveCount(0);
    await expect.poll(() => read()?.decisions[0].comments).toEqual([]);
    expect(read().records['Search/first']).toEqual(saved.records['Search/first']);
  } finally {
    lines.close();
    child.kill();
  }
});

test('only an explicit host origin may embed a local review', async ({ request }, info) => {
  const { startMockupServer } = await import('@nkzw/design/mockup-server');
  const file = info.outputPath('review.html');
  writeFileSync(file, '<!doctype html><html><body>nkzw-mockup-server</body></html>');
  await expect(
    startMockupServer(file, { frameAncestor: 'https://one.test https://two.test' }),
  ).rejects.toThrow();
  for (const frameAncestor of [undefined, 'desktop://app']) {
    const server = await startMockupServer(file, { frameAncestor });
    try {
      const response = await request.get('http://127.0.0.1:' + server.address().port + '/');
      const headers = response.headers();
      expect(headers['x-frame-options']).toBe(frameAncestor ? undefined : 'DENY');
      expect(headers['content-security-policy']).toBe(
        frameAncestor ? 'frame-ancestors desktop://app' : undefined,
      );
    } finally {
      server.close();
    }
  }
});
