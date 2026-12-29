import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const url = pathToFileURL(resolve('guide.html')).href;
test.use({ channel: process.env.PLAYWRIGHT_CHANNEL, offline: true });

function entry(page: Page, id: string) {
  return page.locator(`.guide-entry[id="${id}"]`);
}

async function expectInlineFocus(button: Locator) {
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS('outline-style', 'solid');
  const { hit, ring } = await button.evaluate(async el => {
    // During the dialog lift Chromium can round the two edges of a 44px box differently.
    const lift = el.closest('dialog')?.getAnimations().find(animation =>
      animation instanceof CSSAnimation && animation.animationName === 'ob-dialog-lift');
    if (lift) await lift.finished;
    const { width, height } = el.getBoundingClientRect();
    const css = getComputedStyle(el);
    const outset = parseFloat(css.outlineOffset) + parseFloat(css.outlineWidth);
    return { hit: Math.min(width, height), ring: Math.max(width, height) + 2 * outset };
  });
  expect(hit).toBeGreaterThanOrEqual(44);
  expect(ring).toBeCloseTo(24, 0);
}

async function expectAtTop(page: Page, id: string) {
  await expect.poll(() => page.locator(`[id="${id}"]`).evaluate(el => {
    const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    return Math.abs(el.getBoundingClientRect().top - inset);
  })).toBeLessThanOrEqual(1);
}

async function chooseComponent(page: Page, name: string) {
  await page.locator(`.index a[href="#${name}"]`).click();
  await expectAtTop(page, name);
  await expect(page.locator('.guide-entry')).toHaveCount(1);
}

async function pauseGuide(page: Page, name: string) {
  await page.clock.install({ time: 0 });
  await page.goto(`${url}#${name}`);
  await page.evaluate(() => document.fonts.ready);
  await page.clock.pauseAt(60_000);
}

async function touchInput(page: Page) {
  const input = await page.context().newCDPSession(page);
  return (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', point?: { x: number; y: number }) =>
    input.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
}

async function touchSwipe(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, steps = 8) {
  const touch = await touchInput(page);
  await touch('touchStart', from);
  for (let i = 1; i <= steps; i++) {
    await touch('touchMove', { x: from.x + (to.x - from.x) * i / steps, y: from.y + (to.y - from.y) * i / steps });
  }
  await touch('touchEnd');
}

async function addSlideButtons(slider: Locator) {
  await slider.evaluate(el => {
    el.dataset.presses = '0';
    for (const caption of el.querySelectorAll<HTMLElement>('.ob-caption')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `Borrow ${caption.firstChild!.textContent}`;
      button.addEventListener('click', () => el.dataset.presses = String(Number(el.dataset.presses) + 1));
      caption.append(button);
    }
  });
  return () => slider.evaluate(el => Number(el.dataset.presses));
}

async function pauseTravel(track: Locator) {
  await track.evaluate(async el => {
    for (const animation of el.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = Number(animation.effect!.getTiming().duration) * .3;
    }
    await new Promise(requestAnimationFrame);
  });
}

async function captureCopy(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value: string) => { document.body.dataset.copied = value; } }
    });
  });
}

test('component index groups stay open, match Explore and keep search visible', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url + '#Preview');
  const index = page.locator('.index');
  const groups = index.locator('section.index-group');
  const search = index.getByRole('searchbox');
  const overview = index.getByRole('link', { name: 'Overview' });
  const desktop = await groups.evaluateAll(sections => sections.map(section => ({
    label: section.querySelector('h2')!.firstChild!.textContent!.trim(),
    names: Array.from(section.querySelectorAll('a'), link => link.textContent!.trim())
  })));
  expect(desktop.map(item => item.label)).toEqual([
    'Inputs & actions', 'Navigation', 'Content & layout', 'Feedback & overlays'
  ]);
  await expect(overview).toHaveAttribute('href', '#Components');
  await expect(index.locator('.ob-side[data-collapsed=false]')).toHaveCount(5);
  await expect(index.getByRole('button')).toHaveCount(0);
  await expect(index.locator('[hidden]')).toHaveCount(0);
  for (const { names } of desktop) expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')));
  await expect(index.getByRole('link', { name: 'Preview' })).toBeInViewport();
  await expect(index.getByRole('link', { name: 'TextField' })).toBeVisible();
  await expect(index.getByRole('link', { name: 'Preview' })).toBeVisible();
  const start = await search.boundingBox();
  await index.locator('.index-groups').evaluate(el => el.scrollTop = el.scrollHeight);
  expect(await search.boundingBox()).toEqual(start);
  await search.fill('a');
  await expect(overview).toHaveCount(0);
  await expect(index.getByRole('link').first()).toBeInViewport();
  await expect(search).toBeFocused();
  const count = index.getByRole('status');
  const clear = index.getByRole('button', { name: 'Clear search' });
  const resting = (await count.boundingBox())!;
  await clear.hover();
  expect(await count.boundingBox()).toEqual(resting);
  expect((await clear.boundingBox())!.x - resting.x - resting.width).toBeGreaterThanOrEqual(8);
  await search.press('Tab');
  await expectInlineFocus(clear);
  await clear.press('Enter');
  await expect(search).toBeFocused();
  await search.fill('selectable');
  await expect(index.getByRole('link')).toHaveText(['SelectableCard', 'SelectableRow']);
  await expect(index.locator('.index-count')).toHaveText('2');
  await search.fill('not a component');
  await index.getByRole('button', { name: 'Clear search' }).click();
  await expect(search).toBeFocused();
  await expect(index.getByRole('heading', { level: 2 })).toHaveCount(4);
  await chooseComponent(page, 'TextField');
  await expect(entry(page, 'TextField')).toBeFocused();
  await page.goBack();
  await expect(index.locator('a[aria-current=page]')).toHaveText('Preview');
  await expect(index.locator('a[aria-current=page]')).toBeInViewport();
  await page.goForward();
  await expect(entry(page, 'TextField')).toBeFocused();
  await expect(index.locator('a[aria-current=page]')).toHaveText('TextField');
  await expect(index.locator('a[aria-current=page]')).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 844 });
  const explore = page.getByRole('combobox', { name: 'Explore' });
  await expect(explore).toBeVisible();
  await expect(explore.locator('option')).toHaveText(['Overview', ...desktop.flatMap(group => group.names)]);
  expect(await explore.locator('optgroup').evaluateAll(options => options.map(group => ({
    label: group.getAttribute('label'),
    names: Array.from(group.querySelectorAll('option'), option => option.textContent!.trim())
  })))).toEqual(desktop);
});

test('desktop index fills the remaining viewport below the sticky header while scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url);
  const index = page.locator('.index');
  const search = index.getByRole('searchbox');
  for (const scroll of [0, 500, 0]) {
    await page.evaluate(scroll => window.scrollTo(0, scroll), scroll);
    await expect.poll(async () => Math.round((await index.boundingBox())!.y + (await index.boundingBox())!.height)).toBe(890);
    const searchBox = await search.boundingBox();
    await index.locator('.index-groups').evaluate(el => el.scrollTop = el.scrollHeight);
    await expect(index.getByRole('link').last()).toBeInViewport();
    expect(await search.boundingBox()).toEqual(searchBox);
    const box = (await index.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(10);
    expect(box.height).toBeCloseTo(900 - box.y - 10, 0);
  }
});

test('fresh guide opens the component overview, keeps component links and falls back to it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url);
  await expect(page.locator('h1')).toHaveText('Components');
  await expect(page.locator('.guide-entry')).toHaveCount(0);
  const cards = page.locator('main .overview-cards a');
  await expect(cards).toHaveCount(48);
  await expect(cards.first()).toHaveAttribute('href', '#ActionMenu');
  await expect(page.locator('main .overview-group h2')).toHaveCount(4);
  await expect(page.locator('.index a')).toHaveCount(49);
  await expect(page.locator('.index a:visible')).toHaveCount(49);
  await expect(page.locator('.index a[aria-current=page]')).toHaveAttribute('href', '#Components');
  const nav = page.getByRole('navigation', { name: 'Reference sections' });
  await expect(nav).toHaveClass('ob-links');
  for (const name of ['Button', 'TooltipGroup', 'Foundations', 'unknown-destination']) {
    await page.evaluate(name => location.hash = name, name);
    const destination = name === 'unknown-destination' ? 'Components' : name;
    if (destination === 'Components') await expect(page.locator('h1')).toHaveText('Components');
    else await expectAtTop(page, destination);
    await expect(nav.locator('[aria-current=page]')).toHaveText(name === 'Foundations' ? 'Foundations' : 'Components');
    await expect(page.locator('.index a[aria-current=page]')).toHaveAttribute('href', `#${destination}`);
  }
});

test('overview cards open each entry and headings show focus only after keyboard input', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url + '#Patterns');
  const heading = page.locator('h1#Patterns');
  const cards = page.locator('main .overview-cards a');
  await expect(cards).toHaveCount(8);
  await expect(cards.first()).toContainText('Removing an item');
  await expect(cards.first()).toContainText('Undo or confirm');
  await expect(page.locator('.index a[aria-current=page]')).toHaveText('Overview');
  // Chromium focuses a focusable fragment target on load; that alone shouldn't draw a ring.
  await expect(heading).toBeFocused();
  await expect(heading).toHaveCSS('outline-style', 'none');
  const undo = entry(page, 'Patterns/undo');
  await cards.first().click();
  await expectAtTop(page, 'Patterns/undo');
  await expect(undo).toBeFocused();
  await expect(undo.locator('.entry-title')).toHaveCSS('outline-style', 'none');
  await page.goBack();
  await expect(heading).toBeFocused();
  await expect(heading).toHaveCSS('outline-style', 'none');
  await cards.first().focus();
  await page.keyboard.press('Enter');
  await expectAtTop(page, 'Patterns/undo');
  await expect(undo).toBeFocused();
  await expect(undo.locator('.entry-title')).toHaveCSS('outline-style', 'solid');
});

test.describe('local guide preview', () => {
  test.use({ offline: false, reducedMotion: 'reduce' });

  test('the address bar, standalone link and guide share one history across sections', async ({ page }) => {
    const { createServer } = await import('vite');
    const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } });
    try {
      await server.listen();
      const preview = `${server.resolvedUrls!.local[0]}reference/local-preview/`;
      const guide = page.frameLocator('iframe[title="Obando UI guide"]');
      const standalone = page.getByRole('link', { name: 'Open standalone guide' });
      async function at(hash: string) {
        await expect(page).toHaveURL(preview + hash);
        await expect(guide.locator('.index a[aria-current=page]')).toHaveAttribute('href', hash);
        await expect(standalone).toHaveAttribute('href', `/guide.html${hash}`);
      }
      await page.goto(`${preview}#Patterns/states`);
      await at('#Patterns/states');
      await guide.getByRole('link', { name: 'SearchField', exact: true }).click();
      await at('#SearchField');
      await guide.locator('.index a[href="#ComparisonTable"]').click();
      await at('#ComparisonTable');
      await page.goBack();
      await at('#SearchField');
      await page.goBack();
      await at('#Patterns/states');
      await page.goForward();
      await at('#SearchField');
      await page.reload();
      await at('#SearchField');
      const search = guide.getByRole('searchbox', { name: 'Search books' });
      await search.fill('Garden');
      await page.getByRole('button', { name: 'Mobile', exact: true }).click();
      await expect(search).toHaveValue('Garden');
      await guide.getByRole('combobox', { name: 'Explore' }).selectOption('FilterBar');
      await at('#FilterBar');
      await page.evaluate(() => location.hash = 'foundation-form');
      await at('#foundation-form');
      await guide.locator('#foundation-colors').evaluate(el => el.scrollIntoView());
      await at('#foundation-colors');
      await page.goBack();
      await at('#FilterBar');
    } finally {
      await server.close();
    }
  });
});

test('the end cue follows the full example, navigates by keyboard and stops at the last entry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 740 });
  for (const [start, next, label, last] of [
    ['Button', 'Checkbox', 'Checkbox', 'TooltipGroup'],
    ['Patterns/undo', 'Patterns/recovery', 'Recovering from a failure', 'Patterns/states']
  ]) {
    await page.goto(`${url}#${start}`);
    const article = entry(page, start);
    const cue = article.locator('.guide-next');
    await expect(cue).toContainText('Scroll again to continue');
    await expect(cue).toContainText(await article.locator('.guide-paging > span').innerText());
    const source = (await article.locator('.source').boundingBox())!;
    expect((await cue.boundingBox())!.y).toBeGreaterThanOrEqual(source.y + source.height);
    await cue.getByRole('button', { name: `Next: ${label}`, exact: true }).press('Enter');
    await expect(page).toHaveURL(`${url}#${next}`);
    await expect(entry(page, next)).toBeFocused();
    await expectAtTop(page, next);
    await page.goBack();
    await expect(entry(page, start)).toBeFocused();
    await page.goto(`${url}#${last}`);
    await expect(entry(page, last)).toBeVisible();
    await expect(page.locator('.guide-next')).toHaveCount(0);
  }
  await page.goto(`${url}#Foundations`);
  await expect(page.locator('h1')).toHaveText('Foundations');
  await expect(page.locator('.guide-next')).toHaveCount(0);
});

test('sidebar jumps mount only the destination and outgoing example, then start fresh on return', async ({ page }) => {
  await pauseGuide(page, 'Button');
  const button = entry(page, 'Button');
  const field = entry(page, 'TextField');
  await button.getByRole('button', { name: 'Add one' }).press('Enter');
  await expect(button.locator('.play')).toContainText('Count: 1');
  await button.getByRole('button', { name: 'Hide code' }).press('Enter');
  await page.locator('.index a[href="#TextField"]').press('Enter');
  await page.clock.runFor(96);
  await expect(page.locator('.guide-entry')).toHaveCount(2);
  await button.evaluate(el => el.focus({ preventScroll: true }));
  await expect(field).toBeFocused();
  expect((await button.boundingBox())!.y).toBeLessThan(0);
  await page.clock.runFor(1200);
  await expectAtTop(page, 'TextField');
  await expect(button).toHaveCount(0);
  await expect(field).toBeFocused();
  const input = field.getByRole('textbox', { name: 'Display name' });
  await input.fill('Test name');
  await page.goBack();
  await expect(page.locator('.index a[aria-current=page]')).toHaveText('Button');
  await page.clock.runFor(1200);
  await expect(page).toHaveURL(url + '#Button');
  await expectAtTop(page, 'Button');
  await expect(button.locator('.play')).toContainText('Count: 0');
  await expect(button.locator('.source pre')).toBeVisible();
  await expect(field).toHaveCount(0);
  await page.goForward();
  await expect(field).toBeFocused();
  await page.clock.runFor(1200);
  await expect(input).toHaveValue('');
});

test('complete pages stay separated through an upward jump and early scrolling cannot expose a second toolbar', async ({ page }) => {
  await page.setViewportSize({ width: 1604, height: 865 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await pauseGuide(page, 'Button');
  const menu = entry(page, 'ActionMenu');
  const button = entry(page, 'Button');
  await page.locator('.index a[href="#ActionMenu"]').press('Enter');
  await page.clock.runFor(96);
  const incoming = (await menu.boundingBox())!;
  const seam = incoming.y + incoming.height;
  expect(incoming.y).toBeLessThan(0);
  expect(seam).toBeGreaterThan(0);
  expect(seam).toBeLessThan(865);
  expect((await button.boundingBox())!.y - seam).toBeCloseTo(32, 0);
  await expect(menu.locator('.source pre')).toBeInViewport();
  await page.clock.runFor(416);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(menu.locator('.source pre')).toBeInViewport();
  await expect(button.locator('.live .strip')).not.toBeInViewport();
  await page.clock.runFor(1200);
  await expect(button).toHaveCount(0);
  await expect(page.locator('.live .strip')).toHaveCount(1);
});

test('a margin drag follows the pointer through release and re-grab without losing the code position', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await pauseGuide(page, 'TextField');
  const field = entry(page, 'TextField');
  const next = entry(page, 'UndoAction');
  const end = () => field.locator('.source').evaluate(el => el.getBoundingClientRect().bottom);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const bottom = await end();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await page.mouse.move(1270, 710);
  await page.mouse.down();
  await page.mouse.move(1270, 540);
  expect(await end()).toBeCloseTo(bottom - 170, 0);
  await expect(next.locator('.entry-title')).toBeInViewport();
  await page.mouse.up();
  expect(await end()).toBeCloseTo(bottom - 170, 0);
  await page.clock.runFor(64);
  const moving = await end();
  expect(moving).toBeLessThan(bottom - 170);
  await page.mouse.down();
  await page.mouse.move(1270, 548);
  expect(await end()).toBeCloseTo(moving + 8, 0);
  await page.mouse.move(1270, 700);
  await page.mouse.up();
  await page.clock.runFor(1200);
  await expectAtTop(page, 'TextField');
  await expect(page).toHaveURL(url + '#TextField');
  await expect(next).toHaveCount(0);
  await page.mouse.move(1270, 300);
  await page.mouse.down();
  await page.mouse.move(1270, 500);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await page.clock.runFor(1200);
  await expectAtTop(page, 'TextField');
  await expect(page.locator('.guide-entry')).toHaveCount(1);
});

test('reversing a drag cannot page through the opposite document edge', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url + '#TextField');
  const bottom = await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo(0, document.documentElement.scrollHeight);
    return scrollY;
  });
  expect(bottom).toBeGreaterThan(0);
  await page.mouse.move(1270, 550);
  await page.mouse.down();
  await page.mouse.move(1270, 440);
  await page.mouse.move(1270, 700);
  await page.mouse.up();
  await expect(page).toHaveURL(url + '#TextField');
  expect(await page.evaluate(() => scrollY)).toBe(bottom);
  await page.mouse.down();
  await page.mouse.move(1270, 450);
  await page.mouse.up();
  await expect(page).toHaveURL(url + '#UndoAction');
});

test('a new wheel gesture on a page margin advances once at the document boundary', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.goto(url + '#TextField');
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await page.mouse.move(1270, 540);
  await page.mouse.wheel(0, 120);
  await page.mouse.wheel(0, 180);
  await page.mouse.wheel(0, 60);
  await expect(page).toHaveURL(url + '#UndoAction');
  await expect(page.locator('.guide-entry')).toHaveCount(1);
  await expectAtTop(page, 'UndoAction');
  await page.mouse.wheel(0, -120);
  await expect(page).toHaveURL(url + '#TextField');
  await expectAtTop(page, 'TextField');
});

test.describe('touch paging', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('reading the end of the source does not page until the next swipe', async ({ page }) => {
    await page.goto(url + '#TextField');
    const touch = await touchInput(page);
    const swipe = async (from: number, to: number) => {
      await touch('touchStart', { x: 157, y: from });
      for (let i = 1; i <= 8; i++) {
        await touch('touchMove', { x: 157, y: from + (to - from) * i / 8 });
      }
      await touch('touchEnd');
    };
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo(0, document.documentElement.scrollHeight - innerHeight - 160);
    });
    await expect(entry(page, 'TextField').locator('.source pre')).toBeInViewport();
    const reachedEnd = page.evaluate(() => new Promise<void>(resolve => {
      window.addEventListener('scrollend', function check() {
        if (scrollY + innerHeight < document.documentElement.scrollHeight - 1) return;
        window.removeEventListener('scrollend', check);
        resolve();
      });
    }));
    await swipe(735, 475);
    await reachedEnd;
    await expect(page).toHaveURL(url + '#TextField');
    await swipe(735, 475);
    await expect(page).toHaveURL(url + '#UndoAction');
    await expect(page.locator('.guide-entry')).toHaveCount(1);
    await expectAtTop(page, 'UndoAction');
    await swipe(227, 476);
    await expect(page).toHaveURL(url + '#TextField');
    await expectAtTop(page, 'TextField');
  });
});

test.describe('tablet touch', () => {
  test.use({ viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true });

  test('a fresh swipe at the end of an example pages to the next one', async ({ page }) => {
    await page.goto(url + '#TextField');
    await page.evaluate(() => document.fonts.ready);
    const x = await entry(page, 'TextField').evaluate(el => {
      const { left, width } = el.getBoundingClientRect();
      return Math.round(left + width / 2);
    });
    await page.evaluate(() => new Promise<void>(resolve => {
      const done = () => scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
      if (done()) return resolve();
      window.addEventListener('scrollend', function check() {
        if (!done()) return;
        window.removeEventListener('scrollend', check);
        resolve();
      });
      window.scrollTo(0, document.documentElement.scrollHeight);
    }));
    await touchSwipe(page, { x, y: 870 }, { x, y: 560 });
    await expect(page).toHaveURL(url + '#UndoAction');
    await expectAtTop(page, 'UndoAction');
  });

  test('carousels page in both directions and a vertical swipe keeps the guide in place', async ({ page }) => {
    await page.goto(url + '#Carousel');
    const carousel = entry(page, 'Carousel').locator('.example');
    const active = carousel.getByRole('group', { name: 'Featured books', exact: true }).getByRole('button', { pressed: true });
    let box = (await carousel.getByRole('group', { name: 'Featured books slides' }).boundingBox())!;
    await touchSwipe(page, { x: box.x + box.width * .8, y: box.y + box.height / 2 }, { x: box.x + box.width * .2, y: box.y + box.height / 2 });
    await expect(active).toHaveAccessibleName(/Treasure Island/);

    await page.goto(url + '#GestureCarousel');
    const demo = entry(page, 'GestureCarousel').locator('.example');
    await demo.getByRole('switch', { name: 'Vertical slides' }).tap();
    const slider = demo.getByRole('slider', { name: 'Featured books' });
    await slider.scrollIntoViewIfNeeded();
    box = (await slider.boundingBox())!;
    const x = box.x + box.width / 2;
    await touchSwipe(page, { x, y: box.y + box.height * .85 }, { x, y: box.y + box.height * .15 });
    await expect(demo.getByRole('status')).toHaveText('2 / 3');
    await expect(page).toHaveURL(url + '#GestureCarousel');
  });

  test('the reorder grip drags a row to the end', async ({ page }) => {
    await page.goto(url + '#ReorderableList');
    const list = entry(page, 'ReorderableList').getByRole('list', { name: 'Reading order' });
    const rows = list.getByRole('listitem');
    const box = (await list.getByRole('button', { name: 'Move The Secret Garden', exact: true }).boundingBox())!;
    const target = (await rows.last().boundingBox())!;
    const x = box.x + box.width / 2;
    await touchSwipe(page, { x, y: box.y + box.height / 2 }, { x, y: target.y + target.height / 2 });
    await expect(rows.last()).toContainText('The Secret Garden');
  });
});

test('keyboard paging keeps moving on a rapid retarget and stops immediately for reduced motion', async ({ page }) => {
  await pauseGuide(page, 'TextField');
  const carousel = page.getByRole('group', { name: 'Components', exact: true });
  const top = () => entry(page, 'TextField').evaluate(el => el.getBoundingClientRect().top);
  await carousel.press('ArrowDown');
  await page.clock.runFor(64);
  const previous = await top();
  await page.clock.runFor(16);
  const current = await top();
  expect(current).toBeLessThan(previous);
  await carousel.press('ArrowDown');
  expect(await top()).toBeCloseTo(current, 0);
  await page.clock.runFor(16);
  expect(current - await top()).toBeGreaterThan((previous - current) * 0.75);
  await expect(page).toHaveURL(url + '#BottomNav');
  await expect(page.locator('.guide-entry')).toHaveCount(2);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.guide-entry')).toHaveCount(1);
  await expectAtTop(page, 'BottomNav');
  await expect(carousel).toBeFocused();
  await carousel.press('Home');
  await expectAtTop(page, 'ActionMenu');
  await expect(page.getByRole('button', { name: 'Previous component' })).toBeDisabled();
  await carousel.press('End');
  await expectAtTop(page, 'TooltipGroup');
  await expect(page.getByRole('button', { name: 'Next component' })).toBeDisabled();
});

test('changing preview size mid-transition lands on the chosen pattern rather than a blank page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await pauseGuide(page, 'Patterns/states');
  await page.getByRole('combobox', { name: 'Pattern' }).selectOption('Patterns/navigation');
  await page.clock.runFor(48);
  const gap = await page.locator('.guide-entry').evaluateAll(([first, second]) =>
    second.getBoundingClientRect().top - first.getBoundingClientRect().bottom);
  expect(gap).toBeCloseTo(18, 0);
  await page.setViewportSize({ width: 1280, height: 2196 });
  await page.clock.runFor(16);
  await expect(page.locator('.guide-entry')).toHaveCount(1);
  await expectAtTop(page, 'Patterns/navigation');
  await expect(page.locator('.index a[aria-current=page]')).toHaveText('Moving between sections');
});

test('Momentum off and system reduced motion skip sidebar travel', async ({ page }) => {
  await page.goto(url + '#Button');
  await entry(page, 'Button').getByRole('switch', { name: 'Momentum' }).uncheck();
  for (const name of ['TooltipGroup', 'Checkbox']) {
    if (name === 'Checkbox') {
      const motion = entry(page, 'TooltipGroup').getByRole('switch', { name: 'Momentum' });
      await motion.check();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(motion).toBeDisabled();
    }
    const distance = await page.locator(`.index a[href="#${name}"]`).evaluate(async (link: HTMLAnchorElement) => {
      link.click();
      await new Promise(requestAnimationFrame);
      const target = document.getElementById(link.hash.slice(1))!;
      return target.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    });
    expect(Math.abs(distance)).toBeLessThanOrEqual(1);
    await expect(entry(page, name)).toBeFocused();
  }
});

test('Foundation topics support direct links, same-row jumps and Back without resetting the form', async ({ page }) => {
  await page.goto(url + '#foundation-form');
  const topics = page.getByRole('navigation', { name: 'Foundation topics' });
  await expectAtTop(page, 'foundation-form');
  await expect(topics.locator('[aria-current=page]')).toHaveText('Foundations in use');
  await expect(page.getByRole('searchbox', { name: 'Find a component' })).toHaveCount(0);
  const name = page.getByRole('textbox', { name: 'Name', exact: true });
  await name.fill('Reading room');
  await topics.getByRole('link', { name: 'Typography' }).click();
  await expectAtTop(page, 'foundation-type');
  await topics.getByRole('link', { name: 'Spacing' }).click();
  await expect(page.getByRole('heading', { name: 'Spacing' })).toBeFocused();
  await expect(topics.locator('[aria-current=page]')).toHaveText('Spacing');
  await page.goBack();
  await expect(topics.locator('[aria-current=page]')).toHaveText('Typography');
  await page.setViewportSize({ width: 375, height: 812 });
  const picker = page.getByRole('combobox', { name: 'Topic' });
  await expect(picker).toHaveValue('foundation-type');
  await picker.selectOption('foundation-form');
  await expectAtTop(page, 'foundation-form');
  await expect(name).toHaveValue('Reading room');
});

test('search preserves old category aliases and reveals destinations excluded by the query', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url);
  const index = page.locator('.index');
  const search = index.getByRole('searchbox');
  const entries = [
    ['Actions', ['ActionMenu', 'Button', 'IconButton', 'UndoAction']],
    ['Forms', ['Checkbox', 'Combobox', 'FilterBar', 'RadioGroup', 'SearchField', 'Select', 'Slider', 'Switch', 'TextField', 'Textarea']],
    ['Data display', ['Accordion', 'Carousel', 'ComparisonTable', 'DescriptionList', 'GestureCarousel', 'List', 'ReorderableList', 'SelectableCard', 'SelectableRow', 'Table']],
    ['Utilities', ['Preview']],
    ['Feedback', ['Badge', 'FeedbackCaption', 'Meter', 'Notice', 'Progress', 'RecoveryAction', 'Skeleton']],
    ['Overlays', ['Dialog', 'Drawer', 'Dropdown', 'InPlace', 'Tooltip', 'TooltipGroup']]
  ] as const;
  for (const [query, names] of entries) {
    await search.fill(query);
    await expect(index.getByRole('link')).toHaveText([...names].sort((a, b) => a.localeCompare(b, 'en')));
    await expect(index.locator('[hidden]')).toHaveCount(0);
  }
  await search.fill('Inputs & actions');
  await expect(index.getByRole('link')).toHaveCount(14);
  await search.fill('Utilities');
  await page.evaluate(() => location.hash = 'Tooltip');
  await expect(search).toHaveValue('');
  await expect(index.locator('a[aria-current=page]')).toHaveText('Tooltip');
  await expect(index.locator('a[aria-current=page]')).toBeInViewport();
  await expect(entry(page, 'Tooltip')).toBeFocused();
});

test('Foundations shows token specimens before the form and keeps its live controls', async ({ page }) => {
  await page.goto(url + '#Foundations');
  const main = page.locator('main');
  expect(await main.locator('h2').allTextContents()).toEqual([
    'Semantic color', 'Typography', 'Spacing', 'Surfaces & depth', 'Foundations in use',
    'Feedback', 'Unavailable options', 'Motion timing', 'Depth & blur', 'Animated meter'
  ]);
  await expect(main.locator('.color-specimens > div')).toHaveCount(10);
  await expect(main.locator('.spacing-specimens > div')).toHaveCount(7);
  for (const dark of [false, true]) {
    await page.getByRole('switch', { name: 'Dark mode' }).setChecked(dark);
    expect(await main.locator('.color-chip').evaluateAll(chips => chips.every(chip => {
      const token = chip.parentElement!.nextElementSibling!.textContent!;
      const probe = document.createElement('span');
      probe.style.background = `var(${token})`;
      chip.append(probe);
      const same = getComputedStyle(chip).backgroundColor === getComputedStyle(probe).backgroundColor;
      probe.remove();
      return same;
    }))).toBe(true);
  }
  await main.getByRole('button', { name: 'Try submit' }).click();
  await expect(main.getByLabel('Name', { exact: true })).toBeFocused();
  await main.getByLabel('Name', { exact: true }).fill('Sketch');
  await expect(main.locator('.swatch strong')).toHaveText('Sketch');
  await main.getByRole('button', { name: 'Try submit' }).click();
  await expect(main.getByRole('status').first()).toHaveText('Valid input. Nothing was sent.');
  await main.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(main.locator('.swatch strong')).toHaveText('Untitled entry');
  const licenses = main.getByRole('button', { name: 'Font licenses' });
  await licenses.press('Enter');
  await expect(main.getByRole('region', { name: 'Font licenses' })).toContainText('Outfit');
  await licenses.press('Space');
  await expect(licenses).toHaveAttribute('aria-expanded', 'false');
});

test('Patterns use their own index and link back to the components behind each example', async ({ page }) => {
  await captureCopy(page);
  await page.goto(url + '#Button');
  const sections = page.getByRole('navigation', { name: 'Reference sections' });
  const patterns = page.getByRole('navigation', { name: 'Interaction patterns' });
  const search = page.getByRole('searchbox', { name: 'Find a component' });
  await search.fill('select');
  await entry(page, 'Button').getByRole('switch', { name: 'Momentum' }).uncheck();
  await sections.getByRole('link', { name: 'Patterns' }).press('Enter');
  await expect(page.locator('h1')).toHaveText('Patterns');
  await expect(patterns.getByRole('link')).toHaveCount(9);
  await expect(page.locator('main .overview-cards a')).toHaveCount(8);
  await expect(search).toHaveCount(0);
  await patterns.getByRole('link', { name: 'Removing an item' }).click();
  await expect(page.locator('.guide-entry')).toHaveCount(1);
  const live = entry(page, 'Patterns/undo');
  const approach = live.getByRole('group', { name: 'Approach' });
  await expect(approach.getByRole('button')).toHaveCount(2);
  await expect(approach.getByRole('button', { name: /^Offer undo/ })).toHaveAttribute('aria-pressed', 'true');
  await live.getByRole('button', { name: 'Remove from list' }).click();
  await expect(live.getByRole('timer')).toBeVisible();
  await live.getByRole('button', { name: 'Reset' }).click();
  await expect(live.getByRole('listitem')).toHaveCount(3);
  await expect(live.getByRole('timer')).toHaveCount(0);
  await approach.getByRole('button', { name: /^Confirm first/ }).click();
  await expect(approach.getByRole('button', { name: /^Confirm first/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(approach.getByRole('button', { name: /^Offer undo/ })).toHaveAttribute('aria-pressed', 'false');
  await expect(live.locator('.example')).toContainText('Review the removal before it takes effect.');

  for (const [id, filename] of [
    ['Patterns/undo', 'patterns/UndoOrConfirm'], ['Patterns/recovery', 'patterns/RetryOrCheck'],
    ['Patterns/editing', 'patterns/EditInPlaceOrDialog'], ['Patterns/menus', 'patterns/MenuOrDropdown'],
    ['Patterns/navigation', 'patterns/ResponsiveNavigation'], ['Patterns/list-detail', 'patterns/ResponsiveListDetail'],
    ['Patterns/validation', 'patterns/ValidationTiming'],
    ['Patterns/states', 'patterns/ListStates']
  ]) {
    const article = entry(page, id);
    const link = patterns.locator(`[href="#${id}"]`);
    await link.click();
    await expectAtTop(page, id);
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(article.locator('.entry-title')).toHaveText(await link.innerText());
    await expect(sections.locator('[aria-current=page]')).toHaveText('Patterns');
    await expect(article.getByRole('switch', { name: 'Momentum' })).not.toBeChecked();
    await article.getByRole('button', { name: 'Copy code' }).click();
    const source = readFileSync(resolve('reference', `${filename}.svelte`), 'utf8').trim();
    await expect(article.locator('.feedback')).toHaveText('Copied');
    expect((await page.locator('body').getAttribute('data-copied'))?.replaceAll('\r\n', '\n')).toBe(source.replaceAll('\r\n', '\n'));
    await expect(article.locator('.source pre')).toBeVisible();
  }
  await patterns.getByRole('link', { name: 'Editing a setting' }).click();
  const builtWith = entry(page, 'Patterns/editing').getByRole('group', { name: 'Related components' });
  await expect(builtWith.getByRole('link', { name: 'Dialog', exact: true })).toHaveClass(/\bob-link\b/);
  await builtWith.getByRole('link', { name: 'Dialog', exact: true }).click();
  await expectAtTop(page, 'Dialog');
  await expect(search).toHaveValue('');
  await expect(entry(page, 'Dialog').locator('.pattern-related')).toHaveCount(0);
  await page.goBack();
  await expectAtTop(page, 'Patterns/editing');
});

test('mobile pattern deep links show both choices and keep the example usable', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.goto(`${url}#Patterns/recovery`);
  const patterns = page.getByRole('combobox', { name: 'Pattern' });
  await expect(patterns).toHaveValue('Patterns/recovery');
  await expect(patterns.locator('option')).toHaveCount(9);
  await expect(page.getByRole('combobox', { name: 'Explore' })).toHaveCount(0);
  const recovery = entry(page, 'Patterns/recovery');
  const approach = recovery.getByRole('group', { name: 'Approach' }).getByRole('button');
  await expect(approach).toHaveCount(2);
  await expect(approach.first()).toContainText('Retry');
  await expect(approach.last()).toContainText('Check status');
  await recovery.getByRole('button', { name: 'Place hold' }).press('Enter');
  await page.clock.fastForward(1600);
  await recovery.getByRole('button', { name: 'Retry', exact: true }).press('Enter');
  await page.clock.fastForward(1600);
  await expect(recovery.locator('.example')).toContainText('Hold attempts: 2');
  await expect(recovery.locator('.example')).toContainText('The library confirmed your hold');
  // A lost reply starts a new request that must be checked rather than sent again.
  await approach.last().click();
  await expect(recovery.locator('.example')).toContainText('Hold attempts: 0');
  await recovery.getByRole('button', { name: 'Place hold' }).press('Enter');
  await page.clock.fastForward(1600);
  await expect(recovery.locator('.example')).toContainText('No reply received');
  await expect(recovery.locator('.example')).toContainText('Hold attempts: 1');
  await patterns.selectOption('Patterns/editing');
  await expect(page).toHaveURL(`${url}#Patterns/editing`);
  await expectAtTop(page, 'Patterns/editing');
  await entry(page, 'Patterns/editing').getByRole('button', { name: /^Open a dialog/ }).click();
  await page.getByRole('button', { name: 'Edit reminder' }).press('Enter');
  await page.getByRole('radio', { name: '3 days before' }).check();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(entry(page, 'Patterns/editing').locator('.example')).toContainText('Reminder: 3 days before');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('sorting runs immediately while dropdown changes wait for Apply', async ({ page }) => {
  await page.goto(url + '#Patterns/menus');
  const demo = entry(page, 'Patterns/menus').locator('.example');
  const books = demo.getByRole('listitem');
  const filters = demo.getByRole('button', { name: 'Filters' });
  await demo.getByRole('button', { name: 'Sort by' }).press('Enter');
  await demo.getByRole('button', { name: 'Alphabetical' }).press('Enter');
  await expect(books.first()).toContainText('Little Women');
  await expect(demo.getByRole('button', { name: 'Filters' })).toHaveCount(0);
  await entry(page, 'Patterns/menus').getByRole('button', { name: /^Dropdown/ }).click();
  await expect(demo.getByRole('button', { name: 'Sort by' })).toHaveCount(0);
  await filters.click();
  const available = demo.getByRole('checkbox', { name: 'Available' });
  await available.check();
  await expect(books).toHaveCount(3);
  await page.keyboard.press('Escape');
  await filters.click();
  await expect(available).not.toBeChecked();
  await available.check();
  await demo.getByRole('checkbox', { name: 'Favorites' }).check();
  await demo.getByRole('button', { name: 'Apply' }).click();
  await expect(books).toHaveCount(1);
  await expect(books).toContainText('Little Women');
});

test('the sidebar and drawer share the destination and search through a resize', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto(url + '#Patterns/navigation');
  const demo = entry(page, 'Patterns/navigation').locator('.example');
  const favorites = demo.getByRole('link', { name: 'Favorites' });
  const query = demo.getByRole('searchbox');
  await favorites.click();
  await query.fill('Garden');
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = demo.getByRole('button', { name: 'Menu' });
  await menu.click();
  await expect(favorites).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await menu.click();
  // Menu is below the fold on a phone, so the click scrolled the page. Start the resize from the top.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.setViewportSize({ width: 1280, height: 850 });
  await expect(menu).toHaveCount(0);
  await expect(favorites).toHaveAttribute('aria-current', 'page');
  await expect(query).toHaveValue('Garden');
  await expect(demo.getByRole('listitem')).toHaveCount(1);
  await expectAtTop(page, 'Patterns/navigation');
  await entry(page, 'Patterns/navigation').getByRole('button', { name: /^Drawer/ }).click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 375, height: 812 });
  await expectAtTop(page, 'Patterns/navigation');
  await expect(page).toHaveURL(url + '#Patterns/navigation');
});

test('list and detail preserves selection and keyboard focus across layouts', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url + '#Patterns/list-detail');
  const guide = entry(page, 'Patterns/list-detail');
  const demo = guide.locator('.example');
  const first = demo.getByRole('button', { name: /Field notes from the northern coast/ });
  const second = demo.getByRole('button', { name: /Community garden planting plan/ });
  const detail = demo.getByRole('region', { name: 'Community garden planting plan' }).first();

  await expect(demo.getByRole('heading', { name: 'Choose a record' })).toBeVisible();
  const longRow = demo.getByRole('button', { name: /Archive migration: decisions and open questions/ });
  const title = await longRow.locator('.record-title').boundingBox();
  const subtitle = await longRow.locator('.record-subtitle').boundingBox();
  const indicator = await longRow.locator('.ob-indicator').boundingBox();
  expect(title).not.toBeNull();
  expect(subtitle).not.toBeNull();
  expect(indicator).not.toBeNull();
  expect(title!.y + title!.height).toBeLessThanOrEqual(subtitle!.y);
  expect(indicator!.x + indicator!.width).toBeLessThanOrEqual(title!.x);
  await first.focus();
  await page.keyboard.press('ArrowDown');
  await expect(second).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await expect(detail).toBeVisible();
  await guide.getByRole('group', { name: 'Detail' }).getByRole('button', { name: /^Full details/ }).click();
  await expect(detail).toContainText('A shared tool shelf');
  await expect(second).toHaveAttribute('aria-pressed', 'true');

  await second.focus();
  await page.setViewportSize({ width: 375, height: 812 });
  const heading = demo.getByRole('heading', { name: 'Community garden planting plan' });
  await expect(heading).toBeVisible();
  await expect(heading).toBeFocused();
  await expect(second).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(second).toBeVisible();
  await expect(second).toBeFocused();
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await second.press('Space');
  await expect(heading).toBeFocused();
  const back = demo.getByRole('button', { name: /Back to list/ });
  await back.click();
  await expect(second).toBeFocused();
  await second.press('Enter');
  await back.focus();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(second).toBeFocused();
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  await expect(detail).toContainText('A shared tool shelf');
  await second.press('Enter');
  await expect(demo.getByRole('heading', { name: 'Choose a record' })).toBeVisible();
  await expect(second).toHaveAttribute('aria-pressed', 'false');
  await expect(second).toBeFocused();
  await second.press('Enter');
  await guide.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(demo.getByRole('heading', { name: 'Choose a record' })).toBeVisible();
  await expect(second).toHaveAttribute('aria-pressed', 'false');
});

test('list and detail starts on the list at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.goto(url + '#Patterns/list-detail');
  const demo = entry(page, 'Patterns/list-detail').locator('.example');
  const first = demo.getByRole('button', { name: /Field notes from the northern coast/ });
  await expect(first).toBeVisible();
  await expect(demo.getByRole('button', { name: /Back to list/ })).toBeHidden();
  await entry(page, 'Patterns/list-detail').getByRole('group', { name: 'Detail' })
    .getByRole('button', { name: /^Full details/ }).click();
  await first.press('Enter');
  await expect(demo.getByRole('heading', { name: 'Field notes from the northern coast' })).toBeFocused();
  await expect(demo.getByText('The coast changes its shape with every tide.', { exact: false })).toBeVisible();
  expect(await demo.locator('.detail-panel').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await demo.getByRole('button', { name: /Back to list/ }).click();
  await expect(first).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('validation timing changes when errors appear without discarding input', async ({ page }) => {
  await page.goto(url + '#Patterns/validation');
  const form = entry(page, 'Patterns/validation').locator('form');
  const name = form.getByRole('textbox', { name: 'List name' });
  await expect(form.getByRole('alert')).toHaveCount(0);
  await name.fill('ab');
  await expect(name).toHaveAccessibleDescription('Use at least 3 characters.');
  await entry(page, 'Patterns/validation').getByRole('button', { name: /^On submit/ }).click();
  await expect(form.getByRole('alert')).toHaveCount(0);
  await form.getByRole('button', { name: 'Save list' }).click();
  await expect(name).toBeFocused();
  await expect(name).toHaveValue('ab');
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await name.fill('Next');
  await name.press('Enter');
  await expect(form.getByRole('alert')).toHaveCount(0);
  await expect(form.getByRole('status')).toContainText('Next');
});

test('touch presses the button face before activation and gives hover back to a mouse', async ({ page }) => {
  await page.goto(`${url}#Button`);
  const guide = entry(page, 'Button');
  const add = guide.getByRole('button', { name: 'Add one' });
  const reset = guide.getByRole('button', { name: 'Reset', exact: true });
  const count = guide.locator('.example').getByRole('status');
  const depth = () => add.evaluate(button => getComputedStyle(button, '::after').boxShadow);
  const faceX = () => add.evaluate(button => parseFloat(getComputedStyle(button, '::after').translate));
  const tint = () => reset.evaluate(button => getComputedStyle(button).backgroundColor);
  const resting = await depth();
  const neutral = await tint();
  // A touch on a hybrid device does not change its fine-pointer media query.
  const touch = await touchInput(page);
  async function hold(button: Locator, fraction = .5) {
    const box = (await button.boundingBox())!;
    await touch('touchStart', { x: box.x + box.width * fraction, y: box.y + box.height / 2 });
  }
  await hold(add, .15);
  await expect.poll(depth).toContain('inset');
  await expect.poll(faceX).toBeLessThan(-1);
  await expect(count).toHaveText('Count: 0');
  await touch('touchCancel');
  await expect.poll(depth).toBe(resting);
  await expect.poll(faceX).toBe(0);
  await expect(count).toHaveText('Count: 0');

  await hold(add);
  await touch('touchEnd');
  await expect(count).toHaveText('Count: 1');
  await expect.poll(depth).toBe(resting);
  await hold(reset);
  await expect.poll(tint).not.toBe(neutral);
  await touch('touchEnd');
  await expect(count).toHaveText('Count: 0');
  await expect.poll(tint).toBe(neutral);
  await reset.hover();
  await expect.poll(tint).not.toBe(neutral);
  await add.hover({ position: { x: 8, y: 12 } });
  await expect.poll(faceX).toBeLessThan(0);
  await page.mouse.down();
  await expect.poll(faceX).toBe(0);
  await page.mouse.up();
});

test('a touch tap on a selectable row leaves no hover tint on a hybrid device', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#SelectableRow`);
  const rows = entry(page, 'SelectableRow').locator('.example .ob-row');
  const row = rows.nth(await rows.evaluateAll(all => all.findIndex(el => el.getAttribute('aria-pressed') === 'false')));
  const border = () => row.evaluate(el => getComputedStyle(el).borderColor);
  const resting = await border();
  const touch = await touchInput(page);
  const box = (await row.boundingBox())!;
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  for (let i = 0; i < 2; i++) {
    await touch('touchStart', center);
    await touch('touchEnd');
  }
  await expect(row).toHaveAttribute('aria-pressed', 'false');
  // Chromium holds :active briefly after a tap; the hover rule only matches once it clears.
  await expect.poll(() => row.evaluate(el => el.matches(':active'))).toBe(false);
  await row.evaluate(() => new Promise(requestAnimationFrame));
  expect(await border()).toBe(resting);
  await row.hover();
  await expect.poll(border).not.toBe(resting);
});

test.describe('touch controls', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('cards press on touch contact and release when the browser cancels the touch', async ({ page }) => {
    for (const [component, role] of [['SelectableCard', 'button'], ['LinkCard', 'link']] as const) {
      await page.goto(`${url}#${component}`);
      const card = entry(page, component).locator('.example').getByRole(role, { name: /Little Women/ });
      await card.scrollIntoViewIfNeeded();
      const box = (await card.boundingBox())!;
      const scale = () => card.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el.firstElementChild!).transform).a);
      const touch = await touchInput(page);
      await touch('touchStart', { x: box.x + 24, y: box.y + 24 });
      await expect.poll(scale).toBeLessThan(1);
      await touch('touchCancel');
      await expect.poll(scale).toBe(1);
    }
    const card = entry(page, 'LinkCard').locator('.example').getByRole('link', { name: /Little Women/ });
    await card.tap();
    await expect(entry(page, 'LinkCard').getByText('Last opened: Little Women')).toBeVisible();
    await expect(card.locator('svg')).toHaveCSS('translate', 'none');
  });

  test('a real selection outlasts a touch, while an unselected icon returns to rest', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${url}#IconButton`);
    const demo = entry(page, 'IconButton').locator('.example');
    const bookmark = demo.getByRole('button', { name: 'Bookmark series' });
    await expect(bookmark).toHaveText('');
    const neutral = await bookmark.evaluate(button => getComputedStyle(button).backgroundColor);
    await bookmark.tap();
    await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
    await expect(bookmark).not.toHaveCSS('background-color', neutral);
    await demo.getByRole('switch', { name: 'Show action labels' }).tap();
    await expect(bookmark).toHaveText('Bookmark series');
    await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
    await page.setViewportSize({ width: 320, height: 844 });
    await expect(bookmark.locator('.label')).toBeVisible();
    const clearance = await bookmark.evaluate(button => {
      const text = document.createRange();
      text.selectNodeContents(button.querySelector('.label')!);
      const edge = button.getBoundingClientRect().right;
      return Math.min(...Array.from(text.getClientRects(), line => edge - line.right));
    });
    expect(clearance).toBeGreaterThanOrEqual(12);
    await bookmark.tap();
    await expect(bookmark).toHaveAttribute('aria-pressed', 'false');
    await expect(bookmark).toHaveCSS('background-color', neutral);
    await bookmark.press('Space');
    await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  });

  test('Switch previews a drag, cancels and commits once without consuming the next tap', async ({ page }) => {
    await page.goto(url + '#Switch');
    const demo = entry(page, 'Switch').locator('.example');
    const toggle = demo.getByRole('switch', { name: 'Show summary' });
    const summary = demo.getByText('Three entries updated today.');
    const changes = await toggle.evaluateHandle((input: HTMLInputElement) => {
      const values: boolean[] = [];
      input.addEventListener('change', () => values.push(input.checked));
      return values;
    });
    await page.evaluate(() => document.fonts.ready);
    const touch = await touchInput(page);
    const box = (await toggle.boundingBox())!;
    const at = (x: number) => ({ x: box.x + x, y: box.y + box.height / 2 });
    const height = () => toggle.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el, '::before').transform).d);
    await touch('touchStart', at(30));
    await touch('touchMove', at(21));
    await expect.poll(height).toBeGreaterThan(1);
    await expect(toggle).toBeChecked();
    await touch('touchCancel');
    await expect.poll(height).toBe(1);
    await expect(toggle).toBeChecked();

    async function dragOff(x: number) {
      await touch('touchStart', at(30));
      await touch('touchMove', at(x));
      await expect(toggle).toBeChecked();
      await touch('touchEnd');
      await expect(toggle).not.toBeChecked();
      await expect(summary).toBeHidden();
      expect(await toggle.boundingBox()).toEqual(box);
    }
    // Cross the midpoint within Chromium's tap slop so it also sends a compatibility click.
    // A full swipe can instead start a fling that consumes the next tap on Windows.
    await dragOff(16);
    await toggle.tap();
    await expect(toggle).toBeChecked();
    await expect(summary).toBeVisible();
    expect(await toggle.boundingBox()).toEqual(box);
    await dragOff(12);
    expect(await changes.jsonValue()).toEqual([false, true, false]);
  });

  test('segmented radios stretch and reverse without selecting before release', async ({ page }) => {
    await page.goto(url + '#RadioGroup');
    const theme = entry(page, 'RadioGroup').getByRole('group', { name: 'Theme preference' });
    const system = theme.getByRole('radio', { name: 'System' });
    const light = theme.getByRole('radio', { name: 'Light' });
    const touch = await touchInput(page);
    const first = (await system.boundingBox())!;
    const step = (await light.boundingBox())!.x - first.x;
    const at = (stop: number) => ({ x: first.x + first.width / 2 + stop * step, y: first.y + first.height / 2 });
    const width = () => theme.locator('.ob-segment-ink').evaluate(el => {
      const style = getComputedStyle(el);
      return 3 - Number(style.getPropertyValue('--ob-segment-start')) - Number(style.getPropertyValue('--ob-segment-end'));
    });
    await touch('touchStart', at(0));
    await touch('touchMove', at(1.5));
    await expect.poll(width).toBeGreaterThan(1.1);
    await touch('touchMove', at(1));
    await expect(system).toBeChecked();
    await touch('touchEnd');
    await expect(light).toBeChecked();
    await expect.poll(width).toBeCloseTo(1, 2);
  });

  test('a tap that wobbles before release still toggles a Switch', async ({ page }) => {
    await page.goto(url + '#Switch');
    await page.evaluate(() => document.fonts.ready);
    const touch = await touchInput(page);
    const toggle = entry(page, 'Switch').locator('.example').getByRole('switch', { name: 'Show summary' });
    const box = (await toggle.boundingBox())!;
    const y = box.y + box.height / 2;
    async function tap(from: { x: number; y: number }, to: { x: number; y: number }) {
      await touch('touchStart', from);
      await touch('touchMove', to);
      await touch('touchEnd');
    }
    await expect(toggle).toBeChecked();
    // A vertical wobble hands the tap back to the browser instead of cancelling it.
    await tap({ x: box.x + box.width / 2, y }, { x: box.x + box.width / 2, y: y + 7 });
    await expect(toggle).not.toBeChecked();
    // A short sideways wobble that stays on the thumb's side is still a tap.
    await tap({ x: box.x + 8, y }, { x: box.x + 14, y });
    await expect(toggle).toBeChecked();
  });

  test('a tap that wobbles vertically still selects a segment', async ({ page }) => {
    await page.goto(url + '#RadioGroup');
    await page.evaluate(() => document.fonts.ready);
    const touch = await touchInput(page);
    const theme = entry(page, 'RadioGroup').getByRole('group', { name: 'Theme preference' });
    const light = theme.getByRole('radio', { name: 'Light' });
    const target = (await light.boundingBox())!;
    const center = { x: target.x + target.width / 2, y: target.y + target.height / 2 };
    await expect(light).not.toBeChecked();
    await touch('touchStart', center);
    await touch('touchMove', { x: center.x, y: center.y + 7 });
    await touch('touchEnd');
    await expect(light).toBeChecked();
  });

  test('a swipe from a button in a GestureCarousel slide pages, while a wobbling tap still presses', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url + '#GestureCarousel');
    await page.evaluate(() => document.fonts.ready);
    const demo = entry(page, 'GestureCarousel').locator('.example');
    const slider = demo.getByRole('slider', { name: 'Featured books' });
    await slider.scrollIntoViewIfNeeded();
    const presses = await addSlideButtons(slider);
    const button = slider.locator('.ob-gesture-slide:not([inert]) button');
    const touch = await touchInput(page);
    const swipe = async (dx: number, steps: number) => {
      const box = (await button.boundingBox())!;
      const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await touch('touchStart', from);
      for (let i = 1; i <= steps; i++) await touch('touchMove', { x: from.x + dx * i / steps, y: from.y });
      await touch('touchEnd');
    };
    await swipe(-6, 2);
    await expect.poll(presses).toBe(1);
    await expect(demo.getByRole('status')).toHaveText('1 / 3');
    await swipe(-(await slider.boundingBox())!.width / 2, 8);
    await expect(demo.getByRole('status')).toHaveText('2 / 3');
    await expect(button).toHaveText('Borrow Treasure Island');
    expect(await presses()).toBe(1);
  });

  test('the Carousel dot reverses its rounded trail without bending or selecting early', async ({ page }) => {
    await page.goto(url + '#Carousel');
    const demo = entry(page, 'Carousel').locator('.example');
    const dots = demo.getByRole('group', { name: 'Featured books', exact: true });
    const active = dots.getByRole('button', { pressed: true });
    const box = (await demo.getByRole('group', { name: 'Featured books slides' }).boundingBox())!;
    const at = (fraction: number) => ({ x: box.x + fraction * box.width, y: box.y + box.height / 2 });
    const shape = () => dots.evaluate(el => {
      const face = getComputedStyle(el, '::before');
      const points = Array.from(face.clipPath.matchAll(/(-?[\d.]+)% (-?[\d.]+)%/g), m => ({
        x: (+m[1] - 50) * parseFloat(face.width) / 100, y: (+m[2] - 50) * parseFloat(face.height) / 100
      }));
      if (!points.length) return face.clipPath;
      const left = Math.min(...points.map(p => p.x));
      const right = Math.max(...points.map(p => p.x));
      return {
        straight: points.every(p => points.some(q => q.x === p.x && Math.abs(q.y + p.y) < .01)),
        slim: Math.max(...points.map(p => p.y)) < 6,
        stretched: right - left > 18,
        trailing: -left > right ? 'left' : 'right'
      };
    });
    const rest = await shape();
    const touch = await touchInput(page);
    await touch('touchStart', at(.8));
    await touch('touchMove', at(.3));
    await expect.poll(shape).toEqual({ straight: true, slim: true, stretched: true, trailing: 'left' });
    await touch('touchMove', at(.58));
    await expect.poll(shape).toEqual({ straight: true, slim: true, stretched: true, trailing: 'right' });
    await expect(active).toHaveAccessibleName(/The Secret Garden/);
    await touch('touchCancel');
    await expect.poll(shape).toEqual(rest);
    await expect(active).toHaveAccessibleName(/The Secret Garden/);
    await touch('touchStart', at(.8));
    await touch('touchMove', at(.2));
    await touch('touchEnd');
    await expect(active).toHaveAccessibleName(/Treasure Island/);
    await expect.poll(shape).toEqual(rest);
  });

  test('a cancelled touch reorder restores the title before the next drop', async ({ page }) => {
    await page.goto(url + '#ReorderableList');
    const list = entry(page, 'ReorderableList').getByRole('list', { name: 'Reading order' });
    const rows = list.getByRole('listitem');
    const grip = list.getByRole('button', { name: 'Move The Secret Garden', exact: true });
    const touch = await touchInput(page);
    const box = (await grip.boundingBox())!;
    const target = (await rows.last().boundingBox())!;
    const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    for (const end of ['touchCancel', 'touchEnd'] as const) {
      await touch('touchStart', start);
      await expect.poll(() => rows.first().evaluate(el => getComputedStyle(el, '::before').translate)).toBe('0px -4px');
      expect(await grip.boundingBox()).toEqual(box);
      await touch('touchMove', { x: start.x, y: target.y + target.height / 2 });
      await touch(end);
      await expect(end === 'touchCancel' ? rows.first() : rows.last()).toContainText('The Secret Garden');
      await expect(list.locator('[data-raised]')).toHaveCount(0);
    }
    await grip.press('ArrowUp');
    await expect(grip).toBeFocused();
    await expect(rows.nth(1)).toContainText('The Secret Garden');
  });
});

test('IconButton retains action names and pressed state with or without visible labels', async ({ page }) => {
  await page.goto(`${url}#IconButton`);
  const demo = entry(page, 'IconButton').locator('.example');
  await demo.getByRole('combobox', { name: 'Series' }).selectOption('paper');
  const bookmark = demo.getByRole('button', { name: 'Bookmark series' });
  await bookmark.focus();
  await expect(demo.getByRole('tooltip')).toHaveText('Bookmark series');
  await page.keyboard.press('Escape');
  await expect(bookmark).toBeFocused();
  await expect(demo.getByRole('tooltip')).toHaveCount(0);
  const target = (await bookmark.boundingBox())!;
  expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(44);
  await bookmark.press('Space');
  await demo.getByRole('switch', { name: 'Show action labels' }).check();
  await expect(bookmark).toHaveText('Bookmark series');
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true');
  await demo.getByRole('button', { name: 'Mark as read' }).press('Enter');
  await expect(demo.getByRole('status')).toContainText('8 of 8 read · Bookmarked');
});

test('DescriptionList changes layout without losing the record or hiding a zero value', async ({ page }) => {
  await page.goto(`${url}#DescriptionList`);
  const demo = entry(page, 'DescriptionList').locator('.example');
  await expect(demo.getByRole('radio', { name: 'Paired' })).toBeChecked();
  await demo.getByRole('combobox', { name: 'Series' }).selectOption('signal');
  const unread = demo.locator('dl > div').filter({ hasText: 'Unread' });
  const term = unread.locator('dt');
  const value = unread.locator('dd');
  await expect(value).toHaveText('0');
  expect((await value.boundingBox())!.x).toBeGreaterThan((await term.boundingBox())!.x);
  await demo.getByRole('radio', { name: 'Stacked' }).check();
  expect((await value.boundingBox())!.y).toBeGreaterThan((await term.boundingBox())!.y);
  await expect(value).toHaveText('0');
  await expect(demo.getByRole('heading', { name: 'Signal / Noise' })).toBeVisible();
});

test('Progress keeps its place across estimates and cancels pending work', async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#Progress`);
  const demo = entry(page, 'Progress').locator('.example');
  const progress = demo.getByRole('progressbar', { name: 'Loading series' });
  const button = (name: string) => demo.getByRole('button', { name, exact: true });
  const start = Number(await progress.getAttribute('value'));
  await page.clock.pauseAt(60_000);
  await button('Run trial').press('Enter');
  await page.clock.runFor(500);
  await button('Pause').press('Space');
  const paused = Number(await progress.getAttribute('value'));
  expect(paused).toBeGreaterThan(start);
  await demo.getByRole('radio', { name: 'Indeterminate' }).check();
  await expect(progress).not.toHaveAttribute('value');
  await page.clock.runFor(5_000);
  await demo.getByRole('radio', { name: 'Determinate', exact: true }).check();
  await expect(progress).toHaveAttribute('value', String(paused));
  await button('Resume').press('Enter');
  await button('Cancel').press('Enter');
  await page.clock.runFor(5_000);
  await expect(demo.getByText('No series were loaded.')).toBeVisible();
  await expect(demo.getByRole('list')).toHaveCount(0);
  await button('Replay').press('Enter');
  await expect(progress).toHaveAttribute('value', '0');
  await page.clock.runFor(5_000);
  await expect(progress).toHaveAttribute('value', '100');
  await expect(demo.getByRole('listitem')).toHaveCount(4);
});

test('indeterminate Progress travels until Momentum is disabled', async ({ page }) => {
  await page.goto(`${url}#Progress`);
  const article = entry(page, 'Progress');
  await article.getByRole('radio', { name: 'Indeterminate' }).check();
  const rail = article.locator('.ob-progress');
  const travel = await rail.locator('.runner').evaluate(el => {
    const [animation] = el.getAnimations();
    animation.pause();
    animation.currentTime = 0;
    const start = el.getBoundingClientRect();
    animation.currentTime = Number(animation.effect!.getTiming().duration) / 2;
    return el.getBoundingClientRect().x - start.x;
  });
  expect(travel).toBeGreaterThan(0);
  await article.getByRole('switch', { name: 'Momentum' }).uncheck();
  await expect.poll(() => rail.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(article.getByRole('progressbar')).not.toHaveAttribute('value');
});

test('Table exposes the active sort and shares record order with List', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(`${url}#Table`);
  const article = entry(page, 'Table');
  const demo = article.locator('.example');
  const table = demo.getByRole('table', { name: 'Comic Desk library' });
  const sort = table.getByRole('button', { name: 'Sort by unread' });
  await sort.press('Enter');
  await expect(table.locator('[aria-sort]')).toHaveAttribute('aria-sort', 'ascending');
  await expect(table.getByRole('rowheader').first()).toContainText('Signal / Noise');
  await sort.press('Enter');
  await expect(table.locator('[aria-sort]')).toHaveAttribute('aria-sort', 'descending');
  const order = ['Paper City', 'The Last Orbit', 'Night Orchard', 'Signal / Noise'];
  await expect(table.getByRole('rowheader')).toContainText(order);
  await demo.getByRole('radio', { name: 'List', exact: true }).check();
  await expect(demo.getByRole('listitem')).toContainText(order);
  await article.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(table.getByRole('rowheader').first()).toContainText('The Last Orbit');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('Table keeps Series focus inside its dividers and aligns the heading with row labels', async ({ page }) => {
  await page.goto(`${url}#Table`);
  const table = entry(page, 'Table').getByRole('table');
  const series = table.getByRole('button', { name: 'Sort by series' });
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 810 });
    await series.hover();
    await expect(series.locator('svg')).toHaveCSS('opacity', '1');
    await series.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(series).toBeFocused();
    const bounds = await series.evaluate(button => {
      const cell = button.closest('table')!.querySelector('tbody th')!;
      const rule = cell.getBoundingClientRect();
      const box = button.getBoundingClientRect();
      const css = getComputedStyle(button);
      const ring = parseFloat(css.outlineWidth) + parseFloat(css.outlineOffset);
      const rowText = document.createRange();
      rowText.selectNodeContents(cell);
      return {
        gutter: rule.left - cell.closest('section')!.getBoundingClientRect().left,
        above: rule.top - box.bottom - ring,
        inset: box.left - rule.left - ring,
        padding: rowText.getBoundingClientRect().left - rule.left,
        offset: button.firstElementChild!.getBoundingClientRect().left - rowText.getBoundingClientRect().left
      };
    });
    expect(Math.min(bounds.gutter, bounds.above, bounds.inset, bounds.padding)).toBeGreaterThan(0);
    expect(Math.abs(bounds.offset)).toBeLessThanOrEqual(1);
  }
});

test('Skeleton keeps all three message animations and row shimmer out of the live announcement', async ({ page }) => {
  await page.goto(`${url}#Skeleton`);
  const demo = entry(page, 'Skeleton').locator('.example');
  const shelf = demo.getByRole('region', { name: 'Comic Desk shelf' });
  const radio = (name: string) => demo.getByRole('radio', { name, exact: true });
  await expect(radio('Plain message')).toBeChecked();
  await expect(radio('Breathing dots')).toBeChecked();
  for (const name of ['Breathing dots', 'Spinner', 'Text shimmer', 'Skeleton']) {
    await radio(name).check();
    await expect(shelf.getByRole('status')).toHaveCount(1);
    const moves = await shelf.evaluate(el => {
      const animation = el.getAnimations({ subtree: true }).find(a => a.effect?.getTiming().iterations === Infinity);
      const effect = animation?.effect;
      if (!animation || !(effect instanceof KeyframeEffect) || !effect.target) return false;
      const style = getComputedStyle(effect.target, effect.pseudoElement);
      const position = () => [style.opacity, style.rotate, style.transform, style.backgroundPosition].join();
      animation.pause();
      animation.currentTime = 0;
      const start = position();
      animation.currentTime = Number(effect.getTiming().duration) * .4;
      return position() !== start;
    });
    expect(moves, name).toBe(true);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => shelf.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await demo.getByRole('button', { name: 'Reveal shelf' }).click();
  await expect(shelf.getByRole('listitem')).toHaveCount(4);
});

test('Skeleton reserves the space of the real shelf without announcing results early', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${url}#Skeleton`);
  const demo = entry(page, 'Skeleton').locator('.example');
  const shelf = demo.getByRole('region', { name: 'Comic Desk shelf' });
  await demo.getByRole('radio', { name: 'Skeleton', exact: true }).check();
  await page.evaluate(() => document.fonts.ready);
  const height = (await shelf.boundingBox())!.height;
  await expect(shelf.locator('[aria-busy=true]')).toBeVisible();
  await expect(shelf.getByRole('listitem')).toHaveCount(0);
  await demo.getByRole('button', { name: 'Reveal shelf' }).press('Enter');
  await expect(shelf.locator('[aria-busy=true]')).toHaveCount(0);
  await expect(shelf.getByRole('listitem')).toHaveCount(4);
  expect(Math.abs((await shelf.boundingBox())!.height - height)).toBeLessThanOrEqual(1);
  await demo.getByRole('button', { name: 'Show loading' }).press('Enter');
  await expect(shelf.getByRole('listitem')).toHaveCount(0);
});

test('List keeps titles and status together when details change or the list narrows', async ({ page }) => {
  await page.goto(`${url}#List`);
  const demo = entry(page, 'List').locator('.example');
  const authors = demo.getByRole('switch', { name: 'Show authors' });
  const list = demo.getByRole('list', { name: 'Reading list' });
  const first = list.getByRole('listitem').first();
  const author = first.getByText('Frances Hodgson Burnett');
  const status = first.getByText('Available');
  await expect(author).toBeVisible();
  await expect(list.locator('a, button, input, [tabindex]')).toHaveCount(0);
  await authors.press('Space');
  await expect(author).toHaveCount(0);
  await expect(first.getByText('The Secret Garden')).toBeVisible();
  await expect(status).toBeVisible();
  await authors.press('Space');
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(author).toBeVisible();
  const detail = (await author.boundingBox())!;
  expect((await status.boundingBox())!.y).toBeGreaterThanOrEqual(detail.y + detail.height);
  expect(await list.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('search states distinguish no results from failure and retry the same query', async ({ page }) => {
  await page.clock.install();
  await page.goto(url + '#Patterns/states');
  const guide = entry(page, 'Patterns/states');
  const states = guide.getByRole('group', { name: 'State' });
  const list = guide.locator('form');
  const input = list.getByRole('searchbox');
  const results = list.getByRole('list', { name: 'Search results' });
  await expect(states.getByRole('button', { name: /^Loading/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(input).toHaveValue('Garden');
  await expect(list.getByRole('status')).toContainText('Searching for “Garden”');
  await expect(list.getByRole('button', { name: 'Search', exact: true })).toBeDisabled();
  await expect(results).toHaveCount(0);
  await states.getByRole('button', { name: /^Empty/ }).click();
  await expect(input).toHaveValue('Dune');
  await expect(list.getByRole('status')).toContainText('No books match');
  await expect(results).toHaveCount(0);
  await list.getByRole('button', { name: 'Clear search' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(3);
  await input.fill('Dune');
  await input.press('Enter');
  await expect(list.getByRole('status')).toContainText('Searching');
  await page.clock.fastForward(800);
  await expect(list.getByRole('status')).toContainText('No books match');
  await states.getByRole('button', { name: /^Error/ }).click();
  await expect(input).toHaveValue('Garden');
  await expect(list.getByRole('alert')).toContainText('Garden');
  await expect(results).toHaveCount(0);
  await list.getByRole('button', { name: 'Retry' }).click();
  await expect(list.getByRole('status')).toContainText('Searching');
  await page.clock.fastForward(800);
  await expect(input).toHaveValue('Garden');
  await expect(results.getByRole('listitem')).toHaveCount(1);
  await expect(results).toContainText('The Secret Garden');
  await expect(results).toContainText('Frances Hodgson Burnett');
});

test('SearchField keeps the guide and demo queries independent and returns focus on clear', async ({ page }) => {
  await page.goto(url + '#SearchField');
  const index = page.getByRole('searchbox', { name: 'Find a component' });
  const demo = entry(page, 'SearchField').locator('.example');
  const field = demo.getByRole('searchbox', { name: 'Search books' });
  await index.fill('comparison');
  await expect(page.locator('.index a')).toHaveText(['ComparisonTable']);
  await expect(index).toHaveAccessibleDescription('1 component');
  await field.fill('treasure');
  await expect(field).toHaveAccessibleDescription('1 of 4 books');
  const results = demo.getByRole('list', { name: 'Matching books' });
  await expect(results.getByRole('listitem')).toHaveCount(1);
  await expect(results).toContainText('Treasure Island');
  await expect(results).toContainText('Robert Louis Stevenson');
  await field.press('Escape');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('');
  await expect(field).toHaveAccessibleDescription('4 of 4 books');
  await expect(index).toHaveValue('comparison');
  await field.fill('Dune');
  await expect(field).toHaveAccessibleDescription('0 of 4 books');
  await expect(results).toHaveCount(0);
  await expect(demo.getByText(/No books match/)).toBeVisible();
  await demo.getByRole('button', { name: 'Clear search' }).press('Enter');
  await expect(field).toBeFocused();
  await expect(demo.getByRole('listitem')).toHaveCount(4);
});

test('Combobox supports keywords, mixed details and skipping already picked options', async ({ page }) => {
  await page.goto(url + '#Combobox');
  const demo = entry(page, 'Combobox').locator('.example');
  const input = demo.getByRole('combobox', { name: 'Add to reading list' });
  const picks = demo.getByRole('list', { name: 'Reading list' }).getByRole('listitem');
  await expect(picks).toHaveCount(0);
  await input.fill('pirates');
  await expect(demo.getByRole('option')).toContainText('Treasure Island');
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(picks.locator('strong')).toHaveText(['Treasure Island']);
  await expect(picks).toContainText('Robert Louis Stevenson');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await input.press('ArrowDown');
  await input.press('ArrowDown');
  const plain = demo.getByRole('option', { name: 'Little Women', exact: true });
  await expect(input).toHaveAttribute('aria-activedescendant', (await plain.getAttribute('id'))!);
  await input.press('Escape');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(picks.locator('strong')).toHaveText(['Treasure Island']);
  await input.fill('not found');
  await expect(demo.getByText('No books found.')).toBeVisible();
  await input.press('Tab');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await input.fill('Garden');
  await input.press('Enter');
  await expect(picks.locator('strong')).toHaveText(['Treasure Island', 'The Secret Garden']);
  await expect(demo.getByRole('status').getByRole('img')).toHaveAccessibleName('2');
});

test('the code card cannot cover the bottom of the last Combobox option', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 865 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#Combobox`);
  await page.evaluate(() => document.fonts.ready);
  const demo = entry(page, 'Combobox').locator('.example');
  await demo.getByRole('combobox').click();
  const last = demo.getByRole('option', { name: 'Little Women', exact: true });
  const box = (await last.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height - 3);
  await expect(demo.getByRole('listitem')).toHaveText(['Little Women']);
  await expect(demo.getByRole('combobox')).toBeFocused();
});

test('filter and comparison settings align their controls, not the labels above them', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const name of ['FilterBar', 'ComparisonTable']) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${url}#${name}`);
    const demo = entry(page, name).locator('.example');
    await page.evaluate(() => document.fonts.ready);
    const controls = name === 'FilterBar'
      ? [demo.getByRole('combobox'), demo.getByRole('switch', { name: 'Fit one row' }), demo.getByRole('switch', { name: 'Menu only' })]
      : [demo.getByRole('radio', { name: 'Columns' }), demo.getByRole('switch'), demo.getByRole('button', { name: 'Restore cards' })];
    const centers = await Promise.all(controls.map(control => control.evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.y + box.height / 2;
    })));
    expect(Math.max(...centers) - Math.min(...centers), name).toBeLessThanOrEqual(1.5);
    await page.setViewportSize({ width: 320, height: 740 });
    await expect.poll(() => demo.evaluate(el => el.scrollWidth - el.clientWidth), { message: name }).toBeLessThanOrEqual(1);
  }
});

test('FilterBar preserves selections between chips and menu and exposes removable overflow choices', async ({ page }) => {
  await page.goto(url + '#FilterBar');
  const demo = entry(page, 'FilterBar').locator('.example');
  const fit = demo.getByRole('switch', { name: 'Fit one row' });
  const chips = demo.locator('button[aria-pressed]:visible');
  const more = demo.getByRole('button', { name: 'More filters' });
  await expect(more).toBeVisible();
  await fit.uncheck();
  await expect(chips).toHaveCount(10);
  await expect(more).toBeHidden();
  expect((await chips.last().boundingBox())!.y).toBeGreaterThan((await chips.first().boundingBox())!.y);
  await demo.getByRole('combobox', { name: 'Collapse after' }).selectOption('5');
  await expect(chips).toHaveCount(5);
  await demo.getByRole('button', { name: 'Available', exact: true }).click();
  await more.press('Enter');
  await demo.getByRole('checkbox', { name: 'Audiobooks' }).check();
  await page.keyboard.press('Escape');
  const results = demo.getByRole('list', { name: 'Filtered books' });
  const books = results.getByRole('listitem').locator('strong');
  await expect(demo.getByRole('status')).toHaveText('1 of 4 books');
  await expect(books).toHaveText(['Little Women']);
  await expect(results).toContainText('Audiobooks');
  await demo.getByRole('switch', { name: 'Menu only' }).check();
  await demo.getByRole('button', { name: 'Remove Available filter' }).press('Enter');
  await expect(demo.getByRole('status')).toHaveText('2 of 4 books');
  await expect(books).toHaveText(['Treasure Island', 'Little Women']);
  await demo.getByRole('button', { name: 'Clear filters' }).click();
  await expect(demo.getByRole('status')).toHaveText('4 of 4 books');
  await expect(books).toHaveText(['The Secret Garden', 'Treasure Island', 'Little Women', 'The Moonstone']);
});

test('FilterBar reflows chips without crowding the focus ring on More filters', async ({ page }) => {
  await page.goto(url + '#FilterBar');
  await page.evaluate(() => document.fonts.ready);
  const filters = entry(page, 'FilterBar').getByRole('group', { name: 'Book filters' });
  const chips = filters.locator('button[aria-pressed]:visible');
  const more = filters.getByRole('button', { name: 'More filters' });
  await expect(more).toBeVisible();
  const wide = await chips.count();
  await page.setViewportSize({ width: 320, height: 740 });
  await expect.poll(() => chips.count()).toBeLessThan(wide);
  await chips.last().press('Tab');
  await expect(more).toBeFocused();
  const chip = (await chips.last().boundingBox())!;
  const button = (await more.boundingBox())!;
  const ring = await more.evaluate(el => {
    const css = getComputedStyle(el);
    return parseFloat(css.outlineWidth) + parseFloat(css.outlineOffset);
  });
  expect(button.y).toBeCloseTo(chip.y, 0);
  expect(button.x - ring).toBeGreaterThan(chip.x + chip.width);
  expect(button.x + button.width).toBeLessThanOrEqual(320);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(chips).toHaveCount(wide);
});

test('ComparisonTable keeps the focused action and its label clear of the pinned column', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(url + '#ComparisonTable');
  await page.evaluate(() => document.fonts.ready);
  const region = entry(page, 'ComparisonTable').getByRole('region', { name: 'Borrowing limits' });
  const headers = region.getByRole('columnheader', { name: /Remove / });
  await expect(headers).toHaveCount(7);
  const columns = await headers.all();
  await region.focus();
  const edge = (await region.boundingBox())!;
  const pinned = (await region.getByRole('columnheader', { name: 'Detail' }).boundingBox())!;
  for (const [key, order] of [['Tab', columns], ['Shift+Tab', columns.slice(0, -1).reverse()]] as const) {
    for (const column of order) {
      await page.keyboard.press(key);
      await expect(column.getByRole('button')).toBeFocused();
      const box = (await column.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(Math.floor(pinned.x + pinned.width));
      expect(box.x + box.width).toBeLessThanOrEqual(edge.x + edge.width);
    }
  }
});

test('ComparisonTable transposes, hides equal fields and keeps removal focus in the table', async ({ page }) => {
  await page.goto(url + '#ComparisonTable');
  const demo = entry(page, 'ComparisonTable').locator('.example');
  const table = demo.getByRole('table', { name: 'Borrowing limits' });
  await expect(table.getByRole('rowheader', { name: 'Loan period' })).toBeVisible();
  await demo.getByRole('switch', { name: 'Differences only' }).check();
  await expect(table.getByText('Loan period')).toHaveCount(0);
  await demo.getByRole('radio', { name: 'Rows' }).check();
  await expect(table.getByRole('rowheader')).toHaveCount(7);
  await table.getByRole('button', { name: 'Remove Family from comparison' }).press('Enter');
  await expect(table.getByRole('button', { name: 'Remove Student from comparison' })).toBeFocused();
  await demo.getByRole('radio', { name: 'Columns' }).check();
  await expect(table.getByRole('columnheader')).toHaveCount(7);
  for (let i = 0; i < 6; i++) await table.getByRole('button').first().press('Enter');
  await expect(demo.getByRole('status')).toHaveText('No items to compare.');
  await expect(table).toBeHidden();
  await demo.getByRole('button', { name: 'Restore cards' }).click();
  await expect(table.getByRole('button', { name: 'Remove Family from comparison' })).toBeVisible();
});

test('guide navigation examples update their own destination without leaving the guide', async ({ page }) => {
  for (const name of ['TopNav', 'BottomNav', 'SideNav', 'NavDrawer', 'Badge']) {
    await page.goto(`${url}#${name}`);
    const example = entry(page, name).locator('.example');
    const menu = example.getByRole('button', { name: 'Menu', exact: true });
    if (name === 'NavDrawer') await menu.press('Enter');
    if (name === 'SideNav') await example.getByRole('button', { name: 'Collapse sidebar' }).click();
    const link = example.getByRole('link', { name: 'Activity' });
    await expect(link).toHaveAttribute('href', /^#.+/);
    await link.press('Enter');
    if (name === 'NavDrawer') {
      await expect(menu).toBeFocused();
      await menu.press('Enter');
    }
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(example.locator('a[aria-current]')).toHaveCount(1);
    await expect(page).toHaveURL(`${url}#${name}`);
  }
});

test('Accordion keeps only the selected answer available and Tooltip dismisses with Escape', async ({ page }) => {
  await page.goto(`${url}#Accordion`);
  const example = entry(page, 'Accordion').locator('.example');
  const first = example.getByRole('button', { name: /How long/ });
  await first.press('Space');
  await expect(example.getByRole('region')).toContainText('21 days');
  await example.getByRole('button', { name: /renew/ }).press('Enter');
  await expect(first).toHaveAttribute('aria-expanded', 'false');
  await expect(example.getByRole('region')).toContainText('another reader');
  await page.goto(`${url}#Tooltip`);
  const tooltip = entry(page, 'Tooltip').locator('.example');
  const trigger = tooltip.getByRole('button', { name: 'Renewal limit' });
  await trigger.focus();
  await expect(trigger).toHaveAccessibleDescription('Renew each book up to twice.');
  await expect(tooltip.getByRole('tooltip')).toBeVisible();
  await trigger.press('Enter');
  await expect(tooltip.getByText('1 renewal left.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tooltip.getByRole('tooltip')).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('TooltipGroup cancels stale hints and shares the hover delay with the next tool', async ({ page }) => {
  await pauseGuide(page, 'TooltipGroup');
  const tools = entry(page, 'TooltipGroup').getByRole('group', { name: 'Book tools' });
  const first = tools.getByRole('button', { name: 'Bookmark' });
  const next = tools.getByRole('button', { name: 'Mark as read' });
  const tip = tools.getByRole('tooltip');
  await first.hover();
  await page.clock.runFor(450);
  await next.hover();
  await page.clock.runFor(100);
  await expect(tip).toHaveCount(0);
  await page.clock.runFor(400);
  await expect(tip).toHaveText('Finish this book');
  await first.hover();
  await expect(tip).toHaveText('Save your place');
  await page.keyboard.press('Escape');
  await expect(tip).toHaveCount(0);
  await next.focus();
  await expect(tip).toHaveText('Finish this book');
  await page.keyboard.press('Escape');
  await expect(tip).toHaveCount(0);
  await expect(next).toBeFocused();
});

test('RecoveryAction checks a lost acknowledgment without placing another hold', async ({ page }) => {
  await page.clock.install();
  await page.goto(`${url}#RecoveryAction`);
  const demo = entry(page, 'RecoveryAction').locator('.example');
  await demo.getByRole('button', { name: 'Lost acknowledgment' }).click();
  await demo.getByRole('button', { name: 'Place hold' }).press('Enter');
  await page.clock.fastForward(1600);
  await expect(demo.getByRole('button', { name: 'Retry' })).toHaveCount(0);
  await demo.getByRole('button', { name: 'Check status' }).press('Enter');
  await page.clock.fastForward(1100);
  await expect(demo).toContainText('The library confirmed your hold');
  await expect(demo).toContainText('Hold attempts: 1');
});

test('InPlace and adaptive Dialog preserve the saved reminder when cancelled', async ({ page }) => {
  await page.goto(`${url}#InPlace`);
  const demo = entry(page, 'InPlace').locator('.example');
  const edit = demo.getByRole('button', { name: 'Edit reminder' });
  await edit.press('Enter');
  await demo.getByRole('radio', { name: '3 days before' }).check();
  await page.keyboard.press('Escape');
  await expect(edit).toBeFocused();
  await expect(demo.getByRole('status')).toContainText('1 day before');
  await demo.getByRole('radio', { name: 'Dialog' }).check();
  await edit.press('Enter');
  const dialog = demo.getByRole('dialog', { name: 'Edit reminder' });
  await expectInlineFocus(dialog.getByRole('button', { name: 'Close' }));
  await expect(dialog.getByRole('radio', { name: '1 day before' })).toBeChecked();
  await dialog.getByRole('button', { name: 'Close' }).press('Enter');
  await expect(edit).toBeFocused();
});

test('Carousel follows a drag in RTL, cancels without selecting and tracks a long dot jump', async ({ page }) => {
  await pauseGuide(page, 'Carousel');
  const demo = entry(page, 'Carousel').locator('.example');
  await demo.evaluate(el => el.dir = 'rtl');
  const slides = demo.getByRole('group', { name: 'Featured books slides' });
  const dots = demo.getByRole('group', { name: 'Featured books', exact: true });
  const active = dots.getByRole('button', { pressed: true });
  const marker = () => dots.evaluate(el => {
    const style = getComputedStyle(el, '::before');
    return { x: parseFloat(style.translate) / 100, shape: style.clipPath };
  });
  const rest = await marker();
  const box = (await slides.boundingBox())!;
  const move = (fraction: number) => page.mouse.move(box.x + fraction * box.width, box.y + box.height / 2);
  await move(.2);
  await page.mouse.down();
  await move(.65);
  const held = await marker();
  expect(held.x).toBeCloseTo(-.45);
  const points = Array.from(held.shape.matchAll(/([\d.]+)% ([\d.]+)%/g), m => ({
    x: +m[1] - 50, y: +m[2] - 50
  }));
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  expect(Math.max(...xs)).toBeGreaterThan(-Math.min(...xs));
  expect((Math.max(...ys) - Math.min(...ys)) * (await dots.boundingBox())!.height / 100).toBeLessThan(12);
  await expect(active).toHaveAccessibleName(/The Secret Garden/);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await page.clock.runFor(640);
  expect(await marker()).toEqual(rest);
  await expect(demo.locator('.ob-caption')).toHaveText(['The Secret Garden']);

  await dots.getByRole('button', { name: /Jane Eyre/ }).press('Enter');
  await expect(active).toHaveAccessibleName(/Jane Eyre/);
  await page.clock.runFor(80);
  const moving = await marker();
  const offset = await slides.evaluate(el =>
    new DOMMatrixReadOnly(getComputedStyle(el.firstElementChild!).transform).m41 / el.clientWidth);
  expect(offset).toBeGreaterThan(0);
  expect(offset).toBeLessThan(3);
  expect(moving.x).toBeCloseTo(-offset);
  expect(moving.shape).not.toBe(rest.shape);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(demo.locator('.ob-caption')).toHaveText(['Jane Eyre']);
  expect(await marker()).toEqual({ x: -3, shape: rest.shape });
  await slides.press('ArrowRight');
  await expect(active).toHaveAccessibleName(/Little Women/);
  expect(await marker()).toEqual({ x: -2, shape: rest.shape });
});

test('GestureCarousel aligns the active slide with arrow and external controls in RTL', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#GestureCarousel`);
  const demo = entry(page, 'GestureCarousel').locator('.example');
  await demo.evaluate(el => el.dir = 'rtl');
  const slider = demo.getByRole('slider', { name: 'Featured books' });
  await slider.press('ArrowLeft');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Treasure Island');
  await expect(slider.getByText('Treasure Island')).toBeInViewport();
  await demo.getByRole('button', { name: 'Next' }).click();
  await expect(slider).toHaveAttribute('aria-valuetext', 'Little Women');
  await expect(slider.getByText('Little Women')).toBeInViewport();
  await slider.evaluate(el => el.dir = 'ltr');
  await slider.press('ArrowLeft');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Treasure Island');
  await expect(slider.getByText('Treasure Island')).toBeInViewport();
});

test('GestureCarousel drops an uncommitted drag when the pointer leaves before capture', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url + '#GestureCarousel');
  const demo = entry(page, 'GestureCarousel').locator('.example');
  await demo.getByRole('switch', { name: 'Vertical slides' }).check();
  const slider = demo.getByRole('slider', { name: 'Featured books' });
  await slider.scrollIntoViewIfNeeded();
  const box = (await slider.boundingBox())!;
  const right = box.x + box.width;
  const start = box.y + box.height * .8;
  await page.mouse.move(right - 2, start);
  await page.mouse.down();
  await page.mouse.move(right + 20, start + 1);
  await page.mouse.up();
  await page.mouse.click(right - 10, start - 75);
  await expect(slider).toHaveAttribute('aria-valuenow', '1');
  await page.mouse.move(right - 10, start);
  await page.mouse.down();
  await page.mouse.move(right - 10, start - 75);
  await page.mouse.up();
  await expect(slider).toHaveAttribute('aria-valuenow', '2');
});

test('GestureCarousel pages from a dragged slide button and cancels its click', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url + '#GestureCarousel');
  const demo = entry(page, 'GestureCarousel').locator('.example');
  const slider = demo.getByRole('slider', { name: 'Featured books' });
  const presses = await addSlideButtons(slider);
  const button = slider.locator('.ob-gesture-slide:not([inert]) button');
  const box = (await button.boundingBox())!;
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 6, from.y);
  await page.mouse.up();
  expect(await presses()).toBe(1);
  await page.mouse.down();
  await page.mouse.move(from.x - 200, from.y, { steps: 8 });
  await page.mouse.up();
  await expect(demo.getByRole('status')).toHaveText('2 / 3');
  expect(await presses()).toBe(1);
  await expect(slider).toBeFocused();
  await expect(slider).not.toHaveCSS('outline-style', 'solid');
  await button.click();
  expect(await presses()).toBe(2);
});

test('GestureCarousel preserves edge resistance on re-grab and speed across quick selections', async ({ page }) => {
  await pauseGuide(page, 'GestureCarousel');
  const demo = entry(page, 'GestureCarousel').locator('.example');
  const slider = demo.getByRole('slider', { name: 'Featured books' });
  const x = () => slider.evaluate(el => new DOMMatrix(getComputedStyle(el.firstElementChild!).transform).m41);
  const box = (await slider.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 30);
  await page.mouse.down();
  await page.mouse.move(box.x + 420, box.y + 30);
  await page.mouse.up();
  await page.clock.runFor(32);
  await page.mouse.down();
  const bounce = await x();
  expect(bounce).toBeGreaterThan(0);
  await page.mouse.move(box.x + 419, box.y + 30);
  expect(Math.abs(bounce - await x())).toBeLessThanOrEqual(1);
  await page.mouse.up();
  await page.clock.runFor(720);
  expect(await x()).toBe(0);

  await slider.press('ArrowRight');
  await page.clock.runFor(80);
  const before = await x();
  await page.clock.runFor(16);
  const moving = await x();
  expect(before).toBeGreaterThan(moving);
  await slider.press('ArrowRight');
  await page.clock.runFor(16);
  expect(moving - await x()).toBeGreaterThan((before - moving) * 0.75);
  await page.clock.runFor(720);
  await expect(slider).toHaveAttribute('aria-valuetext', 'Little Women');

  await demo.getByRole('switch', { name: 'Vertical slides' }).press('Space');
  await expect(slider).toHaveAttribute('aria-orientation', 'vertical');
  await slider.press('ArrowUp');
  await page.clock.runFor(720);
  await expect(slider).toHaveAttribute('aria-valuetext', 'Treasure Island');
  await expect(slider.getByText('Treasure Island')).toBeInViewport();
  await expect(page).toHaveURL(url + '#GestureCarousel');
});

test('DrillDown restores the correct row when skipping an ancestor', async ({ page }) => {
  await page.goto(`${url}#DrillDown`);
  const demo = entry(page, 'DrillDown').locator('.example');
  const shelf = demo.getByRole('button', { name: 'Mystery' });
  await shelf.press('Enter');
  await demo.getByRole('button', { name: 'The Moonstone' }).press('Enter');
  await expect(demo).toContainText('Bookmark: page 57');
  await demo.getByRole('button', { name: 'Library' }).press('Enter');
  await expect(shelf).toBeFocused();
});

test('paging and reordering leave room for focus without shrinking the touch targets', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url + '#ReorderableList');
  const article = entry(page, 'ReorderableList');
  await article.getByRole('button', { name: 'Previous component' }).press('Tab');
  await expectInlineFocus(article.getByRole('button', { name: 'Next component' }));
  const row = article.getByRole('listitem').first();
  const grip = row.getByRole('button', { name: 'Move The Secret Garden', exact: true });
  await grip.focus();
  await expectInlineFocus(grip);
  const handle = (await grip.boundingBox())!;
  const title = (await row.getByText('The Secret Garden', { exact: true }).boundingBox())!;
  expect(title.x - handle.x - handle.width).toBeGreaterThanOrEqual(8);
  const down = row.getByRole('button', { name: 'Move The Secret Garden down' });
  await down.focus();
  await expectInlineFocus(down);
  await down.click({ position: { x: 3, y: 22 } });
  await expect(row).toContainText('Treasure Island');
});

test('ReorderableList keeps focus and preserves the bound records when moved', async ({ page }) => {
  await page.goto(`${url}#ReorderableList`);
  const example = entry(page, 'ReorderableList').locator('.example');
  const grip = example.getByRole('button', { name: 'Move Treasure Island', exact: true });
  await grip.press('ArrowUp');
  await expect(grip).toBeFocused();
  await expect(example.getByRole('status')).toContainText('position 1 of 3');
  await expect(example).toContainText('Up next: Treasure Island by Robert Louis Stevenson');
  await example.getByRole('button', { name: 'Move Treasure Island down' }).click();
  await expect(example).toContainText('Up next: The Secret Garden');
});

test('ReorderableList lifts the face, keeps the grip fixed and lands from an off-center release', async ({ page }) => {
  await page.goto(`${url}#ReorderableList`);
  const example = entry(page, 'ReorderableList').locator('.example');
  const grip = example.getByRole('button', { name: 'Move The Secret Garden', exact: true });
  const title = example.getByText('The Secret Garden', { exact: true });
  await grip.hover();
  const handle = (await grip.boundingBox())!;
  const target = (await example.getByRole('listitem').last().boundingBox())!;
  const top = async () => (await title.boundingBox())!.y;
  const initial = await top();
  await page.mouse.down();
  await expect.poll(top).toBeCloseTo(initial - 4, 1);
  expect(await grip.boundingBox()).toEqual(handle);
  await page.mouse.move(handle.x + handle.width / 2, target.y + 12, { steps: 5 });
  const released = await top();
  await page.mouse.up();
  const landing = await title.evaluate(async label => {
    await new Promise(requestAnimationFrame);
    const animation = label.parentElement!.getAnimations().find(a => a.playState === 'running')!;
    animation.pause();
    animation.currentTime = 0;
    const start = label.getBoundingClientRect().top;
    animation.currentTime = Number(animation.effect!.getTiming().duration) / 2;
    const middle = label.getBoundingClientRect().top;
    animation.finish();
    return { start, middle };
  });
  expect(landing.start).toBeCloseTo(released, 0);
  expect(landing.middle).toBeGreaterThan(landing.start);
  await expect(example.getByRole('listitem').last()).toContainText('The Secret Garden');
  await expect.poll(top).toBeGreaterThan(landing.middle);
  await expect(example.getByRole('status')).toContainText('position 3 of 3');
  await expect(grip).toBeFocused();
});

test('ReorderableList accepts arrow keys immediately after cancelling a drag', async ({ page }) => {
  await page.goto(`${url}#ReorderableList`);
  const example = entry(page, 'ReorderableList').locator('.example');
  const grip = example.getByRole('button', { name: 'Move The Secret Garden', exact: true });
  await grip.hover();
  await page.mouse.down();
  await expect(example.getByRole('list')).toHaveAttribute('data-dragging', '');
  // Send both keys in one frame, before the drag animation has settled.
  await grip.evaluate(button => {
    for (const key of ['Escape', 'ArrowDown']) {
      button.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    }
  });
  await page.mouse.up();
  await expect(example.getByRole('status')).toContainText('The Secret Garden moved to position 2 of 3');
  await expect(grip).toBeFocused();
});

test('Stepper paints a moving pulse on a stationary rail without re-centering labels', async ({ page }) => {
  await page.goto(`${url}#Stepper`);
  const track = entry(page, 'Stepper').getByRole('group', { name: 'Borrow a book' });
  await page.evaluate(() => document.fonts.ready);
  await track.evaluate(el => el.dir = 'rtl');
  const positions = () => track.getByRole('button').evaluateAll(buttons => buttons.map(button => {
    const dot = button.firstElementChild!.getBoundingClientRect();
    const label = document.createRange();
    label.selectNodeContents(button.lastChild!);
    const text = label.getBoundingClientRect();
    return [dot.x, dot.y, text.x, text.y, text.width];
  }));
  const before = await positions();
  const step = track.getByRole('button', { name: 'Borrow', exact: true });
  await step.press('Enter');
  await pauseTravel(track);
  const during = await track.evaluate(el => {
    const pulse = getComputedStyle(el, '::before');
    const rail = getComputedStyle(el, '::after');
    return {
      shape: pulse.clipPath, at: parseFloat(pulse.translate),
      fill: parseFloat(rail.backgroundSize), start: parseFloat(rail.backgroundPositionX), transform: rail.transform
    };
  });
  await expect(step).toHaveAttribute('aria-pressed', 'true');
  expect(during.shape).toContain('polygon');
  expect(during.fill).toBeGreaterThan(0);
  expect(during.fill).toBeLessThan(100);
  expect(during.at).toBeCloseTo(-2 * during.fill, 1);
  expect(during.start).toBe(100);
  expect(during.transform).toBe('none');
  expect(await positions()).toEqual(before);
  // Opt out locally: changing the OS setting adds a notice above the demo.
  await track.evaluate(el => el.dataset.obMotion = 'off');
  await expect.poll(() => track.evaluate(el => getComputedStyle(el, '::before').clipPath)).toContain('circle');
  expect(await positions()).toEqual(before);
});

test('the Stepper pulse and connector paint on the same row at fractional offsets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url + '#Stepper');
  const steps = entry(page, 'Stepper').getByRole('group', { name: 'Borrow a book' });
  await page.evaluate(() => document.fonts.ready);
  // CSS centers can agree even when rasterization snaps only the connector.
  await page.addStyleTag({ content: '.example .ob-stepper::before { background:red } .example .ob-stepper::after { background:lime }' });
  const paintHeight = await steps.evaluate(el => {
    const y = el.getBoundingClientRect().top;
    el.style.top = `${Math.floor(y) + .375 - y}px`;
    // Windows font smoothing adds red and green pixels to the labels below the track.
    return parseFloat(getComputedStyle(el, '::before').height);
  });
  await steps.getByRole('button', { name: 'Borrow', exact: true }).press('Enter');
  await pauseTravel(steps);
  const [pulse, rail] = await page.evaluate(async ({ image, height }) => {
    const bytes = Uint8Array.from(atob(image), c => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const { width } = bitmap;
    const ctx = new OffscreenCanvas(width, height).getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const { data } = ctx.getImageData(0, 0, width, height);
    return [0, 1].map(channel => {
      let weight = 0, sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        const strength = data[i + channel] - Math.max(data[i + 1 - channel], data[i + 2]);
        if (strength < 25) continue;
        weight += strength;
        sum += strength * Math.floor(i / 4 / width);
      }
      return sum / weight;
    });
  }, { image: (await steps.screenshot({ scale: 'css' })).toString('base64'), height: paintHeight });
  expect(Math.abs(pulse - rail)).toBeLessThan(.1);
});

test('SideNav and Pagination stretch toward the destination without moving the target', async ({ page }) => {
  for (const name of ['SideNav', 'Pagination']) {
    await page.goto(`${url}#${name}`);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.guide-entry')).toHaveCount(1);
    const vertical = name === 'SideNav';
    const track = entry(page, name).locator(vertical ? '.ob-vertical' : '.ob-pagination');
    const destination = track.getByRole(vertical ? 'link' : 'button').last();
    const before = await destination.boundingBox();
    await destination.press('Enter');
    await pauseTravel(track);
    await expect(destination).toHaveAttribute('aria-current', 'page');
    expect(await destination.boundingBox()).toEqual(before);
    const highlight = await track.evaluate((el, vertical) => {
      const face = getComputedStyle(el, '::before');
      const scale = new DOMMatrixReadOnly(face.transform);
      const [x, y] = face.transformOrigin.split(' ').map(parseFloat);
      return vertical ? { scale: scale.d, pivot: y / parseFloat(face.height) }
        : { scale: scale.a, pivot: x / parseFloat(face.width) };
    }, vertical);
    expect(highlight.scale).toBeGreaterThan(1);
    expect(highlight.pivot).toBeLessThan(.5);
  }
});

test('Link and LinkCard stay underlined or tiled, follow with Enter and mark hover on a fine pointer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${url}#Link`);
  const links = entry(page, 'Link').locator('.example');
  const inline = links.getByRole('link', { name: 'renew it once' });
  await expect(inline).toHaveCSS('text-decoration-line', 'underline');
  await expect(inline).toHaveCSS('text-decoration-thickness', '1px');
  await inline.hover();
  await expect(inline).toHaveCSS('text-decoration-thickness', '2px');
  const standalone = links.getByRole('link', { name: 'View all loans' });
  expect((await standalone.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await standalone.press('Enter');
  await expect(links.getByText('Last opened: View all loans')).toBeVisible();

  await page.goto(`${url}#LinkCard`);
  const cards = entry(page, 'LinkCard').locator('.example');
  const card = cards.getByRole('link', { name: 'Jane Eyre Due back Friday' });
  const arrow = card.locator('svg');
  await expect(card).toHaveCSS('text-decoration-line', 'none');
  await expect(arrow).toHaveCSS('translate', 'none');
  await card.hover();
  await expect(arrow).toHaveCSS('translate', '3px');
  const focus = await arrow.evaluate(el => getComputedStyle(el).color);
  await expect(card.locator('> span')).toHaveCSS('border-color', focus);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(arrow).toHaveCSS('translate', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.mouse.move(0, 0);
  await card.focus();
  await expect(card).toHaveCSS('outline-style', 'solid');
  await card.press('Enter');
  await expect(cards.getByText('Last opened: Jane Eyre')).toBeVisible();
  await expect(page).toHaveURL(/#LinkCard$/);
});

test('page, step, slide and card selections expose the chosen item immediately', async ({ page }) => {
  for (const [component, name] of [
    ['Pagination', 'Page 5'], ['Stepper', 'Borrow'], ['Carousel', 'Slide 5'], ['SelectableCard', 'Little Women']
  ]) {
    await page.goto(`${url}#${component}`);
    const example = entry(page, component).locator('.example');
    const choice = example.getByRole('button', { name });
    await choice.press('Space');
    if (component === 'Pagination') await expect(choice).toHaveAttribute('aria-current', 'page');
    else await expect(choice).toHaveAttribute('aria-pressed', 'true');
    if (component === 'Carousel') await expect(example.getByText('The Time Machine')).toBeVisible();
    await expect(example.locator('[aria-current=page], [aria-pressed=true]')).toHaveCount(1);
  }
});

test('the header logo follows the system until the guide theme is chosen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(url);
  const logo = page.getByRole('banner').locator('img');
  const theme = page.getByRole('switch', { name: 'Dark mode' });
  const source = () => logo.evaluate((image: HTMLImageElement) => image.src);
  const dark = await source();
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(theme).not.toBeChecked();
  await expect.poll(source).not.toBe(dark);
  const light = await source();
  await theme.check();
  await expect(logo).toHaveAttribute('src', dark);
  await theme.uncheck();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(logo).toHaveAttribute('src', light);
  await logo.evaluate((image: HTMLImageElement) => image.decode());
});

test('header navigation preserves the current section during hover in both themes', async ({ page }) => {
  await page.goto(url + '#Foundations');
  const nav = page.getByRole('navigation', { name: 'Reference sections' });
  const dark = page.getByRole('switch', { name: 'Dark mode' });
  for (const enabled of [true, false]) {
    await dark.setChecked(enabled);
    for (const section of ['Foundations', 'Patterns', 'Components']) {
      const link = nav.getByRole('link', { name: section });
      await link.click();
      await expect(link).toHaveAttribute('aria-current', 'page');
      await page.mouse.move(0, 0);
      const selected = await link.evaluate(el => getComputedStyle(el).color);
      await link.hover();
      await expect(link).toHaveCSS('color', selected);
      for (const other of await nav.locator('a:not([aria-current])').all()) {
        const rest = await other.evaluate(el => getComputedStyle(el).color);
        await other.hover();
        await expect(other).not.toHaveCSS('color', rest);
        await expect(nav.locator('a[aria-current=page]')).toHaveText(section);
      }
    }
  }
});

test('Pulled underlines reverse from the end link without folding or jumping back', async ({ page }) => {
  for (const name of ['TopNav', 'BottomNav']) {
    await page.goto(`${url}#${name}`);
    const nav = entry(page, name).locator('.example').getByRole('navigation');
    const result = await nav.evaluate(async el => {
      const links = el.querySelectorAll('a');
      const face = getComputedStyle(el, '::after');
      const x = () => new DOMMatrixReadOnly(face.transform).m41;
      const go = async (i: number) => {
        links[i].click();
        await Promise.resolve();
        return el.getAnimations({ subtree: true }).find(a =>
          a.effect instanceof KeyframeEffect && a.effect.pseudoElement === '::after')!;
      };
      // Reverse on the landing frame, before another frame can clear stale ink.
      const outward = await go(links.length - 1);
      await outward.finished;
      const end = x();
      const back = await go(0);
      back.pause();
      back.currentTime = 0;
      const start = x();
      back.currentTime = Number(back.effect!.getTiming().duration) * .35;
      const xs = Array.from(face.clipPath.matchAll(/([\d.]+)% [\d.]+%/g), m => Number(m[1]));
      return { end, start, during: x(), width: Math.max(...xs) - Math.min(...xs),
        rest: parseFloat(face.getPropertyValue('--ob-fill')) * 100 };
    });
    expect(result.start).toBeCloseTo(result.end, 1);
    expect(result.during).toBeGreaterThan(0);
    expect(result.during).toBeLessThan(result.start);
    expect(result.width).toBeGreaterThan(result.rest);
    await expect(nav.locator('[aria-current=page]')).toHaveText('Library');
  }
});

test('navigation uses a lighter hover preview than the moving selection', async ({ page }) => {
  for (const name of ['TopNav', 'BottomNav']) {
    await page.goto(`${url}#${name}`);
    const nav = entry(page, name).locator('.example').getByRole('navigation');
    const link = nav.getByRole('link', { name: 'Reading list' });
    await link.hover();
    await nav.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
    await expect(nav.locator('[aria-current=page]')).toHaveText('Library');
    const ink = () => nav.evaluate(el => {
      const path = getComputedStyle(el, '::after').clipPath;
      const points = Array.from(path.matchAll(/([\d.]+)% ([\d.]+)%/g), m => ({ x: +m[1], y: +m[2] }));
      return Math.abs(points.reduce((area, a, i) => {
        const b = points[(i + 1) % points.length];
        return area + a.x * b.y - a.y * b.x;
      }, 0)) / 2;
    });
    const preview = await ink();
    expect(preview).toBeGreaterThan(0);
    await link.click();
    await nav.evaluate(el => {
      const moving = el.getAnimations({ subtree: true }).find(a =>
        a.effect instanceof KeyframeEffect && a.effect.pseudoElement === '::after')!;
      moving.pause();
      moving.currentTime = Number(moving.effect!.getTiming().duration) * .29;
    });
    await expect(link).toHaveAttribute('aria-current', 'page');
    expect(await ink()).toBeGreaterThan(preview * 1.25);
    const width = await nav.evaluate(el => {
      const face = getComputedStyle(el, '::after');
      const xs = Array.from(face.clipPath.matchAll(/([\d.]+)% [\d.]+%/g), m => Number(m[1]));
      return (Math.max(...xs) - Math.min(...xs)) / 100;
    });
    expect(width).toBeGreaterThan(await nav.evaluate(el =>
      parseFloat(getComputedStyle(el, '::after').getPropertyValue('--ob-fill'))));
  }
});

test('TabGroup skips disabled tabs and keeps focus, selection and panels linked', async ({ page }) => {
  await page.goto(url + '#TabGroup');
  const tabs = page.getByRole('tablist', { name: 'Project sections' });
  const first = tabs.getByRole('tab', { name: 'Overview' });
  await expect(first).toHaveAttribute('tabindex', '0');
  await expect(tabs.getByRole('tab', { name: 'Files' })).toBeDisabled();
  await first.focus();
  for (const [key, name] of [
    ['ArrowRight', 'Activity'], ['End', 'Members'], ['ArrowRight', 'Overview'],
    ['ArrowLeft', 'Members'], ['Home', 'Overview']
  ]) {
    await page.keyboard.press(key);
    const tab = tabs.getByRole('tab', { name, selected: true });
    await expect(tab).toBeFocused();
    await expect(tabs.locator('[tabindex="0"]')).toHaveCount(1);
    const panel = page.getByRole('tabpanel', { name });
    await expect(panel).toBeVisible();
    await expect(tab).toHaveAttribute('aria-controls', (await panel.getAttribute('id'))!);
  }
  await page.keyboard.press('Tab');
  await expect(page.getByRole('tabpanel', { name: 'Overview' })).toBeFocused();
});

test('Momentum synchronizes tab highlight and stretch without delaying the panel', async ({ page }) => {
  await page.goto(url + '#TabGroup');
  const tabs = page.getByRole('tablist', { name: 'Project sections' });
  const last = tabs.getByRole('tab', { name: 'Members' });
  await last.hover();
  await expect.poll(() => tabs.evaluate(el => parseFloat(getComputedStyle(el).getPropertyValue('--ob-lean')))).toBeGreaterThan(0);
  await expect(tabs.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
  await last.click();
  const timing = await tabs.evaluate(el => el.getAnimations().filter(a => !(a instanceof CSSTransition))
    .map(a => a.effect!.getTiming().duration));
  expect(timing).toHaveLength(2);
  expect(timing[0]).toEqual(timing[1]);
  await expect(page.getByRole('tabpanel', { name: 'Members' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await last.press('Home');
  await expect(page.getByRole('tabpanel', { name: 'Overview' })).toBeVisible();
  await expect.poll(() => tabs.evaluate(el => el.getAnimations().length)).toBe(0);
});

for (const name of ['TabGroup', 'Switch']) {
  test(`${name} retargets from its painted position and signed speed`, async ({ page }) => {
    await page.goto(`${url}#${name}`);
    const demo = entry(page, name).locator('.example');
    const track = name === 'Switch' ? demo.getByRole('switch') : demo.getByRole('tablist');
    const samples = await track.evaluate(async el => {
      const thumb = el instanceof HTMLInputElement;
      const move = async (index: number) => {
        const trigger = thumb ? el : el.querySelectorAll<HTMLButtonElement>('[role=tab]')[index];
        trigger.click();
        await Promise.resolve();
        await Promise.resolve();
        const property = thumb ? 'clipPath' : '--ob-tab-position';
        const animation = el.getAnimations({ subtree: true }).find(a =>
          a.effect instanceof KeyframeEffect && a.effect.getKeyframes().some(frame => property in frame));
        if (!animation) throw new Error(`Missing animation for ${property}`);
        return animation;
      };
      const sample = (animation: Animation, ms: number) => {
        // Seek without pausing: the second interaction must interrupt a running animation.
        animation.currentTime = ms;
        return thumb ? new DOMMatrixReadOnly(getComputedStyle(el, '::before').transform).m41
          : Number(getComputedStyle(el).getPropertyValue('--ob-tab-position'));
      };
      const first = await move(2);
      const time = thumb ? 40 : Number(first.effect!.getTiming().duration) * .3;
      const before = sample(first, time - 2);
      const outgoing = sample(first, time);
      const second = await move(3);
      const incoming = sample(second, 0);
      const after = sample(second, 2);
      second.finish();
      return { before, outgoing, incoming, after };
    });
    expect(samples.incoming).toBeCloseTo(samples.outgoing, 3);
    const speedRatio = (samples.after - samples.incoming) / (samples.outgoing - samples.before);
    expect(speedRatio).toBeGreaterThan(.6);
    expect(speedRatio).toBeLessThan(1.4);
    if (name === 'Switch') await expect(track).toBeChecked();
    else await expect(demo.getByRole('tabpanel', { name: 'Members' })).toBeVisible();
  });
}

test('Slider and Meter keep their visible and accessible readings in sync', async ({ page }) => {
  await page.goto(url + '#Slider');
  const slider = page.getByRole('slider', { name: 'Volume' });
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('45');
  await expect(slider).toHaveAttribute('aria-valuetext', '45%');
  await expect(entry(page, 'Slider').locator('.example output')).toHaveText('45%');
  await slider.press('End');
  await expect(entry(page, 'Slider').locator('.example output')).toHaveText('100%');
  await page.goto(url + '#Meter');
  const meter = page.getByRole('meter', { name: 'Storage used' });
  await expect(meter).toHaveAttribute('aria-valuenow', '65');
  const free = page.getByRole('button', { name: 'Free up space' });
  await free.click();
  await expect(meter).toHaveAttribute('aria-valuetext', '55%');
  await expect(entry(page, 'Meter').locator('.example')).toContainText('55%');
  for (let i = 0; i < 6; i++) await free.click();
  await expect(meter).toHaveAttribute('aria-valuenow', '0');
  await expect(free).toBeDisabled();
});

test('every shipped component opens with a live example and its exact source expanded', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()); });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url);
  const components = readdirSync('dist').filter(f => f.endsWith('.svelte'));
  await expect(page.locator('.index section.index-group a')).toHaveCount(components.length);
  for (const file of components) {
    const name = file.replace('.svelte', '');
    const article = entry(page, name);
    await expect(page.locator(`.index a[href="#${name}"]`)).toHaveText(name);
    await chooseComponent(page, name);
    await expect(article.locator('.entry-title')).toHaveText(name);
    await expect(article.locator('.example > *').first()).toBeVisible();
    await expect(article.locator('.keyboard')).not.toBeEmpty();
    await expect(article.locator('.source code')).toBeVisible();
    const source = readFileSync(resolve('reference', 'examples', file), 'utf8').trim();
    expect((await article.locator('.source code').innerText()).replaceAll('\r\n', '\n'))
      .toBe(source.replaceAll('\r\n', '\n'));
    await article.getByRole('button', { name: 'Hide code' }).press('Enter');
    await expect(article.locator('.source pre')).toBeHidden();
    await article.getByRole('button', { name: 'Show code' }).press('Enter');
    await expect(article.locator('.source pre')).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('Momentum changes only the example motion, not its style, state or source', async ({ page }) => {
  await page.goto(url + '#Button');
  const button = entry(page, 'Button');
  const motion = button.getByRole('switch', { name: 'Momentum' });
  const play = button.locator('.play');
  const appearance = () => play.evaluate(el => {
    const primary = el.querySelector('button')!;
    const secondary = el.querySelector('[data-variant=secondary]')!;
    return {
      background: getComputedStyle(el).backgroundImage,
      position: getComputedStyle(el).backgroundPosition,
      fill: getComputedStyle(primary).backgroundColor,
      shadow: getComputedStyle(primary, '::after').boxShadow,
      secondary: getComputedStyle(secondary).backgroundColor,
      border: getComputedStyle(secondary).border,
      width: primary.getBoundingClientRect().width
    };
  });
  await expect(button.locator('.source code')).toBeVisible();
  const source = await button.locator('.source code').innerText();
  await expect(motion).toBeChecked();
  await play.getByRole('button', { name: 'Add one' }).press('Enter');
  await page.evaluate(() => document.fonts.ready);
  const before = await appearance();
  expect(before.background).not.toBe('none');
  expect(before.shadow).not.toBe('none');
  expect(before.secondary).toBe('rgba(0, 0, 0, 0)');
  await motion.press('Space');
  await expect(motion).not.toBeChecked();
  await expect(play).toHaveAttribute('data-ob-motion', 'off');
  expect(await appearance()).toEqual(before);
  await expect(play).toContainText('Count: 1');
  await expect(button.locator('.source code')).toHaveText(source);
  await button.getByRole('button', { name: 'Reset' }).click();
  await expect(play).toContainText('Count: 0');
  await expect(motion).not.toBeChecked();
  await chooseComponent(page, 'Select');
  const selectMotion = entry(page, 'Select').getByRole('switch', { name: 'Momentum' });
  await expect(selectMotion).not.toBeChecked();
  const select = page.getByRole('combobox', { name: 'File type' });
  await select.evaluate(el => el.style.setProperty('--ob-select', '5s'));
  await select.selectOption('images');
  await expect(select.locator('selectedcontent')).toHaveCSS('animation-name', 'none');
  await selectMotion.check();
  await expect(select.locator('selectedcontent')).toHaveText('Images');
  await select.selectOption('docs');
  await expect(select.locator('selectedcontent')).toHaveCSS('animation-name', 'ob-label-in');
  await selectMotion.uncheck();
  await expect(select.locator('selectedcontent')).toHaveCSS('animation-name', 'none');
  await expect(select.locator('.ob-select-face > span')).toBeEmpty();
  await expect(select).toHaveValue('docs');
});

test('Momentum help explains the app setting on hover and focus without toggling it', async ({ page }) => {
  await page.goto(url + '#Button');
  const button = entry(page, 'Button');
  const motion = button.getByRole('switch', { name: 'Momentum', exact: true });
  const help = button.getByRole('tooltip');
  await expect(motion).toHaveAccessibleDescription(/guide examples and navigation.*data-ob-motion="off" to <html>/);
  await expect(help).toBeHidden();
  await motion.hover();
  await expect(help.locator('code')).toHaveText(['data-ob-motion="off"', '<html>']);
  await help.hover();
  await expect(help).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(help).toBeHidden();
  await motion.focus();
  await expect(help).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(help).toBeHidden();
  await expect(motion).toBeFocused();
  await expect(motion).toBeChecked();
});

test.describe('Momentum help on touch', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 720 }, colorScheme: 'dark' });

  test('tapping the status explains the setting without covering the example', async ({ page }) => {
    await page.goto(url + '#Preview');
    const preview = entry(page, 'Preview');
    const motion = preview.getByRole('switch', { name: 'Momentum', exact: true });
    const help = preview.getByRole('tooltip');
    await preview.getByText('On', { exact: true }).tap();
    await expect(help).toBeInViewport({ ratio: 1 });
    await expect(motion).toBeChecked();
    const box = (await help.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual((await preview.locator('.play').boundingBox())!.y);
    await page.getByRole('heading', { name: 'Preview', exact: true }).tap();
    await expect(help).toBeHidden();
    await motion.tap();
    await expect(motion).not.toBeChecked();
    await expect(preview.locator('.play')).toHaveAttribute('data-ob-motion', 'off');
  });
});

test('root motion opt-out interrupts active travel without disabling selection or surrounding UI', async ({ page }) => {
  await page.goto(url + '#TabGroup');
  const tabs = page.getByRole('tablist', { name: 'Project sections' });
  const first = tabs.getByRole('tab', { name: 'Overview' });
  const last = tabs.getByRole('tab', { name: 'Members' });
  const root = page.locator('html');
  const tabGroup = entry(page, 'TabGroup');
  const motion = tabGroup.getByRole('switch', { name: 'Momentum' });
  const animations = () => tabs.evaluate(el => el.getAnimations({ subtree: true }).length);
  await last.press('Enter');
  const moving = await tabs.evaluate(el => {
    const animations = el.getAnimations();
    for (const animation of animations) animation.pause();
    return animations.length;
  });
  expect(moving).toBeGreaterThan(0);
  await root.evaluate(el => el.dataset.obMotion = 'off');
  await expect.poll(animations).toBe(0);
  await expect(page.getByRole('tabpanel', { name: 'Members' })).toBeVisible();
  await last.press('Home');
  await expect(first).toBeFocused();
  await expect(first).toHaveAttribute('aria-selected', 'true');
  expect(await animations()).toBe(0);
  await root.evaluate(el => el.dataset.obMotion = 'on');
  await motion.uncheck();
  await expect(tabGroup.locator('.play')).toHaveAttribute('data-ob-motion', 'off');
  await expect(page.locator('header .ob-choice input').first()).not.toHaveCSS('transition-duration', '0s');
  await first.press('End');
  await expect(last).toBeFocused();
  expect(await animations()).toBe(0);
  await motion.check();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(motion).toBeDisabled();
  await expect(motion).not.toBeChecked();
  await expect(motion).toHaveAccessibleDescription(/reduced motion.*data-ob-motion="off"/i);
  await last.press('Home');
  expect(await animations()).toBe(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(motion).toBeChecked();
  await expect(motion).toBeEnabled();
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(motion).toBeDisabled();
  await expect(motion).not.toBeChecked();
  await expect(motion).toHaveAccessibleDescription(/forced colors/i);
  await expect(tabGroup.locator('.play')).toHaveAttribute('data-ob-motion', 'off');
  await page.emulateMedia({ forcedColors: 'none' });
  await expect(motion).toBeChecked();
});

test('restoring Momentum does not replay a selection or navigation made while off', async ({ page }) => {
  await page.goto(url + '#Checkbox');
  const motion = (name: string) => entry(page, name).getByRole('switch', { name: 'Momentum' });
  const animations = (name: string) => entry(page, name).locator('.play').evaluate(el => el.getAnimations({ subtree: true }).length);
  await motion('Checkbox').uncheck();
  const check = entry(page, 'Checkbox').getByRole('checkbox', { name: 'Select all items' });
  await check.press('Space');
  await expect(check).toBeChecked();
  expect(await animations('Checkbox')).toBe(0);
  await motion('Checkbox').check();
  expect(await animations('Checkbox')).toBe(0);
  await motion('Checkbox').uncheck();
  await chooseComponent(page, 'SelectableRow');
  const row = entry(page, 'SelectableRow').getByRole('button', { name: 'Include the project summary' });
  await row.press('Space');
  await motion('SelectableRow').check();
  await expect(row).toHaveAttribute('aria-pressed', 'true');
  expect(await animations('SelectableRow')).toBe(0);
  await motion('SelectableRow').uncheck();
  await chooseComponent(page, 'DrillDown');
  const demo = entry(page, 'DrillDown').locator('.play');
  await demo.getByRole('button', { name: 'Mystery' }).press('Enter');
  await expect(demo.getByRole('heading', { name: 'Mystery' })).toBeFocused();
  await motion('DrillDown').check();
  expect(await animations('DrillDown')).toBe(0);
  await expect(demo.getByRole('button', { name: 'The Moonstone' })).toBeVisible();
});

test('Momentum off keeps the carousel, menus and undo usable without travel', async ({ page }) => {
  await page.goto(url + '#GestureCarousel');
  const carousel = entry(page, 'GestureCarousel');
  await carousel.getByRole('switch', { name: 'Momentum' }).uncheck();
  const slider = carousel.getByRole('slider');
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '2');
  expect(await slider.evaluate(el => {
    const slide = el.querySelector('.ob-gesture-slide:not([inert])')!;
    return slide.getBoundingClientRect().left - el.getBoundingClientRect().left;
  })).toBeCloseTo(0);
  await chooseComponent(page, 'Dropdown');
  const dropdown = entry(page, 'Dropdown');
  const trigger = dropdown.getByRole('button', { name: 'Filters' });
  await trigger.press('Enter');
  const filters = dropdown.getByRole('group', { name: 'Filters' });
  await expect(filters).toBeVisible();
  expect(await filters.evaluate(el => Math.round(el.getBoundingClientRect().height) - el.offsetHeight)).toBe(0);
  await expect(filters).toHaveCSS('transition-duration', '0s');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await chooseComponent(page, 'UndoAction');
  const demo = entry(page, 'UndoAction').locator('.example');
  await demo.getByRole('button', { name: 'Remove from list' }).press('Enter');
  await expect(demo.getByRole('timer')).toBeVisible();
  expect(await demo.locator('li').count()).toBe(2);
  await demo.getByRole('button', { name: 'Undo', exact: true }).press('Enter');
  await expect(demo.getByRole('listitem')).toHaveCount(3);
  expect(await demo.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test('TextField hover stays in the input row and never treats the placeholder as a value', async ({ page }) => {
  await page.goto(url + '#TextField');
  const field = page.getByLabel('Display name');
  const caret = entry(page, 'TextField').locator('.example .ob-caret');
  await expect(field).toHaveAttribute('placeholder', 'e.g. Alex');
  await page.evaluate(() => document.fonts.ready);
  for (const value of ['', 'Alex']) {
    await page.mouse.move(0, 0);
    if (value) {
      await field.fill(value);
      await field.press('Tab');
    }
    await field.hover();
    await expect(caret).toBeVisible();
    await expect(field).toHaveValue(value);
    const box = (await field.boundingBox())!;
    const cue = (await caret.boundingBox())!;
    expect(Math.abs(cue.y + cue.height / 2 - box.y - box.height / 2)).toBeLessThan(1);
    const start = await field.evaluate(el => {
      const style = getComputedStyle(el);
      return el.getBoundingClientRect().left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
    });
    if (!value) {
      expect(cue.x + cue.width).toBeLessThanOrEqual(start);
      expect(cue.x).toBeGreaterThanOrEqual(start - 4);
    } else {
      expect(cue.x).toBeGreaterThan(start);
    }
    await field.click();
    await expect(caret).toHaveCount(0);
  }
});

test('Textarea hover tracks the visible final line, including wrapping and trailing newlines', async ({ page }) => {
  await page.goto(url + '#Textarea');
  const field = page.getByLabel('Notes');
  const caret = entry(page, 'Textarea').locator('.example .ob-caret');
  await field.evaluate(el => { el.style.font = '16px/24px monospace'; el.style.width = 'calc(10ch + 28px)'; });
  for (const [text, line, column] of [['', 0, 0], ['first\nab', 1, 2], ['first\n', 1, 0], ['abcdefghijklm', 1, 3]] as const) {
    await page.mouse.move(0, 0);
    await field.fill(text);
    await field.press('Tab');
    await field.hover();
    await expect(caret).toBeVisible();
    const box = (await field.boundingBox())!;
    const cue = (await caret.boundingBox())!;
    expect(Math.abs(cue.x - box.x - 14 - column * (box.width - 28) / 10)).toBeLessThan(1);
    expect(Math.abs(cue.y + cue.height / 2 - box.y - 9 - (line + .5) * 24)).toBeLessThan(1);
    await field.click();
    await expect(caret).toHaveCount(0);
  }
  await field.fill('1\n2\n3\n4\n5');
  await field.press('Tab');
  await field.evaluate(el => { el.scrollTop = 0; });
  await page.mouse.move(0, 0);
  await field.hover();
  await expect(caret).toHaveCount(0);
});

test('Textarea hover preserves fractional widths at the native wrap boundary', async ({ page }) => {
  await page.goto(url + '#Textarea');
  const field = page.getByLabel('Notes');
  for (const size of [15, 16.25, 17]) {
    await page.mouse.move(0, 0);
    await field.fill('abcdefghijklm');
    await field.evaluate((el: HTMLTextAreaElement, size) => {
      el.style.font = `${size}px/24px monospace`;
      el.style.width = 'calc(10ch + 28px)';
      el.setSelectionRange(el.value.length, el.value.length);
    }, size);
    await field.press('ArrowUp');
    const column = await field.evaluate(el => (el as HTMLTextAreaElement).selectionStart);
    await field.press('Tab');
    await field.hover();
    const box = (await field.boundingBox())!;
    const cue = (await entry(page, 'Textarea').locator('.example .ob-caret').boundingBox())!;
    expect(Math.abs(cue.x - box.x - 14 - column * (box.width - 28) / 10)).toBeLessThan(1);
  }
});

test('the packaged feedback caption follows the button state and resets without stale timers', async ({ page }) => {
  await page.clock.install();
  await page.goto(url + '#FeedbackCaption');
  const caption = entry(page, 'FeedbackCaption');
  const example = caption.locator('.example');
  const submit = example.getByRole('button');
  await submit.press('Enter');
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAttribute('aria-busy', 'true');
  await expect(submit.locator('.ob-feedback-spinner')).toBeVisible();
  await page.clock.fastForward(1000);
  await expect(submit).toHaveAccessibleName('Saved');
  await expect(submit.locator('svg')).toBeVisible();
  await caption.getByRole('button', { name: 'Reset' }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await submit.click();
  await expect(submit.locator('.ob-feedback-spinner')).toBeHidden();
  await expect(submit).toHaveAccessibleName('Saving…');
  await page.clock.fastForward(1000);
  await expect(submit).toHaveAccessibleName('Saved');
  await page.clock.fastForward(1400);
  await expect(submit).toBeEnabled();
});

test('forced colors distinguish row selection from focus without moving the next target', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.goto(url + '#SelectableRow');
  const example = entry(page, 'SelectableRow').locator('.example');
  const rows = example.locator('.ob-row');
  const row = rows.first();
  await row.evaluate(async el => {
    await document.fonts.ready;
    el.after(el.cloneNode(true));
  });
  const geometry = () => rows.evaluateAll(nodes => nodes.map(el => {
    const { y, width, height } = el.getBoundingClientRect();
    return [y, width, height];
  }));
  for (const height of ['64px', 'auto']) {
    await row.locator('.ob-row-content').evaluate((el, height) => {
      el.style.height = height;
      if (height === 'auto') el.textContent = 'A long review entry with multiple versions and sources. '.repeat(8);
    }, height);
    const resting = await geometry();
    await row.press('Space');
    await expect(row).toHaveAttribute('aria-pressed', 'true');
    await expect(row).toHaveCSS('outline-style', 'dashed');
    await expect(row.locator('.ob-indicator svg')).toHaveCSS('opacity', '1');
    expect(await geometry()).toEqual(resting);
    await page.keyboard.press('Tab');
    await expect(rows.last()).toBeFocused();
    await expect(rows.last()).toHaveCSS('outline-style', 'dashed');
    expect(await row.evaluate(el => getComputedStyle(el, '::after').borderTopWidth)).toBe('2px');
    await row.press('Space');
    await expect(row).toHaveAttribute('aria-pressed', 'false');
    expect(await geometry()).toEqual(resting);
  }
});

test('SideNav keeps counts visible and can omit the collapse control without losing state', async ({ page }) => {
  await page.goto(url + '#SideNav');
  const example = entry(page, 'SideNav').locator('.example');
  const nav = example.getByRole('navigation', { name: 'Reading Room' });
  const fixed = example.getByRole('checkbox', { name: 'Fixed sidebar' });
  const mark = example.getByRole('button', { name: 'Mark one read' });
  const label = nav.locator('.ob-nav-label').first();
  const badge = nav.locator('.ob-badge[data-kind=count]');
  await expect(nav.getByRole('link', { name: 'Library 17', exact: true })).toBeVisible();
  await example.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(label).toBeHidden();
  await expect(badge).toBeVisible();
  await mark.click();
  await expect(badge).toHaveText('16');
  await expect(nav.getByRole('link', { name: 'Library 16', exact: true })).toBeVisible();
  await fixed.check();
  await expect(label).toBeVisible();
  await expect(example.getByRole('button', { name: /sidebar/ })).toHaveCount(0);
  await example.getByRole('checkbox', { name: 'Use commands' }).check();
  await expect(example.getByRole('button', { name: /sidebar/ })).toHaveCount(0);
  await expect(nav.getByRole('button', { name: 'Library 16', exact: true })).toBeVisible();
  await fixed.uncheck();
  await expect(example.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await expect(badge).toBeVisible();
  await mark.evaluate((button: HTMLButtonElement) => {
    for (let i = 0; i < 16; i++) button.click();
  });
  await expect(badge).toHaveText('0');
  await expect(nav.getByRole('button', { name: 'Library 0', exact: true })).toHaveAttribute('title', 'Library 0');
  await expect(mark).toBeDisabled();
});

test('SideNav counts stay circular without clipping large values in either layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(url + '#SideNav');
  const example = entry(page, 'SideNav').locator('.example');
  const badge = example.locator('.ob-badge[data-kind=count]');
  const navIcon = example.locator('.ob-vertical svg').first();
  const large = example.getByRole('checkbox', { name: 'Large count' });
  await page.evaluate(() => document.fonts.ready);
  const initial = (await badge.boundingBox())!;
  expect(initial.width).toBe(initial.height);
  for (const collapsed of [false, true]) {
    if (collapsed) {
      await example.getByRole('checkbox', { name: 'Use commands' }).check();
      await example.getByRole('button', { name: 'Collapse sidebar' }).click();
    }
    const small = (await badge.boundingBox())!;
    const icon = (await navIcon.boundingBox())!;
    if (collapsed) {
      expect(small.y).toBeLessThan(icon.y);
      expect(small.x + small.width / 2).toBeGreaterThan(icon.x + icon.width);
    }
    await large.check();
    await expect(badge).toHaveText('99+');
    const item = example.getByRole(collapsed ? 'button' : 'link', { name: 'Library 99+ (12345 total)' });
    await expect(item).toHaveAttribute('title', 'Library 99+ (12345 total)');
    const box = (await badge.boundingBox())!;
    expect(box).toEqual(small);
    expect(box.width).toBe(box.height);
    expect(await badge.evaluate(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const text = range.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      return text.left > rect.left && text.right < rect.right && text.top > rect.top && text.bottom < rect.bottom;
    })).toBe(true);
    await large.uncheck();
    await expect(badge).toHaveText('17');
  }
});

test('Badge keeps its target stable and conveys counts, dots and labels without extra controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url + '#Badge');
  const example = entry(page, 'Badge').locator('.example');
  const inbox = example.getByRole('button', { name: /^Inbox/ });
  const count = inbox.locator('.ob-badge');
  await expect(count).toHaveText('17');
  await page.evaluate(() => document.fonts.ready);
  const before = await count.boundingBox();
  await inbox.hover();
  await expect(inbox).toBeVisible();
  await example.getByRole('button', { name: 'Large count' }).click();
  await expect(count).toHaveText('99+');
  await expect(inbox).toHaveAccessibleName('Inbox 99+ (12345 total)');
  expect(await count.boundingBox()).toEqual(before);
  const alerts = example.getByRole('button', { name: 'Alerts, new activity' });
  await expect(alerts.locator('.ob-badge[data-kind=dot]')).toBeVisible();
  await alerts.press('Enter');
  await expect(example.getByRole('group', { name: 'Alerts, new activity' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(alerts).toBeFocused();
  await expect(example.getByRole('button', { name: 'Auto-renewal New' })).toBeVisible();
  const holds = example.getByRole('tab', { name: 'Holds 2' });
  const badgeOffset = () => holds.evaluate(tab =>
    tab.querySelector('.ob-badge')!.getBoundingClientRect().left - tab.getBoundingClientRect().left
  );
  const offset = await badgeOffset();
  await holds.click();
  await expect(example.getByRole('tabpanel')).toContainText('ready for pickup');
  expect(await badgeOffset()).toBe(offset);
  const activity = example.getByRole('link', { name: 'Activity 3' });
  await activity.click();
  await expect(activity).toHaveAttribute('aria-current', 'page');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('SideNav commands work in collapsed mode without navigating the browser', async ({ page }) => {
  await page.goto(url + '#SideNav');
  await page.getByRole('checkbox', { name: 'Use commands' }).check();
  const nav = entry(page, 'SideNav').getByRole('navigation', { name: 'Reading Room sidebar' });
  await expect(nav.getByRole('link')).toHaveCount(0);
  await expect(nav.getByRole('button', { name: 'Activity' })).toBeDisabled();
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  const reading = nav.getByRole('button', { name: 'Reading list' });
  await reading.press('Space');
  await expect(reading).toHaveAttribute('aria-current', 'page');
  await expect(nav.locator('[aria-current]')).toHaveCount(1);
  await expect(page).toHaveURL(url + '#SideNav');
  await expect.poll(() => nav.evaluate(el => getComputedStyle(el, '::before').content)).not.toBe('none');
});

test('custom account triggers support native links and Escape focus return', async ({ page }) => {
  await page.goto(url + '#Dropdown');
  const account = page.getByRole('button', { name: 'Account' });
  await account.press('Enter');
  await page.keyboard.press('Tab');
  const link = page.getByRole('link', { name: 'Loan and renewal policies' });
  await expect(link).toBeFocused();
  await link.press('Escape');
  await expect(account).toBeFocused();
  await account.click();
  await link.click();
  await expect(page).toHaveURL(url + '#Accordion');
  const summary = page.getByRole('button', { name: 'Can I renew a loan? Check for holds', exact: true });
  await expect(summary).toContainText('Check for holds');
  await summary.press('Space');
  await expect(summary).toHaveAttribute('aria-expanded', 'true');
});

test('Dialog exposes native return values and Drawer can veto Escape before closing', async ({ page }) => {
  await page.goto(url + '#Dialog');
  const review = page.getByRole('button', { name: 'Review draft' });
  await review.click();
  const dialog = page.getByRole('dialog');
  await dialog.evaluate(async (node: HTMLDialogElement) => {
    const closed = new Promise(resolve => node.addEventListener('close', resolve, { once: true }));
    node.close();
    node.showModal();
    await closed;
  });
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(entry(page, 'Dialog').locator('.example [role=status]')).toHaveText('Approved');
  await expect(review).toBeFocused();
  await page.goto(url + '#Drawer');
  const details = page.getByRole('button', { name: 'View details' });
  await details.click();
  await page.getByRole('checkbox', { name: 'Keep open on Escape' }).check();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Back to files' }).click();
  await expect(entry(page, 'Drawer').locator('.example [role=status]')).toHaveText('Details closed');
  await expect(details).toBeFocused();
});

test('a scaled RTL switch follows a reversed drag and changes the setting only on release', async ({ page }) => {
  await page.goto(url + '#Switch');
  const demo = entry(page, 'Switch').locator('.example');
  const toggle = demo.getByRole('switch', { name: 'Show summary' });
  await demo.evaluate(el => { el.dir = 'rtl'; el.style.scale = '.65'; });
  await page.evaluate(() => document.fonts.ready);
  const box = (await toggle.boundingBox())!;
  const move = (fraction: number) => page.mouse.move(box.x + fraction * box.width, box.y + box.height / 2);
  const thumb = () => toggle.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el, '::before').transform).m41);
  const on = await thumb();
  expect(on).toBeLessThan(0);
  await move(.2);
  await page.mouse.down();
  await move(.8);
  expect(await thumb()).toBeCloseTo(0);
  await move(.2);
  expect(await thumb()).toBeCloseTo(on);
  await move(.8);
  await expect(toggle).toBeChecked();
  await expect(demo.getByText('Three entries updated today.')).toBeVisible();
  await page.mouse.up();
  await expect(toggle).not.toBeChecked();
  await expect(demo.getByText('Three entries updated today.')).toBeHidden();
  await toggle.press('Space');
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
});

test('dragging a segment commits the native radio or preview button once, unless cancelled', async ({ page }) => {
  for (const [name, group, role, from, to] of [
    ['RadioGroup', 'Theme preference', 'radio', 'System', 'Dark'],
    ['Preview', 'View mode', 'button', 'Desktop', 'Mobile']
  ] as const) {
    await page.goto(`${url}#${name}`);
    const controls = entry(page, name).locator('.example').getByRole('group', { name: group });
    const source = controls.getByRole(role, { name: from });
    const destination = controls.getByRole(role, { name: to });
    const selected = controls.locator('input:checked, button[aria-pressed=true]');
    await controls.evaluate(el => el.dir = 'rtl');
    for (const cancel of [true, false]) {
      await source.hover();
      const box = (await destination.boundingBox())!;
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await expect(selected).toHaveAccessibleName(from);
      if (cancel) await page.keyboard.press('Escape');
      await page.mouse.up();
      await expect(selected).toHaveAccessibleName(cancel ? from : to);
    }
    await expect(destination).toBeFocused();
    await source.click();
    await expect(selected).toHaveAccessibleName(from);
  }
});

test('segmented radios keep native selection and align the moving copy with the icons', async ({ page }) => {
  await page.goto(url + '#RadioGroup');
  const theme = page.getByRole('group', { name: 'Theme preference' });
  const system = theme.getByRole('radio', { name: 'System' });
  const dark = theme.getByRole('radio', { name: 'Dark' });
  await expect(theme.getByRole('radio')).toHaveCount(3);
  await expect(system).toBeChecked();
  await system.press('ArrowLeft');
  await expect(dark).toBeFocused();
  await expect(dark).toBeChecked();
  await expect(system).not.toBeChecked();
  const icons = await theme.locator('svg').evaluateAll(nodes => nodes.map(el => {
    const rect = el.getBoundingClientRect();
    return [rect.x, rect.y, rect.width, rect.height];
  }));
  expect(icons).toHaveLength(6);
  expect(icons.slice(3)).toEqual(icons.slice(0, 3));
  const ink = theme.locator('.ob-segment-ink');
  await expect(ink).toHaveCSS('transition-duration', '0.28s, 0.22s, 0.1s');
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(ink).toBeHidden();
  await expect(theme.locator('label:has(:checked)')).toHaveCSS('border-top-width', '2px');
  await page.getByRole('radio', { name: 'Indigo' }).check();
  await expect(dark).toBeChecked();
});

test('Preview responds to container width and keeps its labels stationary during travel', async ({ page }) => {
  await page.goto(url + '#Preview');
  const preview = page.locator('.ob-preview');
  const group = preview.getByRole('group', { name: 'View mode' });
  const mobile = group.getByRole('button', { name: 'Mobile' });
  const desktop = group.getByRole('button', { name: 'Desktop' });
  const size = preview.getByRole('status', { name: 'Preview size' });
  await expect(desktop).toHaveAttribute('aria-pressed', 'true');
  for (const width of [640, 639, 390, 384, 383]) {
    await preview.evaluate((el, width) => { el.style.width = `${width}px`; }, width);
    const bar = (await preview.boundingBox())!;
    const buttons = (await group.boundingBox())!;
    expect(bar.height).toBe(52);
    expect(buttons.width).toBe(width < 384 ? 154 : 298);
    expect(buttons.x - bar.x).toBeCloseTo((width - buttons.width) / 2);
    expect((await size.boundingBox())!.width > 1).toBe(width >= 640);
    expect(await mobile.locator('.ob-preview-label').isVisible()).toBe(width >= 384);
  }
  await preview.evaluate(el => el.style.removeProperty('width'));
  const before = await mobile.boundingBox();
  const ink = group.locator('.ob-segment-ink');
  await mobile.hover();
  await expect(ink).toHaveCSS('--ob-lean', '-6px');
  await expect(desktop).toHaveAttribute('aria-pressed', 'true');
  await desktop.press('ArrowRight');
  await expect(mobile).toBeFocused();
  await expect(mobile).toHaveAttribute('aria-pressed', 'true');
  await expect(size).toHaveText('390 × 844');
  expect(await mobile.boundingBox()).toEqual(before);
  await mobile.press('Control+ArrowRight');
  await expect(mobile).toHaveAttribute('aria-pressed', 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mobile.press('ArrowRight');
  await expect(size).toHaveText('768 × 1024');
  await expect(ink).toBeHidden();
  await expect(group.getByRole('button', { pressed: true })).toHaveAccessibleName('Tablet');
});

test('Preview resizes its sample shelf and preserves notes, filters and mounted content', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(url + '#Preview');
  const example = entry(page, 'Preview').locator('.example');
  const app = example.getByRole('region', { name: 'Sample reading shelf' });
  const node = await app.elementHandle();
  const note = example.getByRole('textbox', { name: 'Reading note' });
  await note.fill('Start with chapter two');
  await example.getByRole('checkbox', { name: 'Favorites only' }).check();
  for (const [mode, width, columns] of [['Mobile', 390, 1], ['Tablet', 768, 2], ['Desktop', 1280, 3]] as const) {
    await example.getByRole('button', { name: mode, exact: true }).click();
    await expect(app).toHaveCSS('width', `${width}px`);
    expect(await app.locator('.shelf-books').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(columns);
    await expect(note).toHaveValue('Start with chapter two');
    await expect(example.getByRole('checkbox', { name: 'Favorites only' })).toBeChecked();
    await expect(app.getByRole('article')).toHaveCount(2);
    expect(await node!.evaluate(element => element.isConnected)).toBe(true);
    const fit = (await example.locator('.preview-fit').boundingBox())!;
    const viewport = (await app.boundingBox())!;
    expect(viewport.width).toBeCloseTo(fit.width, 1);
    expect(viewport.height).toBeCloseTo(fit.height, 1);
  }
});

test('select picker icons stay square and at the trailing edge with motion faces in both themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url + '#Select');
  // Some browsers pad the native picker icon even when its content is empty.
  await page.addStyleTag({ content: 'select::picker-icon { padding-inline: .15em; }' });
  for (const width of [680, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const select = width === 680 ? page.getByRole('combobox', { name: 'Explore' })
      : page.getByRole('combobox', { name: 'File type' });
    for (const dark of [false, true]) {
      await page.getByRole('switch', { name: 'Dark mode' }).setChecked(dark);
      if (width === 1280) await select.selectOption('images');
      const icon = await select.evaluate(el => {
        const style = getComputedStyle(el, '::picker-icon');
        const control = getComputedStyle(el);
        const face = el.querySelector('button')!;
        const bounds = el.getBoundingClientRect();
        const iconStart = face.getBoundingClientRect().right + parseFloat(control.columnGap)
          + parseFloat(style.marginInlineStart);
        const iconWidth = parseFloat(style.width) + (style.boxSizing === 'border-box' ? 0
          : parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
            + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth));
        const iconHeight = parseFloat(style.height) + (style.boxSizing === 'border-box' ? 0
          : parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
            + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth));
        const iconEnd = iconStart + iconWidth;
        return {
          gap: parseFloat(style.marginInlineStart), width: iconWidth, height: iconHeight, display: style.display,
          border: style.borderBottomWidth, color: style.borderBottomColor,
          inset: bounds.right - parseFloat(control.borderRightWidth) - parseFloat(control.paddingRight) - iconEnd,
          marginEnd: parseFloat(style.marginInlineEnd), shrink: style.flexShrink
        };
      });
      expect(icon.gap).toBeGreaterThanOrEqual(0);
      expect(icon.width).toBe(icon.height);
      expect(icon.height).toBe(9);
      expect(icon.border).toBe('2px');
      expect(icon.display).not.toBe('none');
      expect(icon.color).not.toBe('rgba(0, 0, 0, 0)');
      expect(icon.shrink).toBe('0');
      expect(icon.inset).toBeCloseTo(icon.marginEnd, 1);
      await expect(select.locator('.ob-select-face > span')).toHaveCSS('opacity', '0');
    }
  }
  // The same stylesheet also supports plain selects without a motion attachment.
  await entry(page, 'Select').locator('.example').evaluate(el => {
    const select = document.createElement('select');
    select.className = 'ob-control';
    select.setAttribute('aria-label', 'Plain picker');
    select.innerHTML = '<option>All books</option><option>Favorites</option>';
    el.append(select);
  });
  const plain = page.getByRole('combobox', { name: 'Plain picker' });
  expect(await plain.evaluate(el => parseFloat(getComputedStyle(el, '::picker-icon').marginInlineStart))).toBeGreaterThan(0);
  await plain.evaluate(el => el.style.appearance = 'auto');
  await plain.selectOption({ label: 'Favorites' });
  await expect(plain).toHaveValue('Favorites');
  await expect(plain.locator('.ob-select-face')).toHaveCount(0);
  await expect(plain).toHaveCSS('appearance', 'auto');
});

test('NavDrawer shows reading context, current links and counts while retaining its local route', async ({ page }) => {
  await page.goto(url + '#NavDrawer');
  const example = entry(page, 'NavDrawer').locator('.example');
  await example.getByRole('searchbox', { name: 'Find a book' }).fill('garden');
  const books = example.getByRole('list', { name: 'Library' }).getByRole('listitem');
  await expect(books).toHaveCount(1);
  await expect(books).toContainText('Frances Hodgson Burnett');
  const menu = example.getByRole('button', { name: 'Menu', exact: true });
  await menu.click();
  await expect(example.getByRole('link', { name: 'Library 17', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(example.locator('.room-content')).toHaveAttribute('inert', '');
  await example.getByRole('link', { name: 'Activity', exact: true }).click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  expect(await example.locator('.ob-drawer-panel nav').evaluate(nav =>
    nav.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(menu).toBeFocused();
  await expect(example.getByRole('heading', { name: 'Activity' })).toBeVisible();
  await expect(example).toContainText('Bookmark at page 42');
  await expect(example.getByRole('searchbox', { name: 'Find a book' })).toBeHidden();
  await menu.click();
  await example.getByRole('link', { name: 'Library 17', exact: true }).click();
  await expect(example.getByRole('searchbox', { name: 'Find a book' })).toHaveValue('garden');
  await expect(books).toHaveCount(1);
  await expect(page).toHaveURL(url + '#NavDrawer');
});

test('honeycomb accepts the packaged same-origin tile without data image permission', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', message => { if (message.type() === 'error') violations.push(message.text()); });
  await page.route('https://preview.test/**', route => {
    if (route.request().url().endsWith('/honeycomb.svg')) {
      return route.fulfill({ path: resolve('dist', 'honeycomb.svg'), contentType: 'image/svg+xml' });
    }
    return route.fulfill({
      contentType: 'text/html',
      headers: { 'Content-Security-Policy': "img-src 'self'" },
      body: `<style>${readFileSync(resolve('dist', 'style.css'), 'utf8')}</style>
        <body class="ob-honeycomb" style="--ob-honeycomb-image:url('/honeycomb.svg')"></body>`
    });
  });
  const tile = page.waitForResponse('https://preview.test/honeycomb.svg');
  await page.goto('https://preview.test/');
  expect((await tile).ok()).toBe(true);
  await expect(page.locator('body')).toHaveCSS('background-image', 'url("https://preview.test/honeycomb.svg")');
  expect(violations).toEqual([]);
});

test('Dropdown leaves controls interactive and dismisses without stealing outside focus', async ({ page }) => {
  await page.goto(url + '#Dropdown');
  const trigger = page.getByRole('button', { name: 'Filters', exact: true });
  const panel = page.getByRole('group', { name: 'Filters' });
  await trigger.press('Enter');
  await expect(panel).toBeVisible();
  await panel.getByText('Draft: All books').dispatchEvent('wheel', { deltaY: -120 });
  await expect(page).toHaveURL(url + '#Dropdown');
  await page.keyboard.press('Tab');
  const available = panel.getByRole('checkbox', { name: 'Available' });
  await expect(available).toBeFocused();
  await page.keyboard.press('Space');
  await expect(available).toBeChecked();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(panel).toHaveCount(0);

  await trigger.press('Space');
  await expect(available).not.toBeChecked();
  await available.check();
  await panel.getByRole('button', { name: 'Apply' }).click();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(entry(page, 'Dropdown').locator('.example [role=status]')).toContainText('Available');
  await trigger.click();
  const outside = entry(page, 'Dropdown').getByRole('button', { name: 'Copy code' });
  await outside.focus();
  await expect(outside).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('Dropdown label clicks keep draft filters open; Apply commits and dismissal cancels', async ({ page }) => {
  await page.setViewportSize({ width: 680, height: 900 });
  await page.goto(url + '#Dropdown');
  const example = entry(page, 'Dropdown').locator('.example');
  const trigger = example.getByRole('button', { name: 'Filters', exact: true });
  const panel = example.getByRole('group', { name: 'Filters', exact: true });
  const available = panel.getByRole('checkbox', { name: 'Available', exact: true });
  const favorites = panel.getByRole('checkbox', { name: 'Favorites', exact: true });
  await trigger.click();
  await panel.getByText('Available', { exact: true }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(available).toBeChecked();
  await expect(panel).toContainText('Draft: Available');
  await expect(example.getByRole('status')).toHaveText('Showing: All books');
  await panel.getByText('Favorites', { exact: true }).click();
  await expect(favorites).toBeChecked();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await panel.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(example.getByRole('status')).toHaveText('Showing: Available and Favorites');
  await trigger.click();
  await panel.getByText('Available', { exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(available).toBeChecked();
  await expect(favorites).toBeChecked();
  await panel.getByText('Favorites', { exact: true }).click();
  await entry(page, 'Dropdown').getByRole('button', { name: 'Copy code' }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await expect(favorites).toBeChecked();
});

test('ActionMenu stays inside nested preview bounds without scrolling the trigger', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url + '#ActionMenu');
  const frame = entry(page, 'ActionMenu').locator('.example');
  const trigger = frame.getByRole('button', { name: 'Sort by' });
  const popup = frame.getByRole('group', { name: 'Sort by' });
  await frame.evaluate(el => {
    el.style.cssText = 'position:fixed;left:525px;top:104px;width:390px;height:844px;overflow:clip;transform-origin:top left';
    el.querySelector<HTMLElement>('.ob-cluster')!.style.cssText =
      'position:relative;display:block;width:100%;height:100%;overflow:auto';
  });
  const host = frame.locator('.ob-actions');
  for (const [left, top, scale] of [[258.72, 671.39, 1], [185.45, 483.59, 1], [185.45, 760, .75]]) {
    await frame.evaluate((el, scale) => el.style.transform = `scale(${scale})`, scale);
    await host.evaluate((el, [left, top]) => {
      el.style.position = 'absolute';
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
    }, [left, top]);
    const scrollport = frame.locator('.ob-cluster');
    expect(await scrollport.evaluate(el => [el.scrollWidth, el.scrollHeight])).toEqual([390, 844]);
    const start = await trigger.boundingBox();
    await trigger.press('Enter');
    await expect(popup.getByRole('button').first()).toBeFocused();
    const bounds = (await frame.boundingBox())!;
    const box = (await popup.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(bounds.x);
    expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width);
    expect(box.y).toBeGreaterThanOrEqual(bounds.y);
    expect(box.y + box.height).toBeLessThanOrEqual(bounds.y + bounds.height);
    expect(await trigger.boundingBox()).toEqual(start);
    expect(await scrollport.evaluate(el => [el.scrollWidth, el.scrollHeight])).toEqual([390, 844]);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  }

  // The outer clip can be narrower than the scrolling content inside it.
  await host.evaluate(el => { el.style.left = '64px'; el.style.top = '90px'; });
  await frame.locator('.ob-cluster').evaluate(el => el.style.width = '390px');
  await trigger.press('Enter');
  await frame.evaluate(el => { el.style.width = '180px'; el.style.height = '190px'; });
  await expect.poll(() => popup.evaluate(el => {
    const bounds = el.closest('.example')!.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    return rect.left >= bounds.left && rect.right <= bounds.right &&
      rect.top >= bounds.top && rect.bottom <= bounds.bottom && el.scrollHeight > el.clientHeight;
  })).toBe(true);
  await page.keyboard.press('ArrowDown');
  await expect(popup.getByRole('button', { name: 'Alphabetical' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('ActionMenu chevron follows the disclosure without changing its accessible name', async ({ page }) => {
  await page.goto(url + '#ActionMenu');
  const trigger = page.getByRole('button', { name: 'Sort by', exact: true });
  const chevron = trigger.locator('.ob-chevron');
  await expect(chevron).toHaveCSS('rotate', '45deg');
  await chevron.evaluate(el => el.style.setProperty('--ob-menu', '5s'));
  await trigger.press('Enter');
  await expect.poll(() => chevron.evaluate(el => el.getAnimations().some(
    a => a instanceof CSSTransition && a.transitionProperty === 'rotate'))).toBe(true);
  await chevron.evaluate(el => el.getAnimations().forEach(a => a.finish()));
  await expect(chevron).toHaveCSS('rotate', '225deg');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Alphabetical' }).press('Enter');
  await expect(chevron).toHaveCSS('rotate', '45deg');
  await expect(chevron).toHaveCSS('transition-duration', '0s');
  await expect(trigger).toBeFocused();
  await expect(entry(page, 'ActionMenu').locator('.example [role=status]')).toHaveText('Order: Alphabetical');
});

test('select label motion survives a controlled echo but never replays a hidden change', async ({ page }) => {
  await page.goto(url + '#Select');
  const picker = page.getByLabel('File type');
  const face = picker.locator('.ob-select-face');
  const previous = face.locator('[aria-hidden=true]');
  await picker.evaluate(el => el.style.setProperty('--ob-select', '10s'));
  await picker.selectOption('images');
  await expect(previous).toHaveText('All types');
  await picker.evaluate((el: HTMLSelectElement) => { el.value = 'images'; });
  await expect(previous).toHaveText('All types');
  await expect(face.locator('selectedcontent')).toHaveCSS('animation-name', 'ob-label-in');

  const example = entry(page, 'Select').locator('.example');
  await example.evaluate(el => el.style.display = 'none');
  await expect(previous).toBeEmpty();
  await picker.evaluate((el: HTMLSelectElement) => { el.value = 'docs'; });
  await expect(face.locator('selectedcontent')).toHaveText('Documents');
  await expect(face).not.toHaveAttribute('data-swap');
  await example.evaluate(el => el.style.removeProperty('display'));
  await expect(face.locator('selectedcontent')).toHaveCSS('animation-name', 'none');
});

test('guide examples use the shared selection, dialog and meter motion', async ({ page }) => {
  await page.goto(url + '#Select');
  const picker = page.getByLabel('File type');
  await picker.evaluate(el => el.style.setProperty('--ob-select', '5s'));
  await picker.selectOption('images');
  await expect(picker.locator('selectedcontent')).toHaveText('Images');
  await expect(picker.locator('[aria-hidden=true]')).toHaveText('All types');
  await expect(picker.locator('selectedcontent')).toHaveCSS('animation-name', 'ob-label-in');
  await picker.evaluate(el => el.getAnimations({ subtree: true }).forEach(animation => animation.finish()));
  await expect(picker.locator('[aria-hidden=true]')).toBeEmpty();
  await chooseComponent(page, 'Dialog');
  await page.getByRole('button', { name: 'Review draft' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveCSS('animation-name', 'ob-dialog-lift');
  expect(await dialog.evaluate(el => getComputedStyle(el, '::backdrop').backdropFilter)).toBe('blur(2px)');
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Foundations' }).click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('slider', { name: 'Meter value' }).press('End');
  await expect(page.locator('.meter-demo output')).toHaveText('100');
  await expect(page.locator('.ob-meter-fill')).toHaveCSS('transition-duration', '0s');
});

test('reset, copy and keyboard overlays', async ({ page }) => {
  await captureCopy(page);
  await page.goto(url + '#Button');
  const counter = entry(page, 'Button');
  await counter.getByText('Add one', { exact: true }).click();
  await expect(counter.getByText('Count: 1')).toBeVisible();
  await counter.getByRole('button', { name: 'Reset' }).click();
  await expect(counter.getByText('Count: 0')).toBeVisible();
  await counter.getByRole('button', { name: 'Hide code' }).click();
  await counter.getByRole('button', { name: 'Copy code' }).click();
  await expect(counter.locator('.source pre')).toBeHidden();
  await expect(page.locator('body')).toHaveAttribute('data-copied', (await counter.locator('.source code').textContent())!);
  for (const [name, trigger] of [['ActionMenu', 'Sort by'], ['Dialog', 'Review draft'], ['Drawer', 'View details']]) {
    await chooseComponent(page, name);
    const button = entry(page, name).getByRole('button', { name: trigger });
    await button.press('Enter');
    if (name === 'ActionMenu') {
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('button', { name: 'Alphabetical' })).toBeFocused();
    } else {
      await expect(page.getByRole('dialog')).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  }
});

test('mobile examples, status changes, copy fallback and deep links', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.goto(url + '#TextField');
  const explore = page.getByRole('navigation', { name: 'Component index' })
    .getByRole('combobox', { name: 'Explore' });
  await page.getByRole('button', { name: 'Check name' }).click();
  await expect(page.getByRole('alert')).toHaveText('Enter a name.');
  const textField = entry(page, 'TextField');
  await textField.getByRole('button', { name: 'Hide code' }).click();
  await textField.getByRole('button', { name: 'Copy code' }).click();
  await expect(textField.locator('.source pre')).toBeVisible();
  await expect(textField.locator('.feedback')).toContainText('Code selected');
  expect(await page.evaluate(() => window.getSelection()?.toString())).toContain('TextField');
  for (const name of ['Checkbox','Switch','Textarea','Select','RadioGroup','SelectableRow','Notice']) {
    await explore.selectOption(name);
    await expectAtTop(page, name);
    const demo = entry(page, name).locator('.example');
    if (name === 'Checkbox') {
      await demo.getByRole('checkbox').press('Space');
      await expect(demo.getByRole('status')).toHaveText('All selected');
    }
    if (name === 'Switch') {
      const summary = page.getByRole('switch', { name: 'Show summary' });
      await summary.click();
      await expect(summary).not.toBeChecked();
    }
    if (name === 'Textarea') {
      await page.getByLabel('Notes').fill('abc');
      await expect(page.getByText('197 characters remaining')).toBeVisible();
    }
    if (name === 'Select') {
      await page.getByLabel('File type').selectOption('images');
      await expect(page.getByText('Selected value: images')).toBeVisible();
    }
    if (name === 'RadioGroup') {
      await page.getByLabel('Weekly').press('ArrowLeft');
      await expect(page.getByLabel('Daily')).toBeChecked();
    }
    if (name === 'SelectableRow') {
      const row = page.getByRole('button', { name: 'Include the project summary' });
      await row.click();
      await expect(row).toHaveAttribute('aria-pressed','true');
    }
    if (name === 'Notice') {
      await page.getByLabel('Message state').selectOption('error');
      await expect(demo.getByRole('alert')).toContainText('Could not save');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),name).toBe(true);
  }
  const sections = page.getByRole('navigation', { name: 'Reference sections' });
  await sections.getByRole('link', { name: 'Foundations' }).click();
  await expect(page.locator('h1')).toHaveText('Foundations');
  await expect(explore).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByLabel('Name', {exact:true}).fill('Sketch');
  await expect(page.locator('.swatch strong')).toHaveText('Sketch');
  const theme = page.getByRole('switch', { name: 'Dark mode' });
  await expect(theme).toBeChecked();
  await theme.click();
  await expect(theme).not.toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await sections.getByRole('link', { name: 'Components' }).click();
  await expect(explore).toHaveValue('Components');
  await expect(page.locator('h1')).toHaveText('Components');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await explore.selectOption('Checkbox');
  await expectAtTop(page, 'Checkbox');
});
