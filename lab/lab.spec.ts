import { expect, test, type Locator, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { STORAGE_KEY } from './model';
import { openTouchPreview } from './touch.mjs';

const url = pathToFileURL(resolve('style-lab.html')).href;
test.use({ channel: process.env.PLAYWRIGHT_CHANNEL, offline: true });

function activeExtra(page: Page) {
  return page.getByRole('navigation', { name: 'Playground' }).locator('a[aria-current=page]');
}

async function chooseExtra(page: Page, hash: string) {
  const nav = page.getByRole('navigation', { name: 'Playground' });
  await nav.getByRole('button', { name: 'Extras' }).click();
  await nav.locator(`a[href="${hash}"]`).click();
  await expect(page).toHaveURL(url + hash);
}

async function showControl(page: Page, name: string) {
  const control = page.getByLabel(name, { exact: true });
  if (!await control.isVisible()) {
    await control.locator('xpath=ancestor::details[1]').locator('summary').first().click();
  }
  return control;
}

test('both previews and the interaction studio use one set of controls', async ({ page }) => {
  await page.goto(`${url}#styles`);
  await expect(page.getByRole('switch', { name: 'Earlier explorations' })).toHaveCount(0);
  await expect(page.getByLabel(/^Interaction [AB]$/)).toHaveCount(0);
  await expect(page.getByLabel('Saved baseline')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Compare interactions' })).toHaveCount(0);
  await page.getByLabel('Scene', { exact: true }).selectOption('draft');
  await expect(page.getByRole('button', { name: 'Shortlist', exact: true })).toHaveCount(2);
  await chooseExtra(page, '#interactions');
  await expect(page.getByRole('button', { name: 'Apply preset' })).toHaveCount(1);
  await expect(page.getByRole('switch', { name: 'Earlier explorations' })).toHaveCount(0);
});

test('saved v4 comparisons and favorites retain appearance without restoring retired interactions', async ({ page }) => {
  const config = {
    background: 'open', surfaceDots: 1, accent: 'blue', speed: 30,
    secondary: 'text', density: 'compact', motion: 'deep', interaction: 'subtle'
  };
  const saved = JSON.stringify({
    version: 4, scene: 'updates', theme: 'dark',
    configs: { A: config, B: { ...config, interaction: 'hybrid', speed: 40 } },
    favorites: [{ id: 'old', name: 'Ocean', scene: 'updates', theme: 'light', config: { ...config, interaction: 'ring' } }]
  });
  await page.goto(`${url}#styles`);
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [STORAGE_KEY, saved]);
  await page.reload();
  await expect(page.getByLabel('Grid speed B')).toHaveValue('40');
  await expect(page.getByRole('banner').getByLabel('Dark mode')).toBeChecked();
  await expect(page.locator('.lab-comparison .study-indicator')).toHaveCount(2);
  expect(await page.evaluate(key => localStorage.getItem(key), STORAGE_KEY)).toBe(saved);
  await page.getByRole('button', { name: 'Load Ocean into B' }).click();
  await expect(page.getByLabel('Grid speed B')).toHaveValue('30');
  await expect(page.getByRole('banner').getByLabel('Dark mode')).not.toBeChecked();
  await page.reload();
  await expect(await showControl(page, 'Accent B')).toHaveValue('blue');
  await expect(page.getByRole('button', { name: 'Load Ocean into A' })).toBeVisible();
  await expect(page.locator('.lab-comparison .study-indicator')).toHaveCount(2);
  expect(await page.evaluate(key => localStorage.getItem(key), STORAGE_KEY)).not.toContain('"interaction"');
});

test('all sample workflows render offline in both comparisons', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) errors.push(request.url());
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${url}#styles`);
  for (const [value, name] of [
    ['components', 'Components'],
    ['deck', 'MC Deck Builder'],
    ['draft', 'PokeDrafter'],
    ['comics', 'Comic Desk'],
    ['updates', 'Update Hub']
  ]) {
    await page.getByLabel('Scene', { exact: true }).selectOption(value);
    for (const side of ['A', 'B']) {
      await expect(page.getByRole('region', { name: `Exploration ${side}`, exact: true })).toContainText(name);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name).toBe(true);
  }
  const left = await page.getByRole('region', { name: 'Exploration A', exact: true }).boundingBox();
  const right = await page.getByRole('region', { name: 'Exploration B', exact: true }).boundingBox();
  expect(left).not.toBeNull();
  expect(right).not.toBeNull();
  expect(right!.x).toBeGreaterThan(left!.x + left!.width - 1);
  expect(Math.abs(right!.y - left!.y)).toBeLessThan(30);
  await showControl(page, 'Background A');
  await expect(page.getByLabel('Background B', { exact: true })).toBeVisible();
  const previews = await page.locator('.lab-preview').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
  expect(Math.abs(previews[0] - previews[1])).toBeLessThan(2);
  await page.screenshot({ path: test.info().outputPath('desktop-comparison.png'), fullPage: true });
  expect(errors).toEqual([]);
});

test('showcase fills the browser, switches apps independently and returns to the same comparison', async ({ page }) => {
  await page.goto(`${url}#styles`);
  const search = page.getByRole('region', { name: 'Exploration A' }).getByLabel('Search cards');
  await search.fill('Justice');
  await chooseExtra(page, '#showcase');
  const app = page.getByRole('region', { name: 'App preview' });
  const picker = page.getByLabel('Sample app');
  await expect(app.getByLabel('Search cards')).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Swap A / B' })).toHaveCount(0);
  await app.getByRole('button', { name: 'Add For Justice!' }).click();
  await page.getByRole('switch', { name: 'Dark mode' }).check();
  await expect(app.locator('.lab-stat')).toContainText('7');
  await page.setViewportSize({ width: 390, height: 740 });
  for (const id of ['deck', 'draft', 'comics', 'updates', 'components']) {
    await picker.selectOption(id);
    await expect(app.locator('.lab-appbar strong')).toHaveText((await picker.locator('option:checked').innerText()).trim());
    expect(await app.evaluate(el => el.scrollTop === 0 && el.scrollWidth <= el.clientWidth &&
      el.getBoundingClientRect().bottom === innerHeight && document.documentElement.scrollHeight === innerHeight)).toBe(true);
    await app.evaluate(el => el.scrollTo(0, el.scrollHeight));
  }
  await expect(app.getByLabel('Preview state')).toHaveCount(0);
  await page.getByRole('link', { name: 'Playground' }).click();
  await expect(search).toHaveValue('Justice');
  await expect(page.getByRole('switch', { name: 'Dark mode' })).toBeChecked();
});

test('showcase exits browser fullscreen when navigating away', async ({ page }) => {
  await page.goto(`${url}#showcase`);
  test.skip(!await page.evaluate(() => document.fullscreenEnabled), 'Browser fullscreen is unavailable');
  await page.getByRole('button', { name: 'Full screen', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Exit full screen' })).toBeVisible();
  await page.getByLabel('Sample app').selectOption('comics');
  await expect(page.getByRole('button', { name: 'Review import' })).toBeVisible();
  await page.getByRole('link', { name: 'Playground' }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
});

test('showcase blends only changed deck values and interrupts a previous count cleanly', async ({ page }) => {
  await page.goto(`${url}#showcase`);
  const app = page.getByRole('region', { name: 'App preview' });
  const total = app.locator('.lab-stat .ob-value');
  const quantity = app.locator('.lab-deck-entry').filter({ hasText: 'For Justice!' }).locator('.ob-value');
  await app.evaluate(el => el.style.setProperty('--ob-select', '5s'));
  await expect(app.locator('[data-previous]')).toHaveCount(0);
  await app.getByRole('button', { name: 'Add For Justice!' }).click();
  await expect(total).toHaveText('7');
  await expect(total).toHaveAttribute('data-previous', '6');
  await expect(quantity).toHaveText('3');
  await expect(quantity.locator('span')).toHaveCSS('animation-name', 'ob-label-in');
  await expect(app.locator('.lab-quantity [data-previous]')).toHaveCount(1);
  await app.getByRole('button', { name: 'Remove For Justice!' }).click();
  await expect(total).toHaveText('6');
  await expect(quantity).toHaveAttribute('data-previous', '3');
  await expect(quantity).toHaveAttribute('data-direction', 'down');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(app.locator('[data-previous]')).toHaveCount(0);
  await app.getByRole('button', { name: 'Remove For Justice!' }).press('Enter');
  await expect(quantity).toHaveText('1');
  await expect(app.locator('[data-previous]')).toHaveCount(0);
});

test('hidden deck totals never replay a stale count when shown again', async ({ page }) => {
  await page.goto(`${url}#showcase`);
  const app = page.getByRole('region', { name: 'App preview' });
  const stat = app.locator('.lab-stat');
  const total = stat.locator('.ob-value');
  await stat.evaluate(el => {
    el.style.setProperty('--ob-select', '10s');
    el.style.display = 'none';
  });
  await app.getByRole('button', { name: 'Add For Justice!' }).click();
  await expect(total).toHaveText('7');
  await expect(total).not.toHaveAttribute('data-previous');
  await stat.evaluate(el => el.style.removeProperty('display'));
  await expect(total.locator('span')).toHaveCSS('animation-name', 'none');

  await app.getByRole('button', { name: 'Remove For Justice!' }).click();
  await expect(total).toHaveAttribute('data-previous', '7');
  await expect(total.locator('span')).toHaveCSS('animation-name', 'ob-label-in');
  await stat.evaluate(el => el.style.display = 'none');
  await expect(total).not.toHaveAttribute('data-previous');
  await expect(total).not.toHaveAttribute('data-direction');
  await stat.evaluate(el => el.style.removeProperty('display'));
  await expect(total).toHaveText('6');
  await expect(total.locator('span')).toHaveCSS('animation-name', 'none');
});

test('draft slots and unread badges keep the current label while the previous one fades', async ({ page }) => {
  await page.goto(`${url}#showcase`);
  const app = page.getByRole('region', { name: 'App preview' });
  const picker = page.getByLabel('Sample app');
  await picker.selectOption('draft');
  await app.evaluate(el => el.style.setProperty('--ob-select', '5s'));
  await app.getByRole('button', { name: 'Draft Bulbasaur' }).press('Enter');
  const slot = app.locator('.lab-team-slot .ob-value').first();
  await expect(slot).toHaveText('Bulbasaur');
  await expect(slot).toHaveAttribute('data-previous', '1');
  await expect(app.locator('.lab-team-slot [data-previous]')).toHaveCount(1);
  await picker.selectOption('comics');
  await app.evaluate(el => el.style.setProperty('--ob-select', '5s'));
  const badge = app.locator('.lab-reading-state .ob-value');
  await app.getByRole('button', { name: 'Mark as read' }).click();
  await expect(badge).toHaveText('Caught up');
  await expect(badge).toHaveAttribute('data-previous', '4 unread');
  await app.evaluate(el => el.getAnimations({ subtree: true }).forEach(a => a.finish()));
  await expect(app.locator('[data-previous]')).toHaveCount(0);
});

test('PokeDrafter clears the previous check on the first frame of a new selection', async ({ page }) => {
  await page.goto(`${url}#showcase`);
  await page.getByRole('switch', { name: 'Dark mode' }).check();
  await page.getByLabel('Sample app').selectOption('draft');
  const list = page.getByRole('region', { name: 'Available species' });
  const previous = list.getByRole('button', { name: /^Bulbasaur/ }).locator('.ob-indicator svg');
  await expect(previous).toHaveCSS('opacity', '1');
  const next = list.getByRole('button', { name: /^Charmander/ });
  const result = await next.evaluate(async button => {
    const oldMark = button.parentElement!.querySelector('.ob-row[aria-pressed=true] .ob-indicator svg')!;
    const indicator = button.querySelector('.ob-indicator')!;
    button.click();
    await new Promise(requestAnimationFrame);
    const opacity = getComputedStyle(oldMark).opacity;
    const pulse = indicator.getAnimations().find(a => a instanceof CSSTransition && a.transitionProperty === '--ob-press-scale')!;
    pulse.pause();
    pulse.currentTime = Number(pulse.effect!.getTiming().duration) * .6;
    const scale = Number(getComputedStyle(indicator).scale);
    pulse.finish();
    return { opacity, scale };
  });
  expect(result.opacity).toBe('0');
  expect(result.scale).toBeGreaterThan(1);
  await expect(next.locator('.ob-indicator svg')).toHaveCSS('opacity', '1');
  await expect(next.locator('.ob-indicator')).toHaveCSS('scale', '1');
});

test('PokeDrafter retargets the same three meters from their current positions', async ({ page }) => {
  await page.goto(`${url}#showcase`);
  await page.getByLabel('Sample app').selectOption('draft');
  const app = page.getByRole('region', { name: 'App preview' });
  const meters = app.locator('.ob-meter-fill');
  await app.evaluate(el => el.style.setProperty('--ob-meter-time', '10s'));
  const widths = () => meters.evaluateAll(elements => elements.map(el =>
    Math.round(100 * el.getBoundingClientRect().width / el.parentElement!.getBoundingClientRect().width)));
  expect(await widths()).toEqual([45, 49, 45]);
  await app.getByRole('button', { name: /^Pikachu/ }).click();
  await expect(app.locator('.lab-stats dd')).toHaveText(['35', '55', '90']);
  await meters.evaluateAll(elements => {
    for (const el of elements) {
      const [motion] = el.getAnimations();
      motion.pause();
      motion.currentTime = 1500;
    }
  });
  const mid = await widths();
  expect(mid[0]).toBeLessThan(45);
  expect(mid[1]).toBeGreaterThan(49);
  expect(mid[2]).toBeGreaterThan(45);
  expect(mid[2]).toBeLessThan(90);
  await app.getByRole('button', { name: /^Geodude/ }).click();
  const starts = await meters.evaluateAll(elements => elements.map(el => {
    const transition = el.getAnimations().find(a => a instanceof CSSTransition && a.transitionProperty === 'width')!;
    transition.pause();
    transition.currentTime = 0;
    return Math.round(100 * el.getBoundingClientRect().width / el.parentElement!.getBoundingClientRect().width);
  }));
  expect(starts).toEqual(mid);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await widths()).toEqual([40, 80, 20]);
});

test('mobile draft actions stay reachable when choosing near the end of the pool', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto(`${url}#showcase`);
  await page.getByLabel('Sample app').selectOption('draft');
  const app = page.getByRole('region', { name: 'App preview' });
  const candidate = app.getByRole('button', { name: /^Dratini/ });
  await candidate.click();
  await expect(candidate).toBeInViewport();
  const draft = app.getByRole('button', { name: 'Draft Dratini' });
  await expect(draft).toBeInViewport({ ratio: 1 });
  await expect(app.getByRole('button', { name: 'Shortlist', exact: true })).toBeInViewport({ ratio: 1 });
  await draft.click();
  await expect(app.locator('.lab-team-slot').first()).toHaveText('Dratini');
});

test('Comic Desk filters keep the selected row, drawer and read action on a visible series', async ({ page }) => {
  await page.goto(`${url}#showcase`);
  await page.getByLabel('Sample app').selectOption('comics');
  const app = page.getByRole('region', { name: 'App preview' });
  const search = app.getByLabel('Search library');
  const detail = app.getByRole('region', { name: 'Selected series details' });
  await search.fill('Paper');
  await expect(app.getByRole('button', { name: /Paper City/ })).toHaveAttribute('aria-pressed', 'true');
  await detail.getByRole('button', { name: 'View details' }).click();
  await expect(page.getByRole('dialog', { name: 'Paper City' })).toBeVisible();
  await page.keyboard.press('Escape');
  await app.getByLabel('Unread only').check();
  await detail.getByRole('button', { name: 'Mark as read' }).click();
  await expect(detail).toHaveCount(0);
  await expect(app.getByText(/No matching series/)).toBeVisible();
  await search.fill('');
  await expect(detail).toContainText('The Last Orbit');
  await expect(detail).toContainText('4 unread');
});

test('Update Hub reviews only the active queue and preserves other selections', async ({ page }) => {
  await page.goto(`${url}#showcase`);
  await page.getByLabel('Sample app').selectOption('updates');
  const app = page.getByRole('region', { name: 'App preview' });
  const review = app.getByRole('button', { name: 'Review selected' });
  await app.getByRole('button', { name: /Manual review/ }).click();
  await expect(review).toBeDisabled();
  await expect(app.getByText('0 selected', { exact: true })).toBeVisible();
  await app.getByRole('button', { name: /Archive Utility/ }).click();
  await review.click();
  await expect(app.locator('.lab-approval-list li')).toHaveCount(1);
  await expect(app.locator('.lab-approval-list')).toContainText('Archive Utility');
  await app.getByRole('button', { name: 'Confirm simulation' }).click();
  await app.getByRole('button', { name: 'Updates (2)' }).click();
  await expect(app.getByText('2 selected', { exact: true })).toBeVisible();
  await expect(review).toBeEnabled();
  await app.getByRole('button', { name: 'Activity (1)' }).click();
  await expect(app.locator('.lab-activity')).toContainText('Archive Utility');
});

test('session validation brings the invalid field and error back into the preview', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(`${url}#showcase`);
  await page.getByLabel('Sample app').selectOption('components');
  const app = page.getByRole('region', { name: 'App preview' });
  const name = app.getByLabel('Session name');
  await name.fill('  ');
  await app.getByRole('button', { name: 'Review changes' }).click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription('A session name is required.');
  await expect(name).toBeInViewport({ ratio: 1 });
  await expect(app.getByRole('alert')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('surface studies share the palette and texture but keep edits and notifications independent', async ({ page }) => {
  await page.goto(`${url}#surfaces`);
  await expect(activeExtra(page)).toHaveAttribute('href', '#surfaces');
  const layered = page.getByRole('region', { name: 'Layered' });
  const balanced = page.getByRole('region', { name: 'Balanced' });
  const dimensional = page.getByRole('region', { name: 'Dimensional' });
  await expect(page.locator('.surface-heading h3')).toHaveText(['Layered', 'Balanced', 'Dimensional']);
  await page.getByRole('combobox', { name: 'Accent', exact: true }).selectOption('amber');
  await page.getByRole('slider', { name: 'Container dots' }).press('Home');
  for (const panel of [layered, balanced, dimensional]) {
    await expect(panel).toHaveAttribute('data-accent', 'amber');
    const shadow = await panel.getByRole('article').evaluate(e => getComputedStyle(e).boxShadow);
    await expect(panel.locator('.surface-container')).toHaveCSS('box-shadow', shadow);
    await expect(panel.getByRole('status')).toHaveCSS('box-shadow', shadow);
    expect(await panel.getByRole('article').evaluate(e => getComputedStyle(e, '::before').opacity)).toBe('0');
  }
  await expect(layered.getByRole('article')).toHaveCSS('box-shadow', /0px 1px 0px 0px$/);
  await expect(balanced.getByRole('article')).toHaveCSS('box-shadow', /1px 2px 0px 0px$/);
  await expect(dimensional.getByRole('article')).toHaveCSS('box-shadow', /2px 3px 0px 0px$/);
  await layered.getByRole('button', { name: 'Dismiss' }).click();
  await expect(layered.getByRole('status')).toHaveCount(0);
  await layered.getByRole('button', { name: 'Show notification' }).click();
  await layered.getByRole('combobox', { name: 'Series' }).selectOption({ label: 'Paper City' });
  const edit = layered.getByRole('button', { name: 'Edit card' });
  await edit.click();
  const dialog = page.getByRole('dialog', { name: 'Edit card' });
  await expect(dialog).toHaveCSS('animation-name', 'ob-dialog-lift');
  await expect(dialog).toHaveCSS('animation-duration', '0.16s');
  const title = dialog.getByLabel('Title');
  await title.fill(' ');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(title).toBeFocused();
  await expect(title).toHaveAttribute('aria-invalid', 'true');
  await title.fill('City lights');
  await title.press('Enter');
  await expect(edit).toBeFocused();
  await expect(layered.getByRole('status')).toContainText('Card saved');
  await expect(layered.getByRole('article')).toContainText('City lights');
  await expect(balanced.getByRole('article')).toContainText('The Last Orbit');
  const details = layered.getByRole('button', { name: 'Details' });
  await details.click();
  const drawer = page.getByRole('dialog', { name: 'Series details' });
  await expect(drawer).toHaveCSS('animation-name', 'none');
  await expect(drawer).toContainText('City lights');
  await expect(drawer).toHaveCSS('box-shadow', /-1px 0px 0px 0px$/);
  const close = drawer.getByRole('button', { name: 'Close' });
  await expect(close).toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
  expect(await close.evaluate(el => getComputedStyle(el, '::after').content)).toBe('none');
  await page.keyboard.press('Escape');
  await expect(details).toBeFocused();
  await page.getByRole('button', { name: 'Reset samples' }).click();
  await expect(layered.getByRole('article')).toContainText('The Last Orbit');
  await expect(layered).toHaveAttribute('data-accent', 'amber');
  await expect(page.getByRole('slider', { name: 'Container dots' })).toHaveValue('0');
});

test('surface studio supports narrow screens, dark overlays and back navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${url}#styles`);
  const field = page.getByRole('region', { name: 'Exploration A' }).getByLabel('Search cards');
  await field.fill('Justice');
  await chooseExtra(page, '#surfaces');
  await page.getByRole('banner').getByLabel('Dark mode').check();
  const panel = page.getByRole('region', { name: 'Dimensional' });
  await panel.getByRole('button', { name: 'Edit card' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveCSS('color-scheme', 'dark');
  await dialog.getByLabel('Title').fill('X'.repeat(60));
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(panel.getByRole('article')).toContainText('X'.repeat(60));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goBack();
  await expect(field).toHaveValue('Justice');
});

test('feedback compares independent validation, cancellation and retry without sending anything', async ({ page }) => {
  await page.clock.install();
  await page.goto(`${url}#feedback`);
  const subtle = page.getByRole('region', { name: 'Subtle lift' });
  const lift = page.getByRole('region', { name: 'Soft lift' });
  await expect(subtle.getByText('Baseline')).toBeVisible();
  const email = subtle.getByLabel('Reader email');
  const send = subtle.getByRole('button', { name: 'Send list' });
  await send.click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription('Enter a reader email.');
  await email.fill('reader@example.test');
  await send.click();
  await expect(subtle.getByRole('button', { name: 'Sending…' })).toBeDisabled();
  await expect(subtle.getByRole('status')).toContainText('Sending');
  await subtle.getByRole('button', { name: 'Cancel' }).click();
  await page.clock.fastForward(2000);
  await expect(send).toBeFocused();
  await expect(subtle.getByRole('status')).toContainText('cancelled');
  await subtle.getByRole('switch').check();
  await send.click();
  await page.clock.fastForward(2000);
  await expect(subtle.getByRole('alert')).toContainText('Retry');
  await expect(subtle.getByRole('alert')).toHaveCSS('border-inline-start-width', '2px');
  await subtle.getByRole('button', { name: 'Retry' }).click();
  await page.clock.fastForward(2000);
  await expect(subtle.getByRole('status')).toContainText('sent to reader@example.test');
  await expect(lift.getByLabel('Reader email')).toHaveValue('');
  await expect(lift.getByRole('status')).toHaveCount(0);
});

test('paired submits show spinner and check by default, allow independent feedback and cancel pending resets', async ({ page }) => {
  await page.clock.install();
  await page.goto(`${url}#feedback`);
  const both = page.getByRole('button', { name: 'Try both' });
  const second = page.getByRole('region', { name: 'Soft lift' });
  await both.click();
  await expect(page.locator('.ob-feedback-spinner')).toHaveCount(2);
  await expect(both).toBeFocused();
  await expect(both).toBeDisabled();
  await page.clock.fastForward(1800);
  await expect(page.getByRole('button', { name: 'Sent', exact: true })).toHaveCount(2);
  await expect(page.locator('.ob-feedback-caption svg')).toHaveCount(2);
  await page.clock.fastForward(1400);
  await expect(page.getByRole('button', { name: 'Send again' })).toHaveCount(2);
  await second.getByLabel('Button feedback').selectOption('progress');
  await both.click();
  await expect(second.locator('.ob-feedback-progress')).toBeVisible();
  await expect(second.getByLabel('Button feedback')).toBeDisabled();
  await page.getByRole('button', { name: 'Reset samples' }).click();
  await page.clock.fastForward(3500);
  await expect(page.getByRole('button', { name: 'Send list' })).toHaveCount(2);
  await expect(second.getByLabel('Button feedback')).toHaveValue('spinner');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await both.click();
  await expect(second.locator('.ob-feedback-spinner')).toBeHidden();
  await expect(second.getByRole('button', { name: 'Sending…' })).toBeDisabled();
});

async function openMenuWithLift(trigger: Locator, distance: number) {
  const menu = trigger.locator('..').locator('.ob-menu');
  await expect(menu).toHaveCSS('display', 'none');
  // A closed menu has no layout box. Read its entrance before a short transition can finish.
  await menu.evaluate(el => {
    function recordLift(event: TransitionEvent) {
      if (event.target !== el || event.propertyName !== 'transform') return;
      el.removeEventListener('transitionrun', recordLift);
      const effect = el.getAnimations().find(a => a instanceof CSSTransition && a.transitionProperty === 'transform')?.effect;
      if (effect instanceof KeyframeEffect) {
        el.dataset.initialLift = String(new DOMMatrixReadOnly(String(effect.getKeyframes()[0].transform)).m42);
      }
    }
    el.addEventListener('transitionrun', recordLift);
  });
  await trigger.press('Enter');
  await expect(menu).toHaveAttribute('data-initial-lift', String(-distance));
}

test('feedback transitions keep menu and modal focus usable with and without motion', async ({ page }) => {
  await page.goto(`${url}#feedback`);
  for (const [name, duration, travel] of [['Subtle lift', '0.16s', 3], ['Soft lift', '0.22s', 6]] as const) {
    const sample = page.getByRole('region', { name });
    const trigger = sample.getByRole('button', { name: 'List actions' });
    await openMenuWithLift(trigger, travel);
    const menu = sample.getByRole('group', { name: 'List actions' });
    expect(await menu.evaluate(el => getComputedStyle(el).transitionDuration.split(',')[0])).toBe(duration);
    await expect(menu.getByRole('button', { name: 'Preview list' })).toBeFocused();
    await page.keyboard.press('Enter');
    const modal = page.getByRole('dialog', { name: 'Weekend reading' });
    await expect(modal).toBeVisible();
    const close = modal.getByRole('button', { name: 'Close' });
    await expect(close).toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
    expect(await close.evaluate(el => getComputedStyle(el, '::after').content)).toBe('none');
    expect(await modal.evaluate(el => getComputedStyle(el).transitionDuration.split(',')[0])).toBe(duration);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(modal).toHaveCSS('transition-duration', '0s');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(menu).toHaveCSS('transition-duration', '0s');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
});

test('type and spacing controls affect only the selected reading sample and reset together', async ({ page }) => {
  await page.goto(`${url}#typography`);
  const editorial = page.getByRole('region', { name: 'Editorial' });
  const desk = page.getByRole('region', { name: 'Desk view' });
  const title = editorial.getByRole('heading', { name: 'The Last Orbit' });
  const notes = editorial.getByRole('article');
  const original = await notes.evaluate(el => getComputedStyle(el).gap);
  await expect(title).toHaveCSS('font-family', /Outfit/);
  await expect(desk.getByRole('heading', { name: 'The Last Orbit' })).toHaveCSS('font-family', /IBM Plex Sans/);
  await editorial.getByLabel('Density').selectOption('compact');
  await editorial.getByRole('slider', { name: 'Heading weight' }).press('End');
  await editorial.getByRole('slider', { name: 'Body weight' }).press('End');
  await expect(title).toHaveCSS('font-weight', '700');
  await expect(notes).toHaveCSS('font-weight', '500');
  expect(await notes.evaluate(el => parseFloat(getComputedStyle(el).gap))).toBeLessThan(parseFloat(original));
  await expect(desk.getByRole('article')).toHaveCSS('font-weight', '450');
  await page.getByRole('button', { name: 'Reset samples' }).click();
  await expect(notes).toHaveCSS('gap', original);
  await expect(title).toHaveCSS('font-weight', '650');
  await expect(notes).toHaveCSS('font-weight', '400');
});

test('experiments and Extras work offline on narrow screens without replacing a saved comparison', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()); });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#styles`);
  await page.getByRole('banner').getByLabel('Dark mode').check();
  await page.getByLabel('Favorite name A').fill('Reading room');
  await page.getByRole('button', { name: 'Save favorite A' }).click();
  const saved = await page.evaluate(key => localStorage.getItem(key), STORAGE_KEY);
  expect(saved).toContain('Reading room');
  const indicator = page.getByRole('navigation', { name: 'Playground' });
  const extras = indicator.getByRole('button', { name: 'Extras' });
  await expect(indicator.getByRole('link')).toHaveCount(0);
  await extras.press('Enter');
  await expect(indicator.getByRole('link')).toHaveText(['Feedback and recovery', 'Gesture physics', 'Light mode logo', 'Progressive disclosure', 'Semantic zoom', 'Tooltips', 'Undo or confirm?', 'Dropdown', 'Feedback', 'Interaction studio', 'Motion', 'Navigation', 'Reference', 'Search & compare', 'Showcase', 'Style lab', 'Surface studio', 'Test bench', 'Touch studio', 'Turn alerts', 'Typography']);
  await page.keyboard.press('Tab');
  await expect(indicator.getByRole('link').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(extras).toBeFocused();
  await chooseExtra(page, '#logo');
  await expect(page.getByRole('button', { name: 'Indigo' })).toBeVisible();
  for (const hash of ['undo', 'zoom', 'disclosure', 'gestures', 'tooltips', 'recovery', 'surfaces', 'navigation', 'motion', 'dropdown', 'search-compare', 'test-bench', 'touch', 'turn-alerts', 'feedback', 'typography', 'reference']) {
    await chooseExtra(page, `#${hash}`);
    await expect(extras).toHaveAttribute('aria-expanded', 'false');
    await expect(activeExtra(page)).toHaveAttribute('href', `#${hash}`);
    await expect(page.getByRole('main').getByRole('heading', { level: 2 }).first()).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Earlier explorations' })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.getByRole('banner').getByLabel('Dark mode')).toBeChecked();
  }
  await page.goBack();
  await expect(activeExtra(page)).toHaveAttribute('href', '#typography');
  await page.setViewportSize({ width: 1440, height: 900 });
  await chooseExtra(page, '#styles');
  await expect(page.getByRole('button', { name: 'Load Reading room into A' })).toBeVisible();
  expect(await page.evaluate(key => localStorage.getItem(key), STORAGE_KEY)).toBe(saved);
  expect(errors).toEqual([]);
});

test('search and filter layouts keep the same results and recover from an empty search', async ({ page }) => {
  await page.goto(`${url}#search-compare`);
  const search = page.getByRole('searchbox', { name: 'Search series' });
  const results = page.getByRole('group', { name: 'Choose series to compare' });
  const filters = page.getByRole('group', { name: 'Series filters' });
  await page.getByRole('button', { name: 'Page 2' }).click();
  await search.fill('  NorthSTAR ');
  await expect(results.locator('strong')).toHaveText(['The Last Orbit', 'Signal / Noise', 'High Tide']);
  await filters.getByRole('button', { name: 'Unread' }).click();
  await expect(search).toHaveAccessibleDescription('2 of 9 series');
  const count = (await page.getByText('2 of 9 series', { exact: true }).boundingBox())!;
  const input = (await search.boundingBox())!;
  expect(count.y).toBeGreaterThanOrEqual(input.y);
  expect(count.y + count.height).toBeLessThanOrEqual(input.y + input.height);
  await page.getByRole('radio', { name: 'Menu', exact: true }).check();
  const menu = filters.getByRole('button', { name: 'Filters', exact: true });
  await menu.press('Enter');
  await expect(filters.getByRole('checkbox', { name: 'Unread' })).toBeChecked();
  await filters.getByRole('checkbox', { name: 'Has gaps' }).check();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(results.locator('strong')).toHaveText(['The Last Orbit']);
  await filters.getByRole('button', { name: 'Remove Unread filter' }).press('Enter');
  await expect(menu).toBeFocused();
  await expect(results.locator('strong')).toHaveText(['The Last Orbit', 'Signal / Noise']);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(search).toHaveAccessibleDescription('4 of 9 series');
  await search.fill('orchard');
  await expect(results).toContainText('No series match');
  await results.getByRole('button', { name: 'Show all series' }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveAccessibleDescription('9 of 9 series');
});

test('the chip limit keeps that many filters visible and preserves applied criteria in the menu', async ({ page }) => {
  await page.goto(`${url}#search-compare`);
  const count = page.getByRole('slider', { name: 'Filter count' });
  const limit = page.getByRole('combobox', { name: 'Collapse after' });
  const fit = page.getByRole('switch', { name: 'Fit one row' });
  const filters = page.getByRole('group', { name: 'Series filters' });
  const chips = filters.locator('button[aria-pressed]:visible');
  const more = filters.getByRole('button', { name: 'More filters' });
  const search = page.getByRole('searchbox', { name: 'Search series' });
  await fit.uncheck();
  await count.press('End');
  await limit.selectOption('5');
  await expect(chips).toHaveText([
    'Unread', 'Has gaps', '2026', 'Northstar Press', 'Field Notes Comics'
  ]);
  await filters.getByRole('button', { name: 'Northstar Press' }).click();
  await expect(search).toHaveAccessibleDescription('3 of 9 series');
  await limit.selectOption('3');
  await expect(chips).toHaveText(['Unread', 'Has gaps', '2026']);
  await more.press('Enter');
  await expect(filters.getByRole('checkbox')).toHaveCount(9);
  await expect(filters.getByRole('checkbox', { name: 'Northstar Press' })).toBeChecked();
  await filters.getByRole('checkbox', { name: '2025' }).check();
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await expect(search).toHaveAccessibleDescription('1 of 9 series');
  await filters.getByRole('button', { name: 'Remove 2025 filter' }).press('Enter');
  await expect(more).toBeFocused();
  await expect(search).toHaveAccessibleDescription('3 of 9 series');
  await limit.selectOption('none');
  await expect(more).toHaveCount(0);
  await expect(filters.getByRole('button', { name: 'Northstar Press' })).toHaveAttribute('aria-pressed', 'true');
  await expect(chips).toHaveCount(12);
  await count.press('Home');
  await expect(search).toHaveAccessibleDescription('9 of 9 series');
});

test('row fitting reserves space for More filters, reflows and respects an independent cap', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${url}#search-compare`);
  await page.evaluate(() => document.fonts.ready);
  const count = page.getByRole('slider', { name: 'Filter count' });
  const limit = page.getByRole('combobox', { name: 'Collapse after' });
  const fit = page.getByRole('switch', { name: 'Fit one row' });
  const filters = page.getByRole('group', { name: 'Series filters' });
  const chips = filters.locator('button[aria-pressed]:visible');
  const more = filters.getByRole('button', { name: 'More filters' });
  await limit.selectOption('none');
  await fit.check();
  await count.press('End');
  await expect(more).toBeVisible();
  const wide = await chips.count();
  expect(wide).toBeGreaterThan(1);
  await page.setViewportSize({ width: 320, height: 740 });
  await expect.poll(() => chips.count()).toBeLessThan(wide);
  const first = (await chips.first().boundingBox())!;
  const last = (await more.boundingBox())!;
  expect(last.y).toBeCloseTo(first.y, 0);
  expect(last.x + last.width).toBeLessThanOrEqual(320);
  await chips.last().press('Tab');
  await expect(more).toBeFocused();
  const chip = (await chips.last().boundingBox())!;
  const ring = await more.evaluate(el => {
    const css = getComputedStyle(el);
    return parseFloat(css.outlineWidth) + parseFloat(css.outlineOffset);
  });
  expect(last.x - ring).toBeGreaterThan(chip.x + chip.width);
  await count.press('Home');
  await expect(chips).toHaveCount(3);
  await expect(more).toBeHidden();
  await count.press('End');
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(chips).toHaveCount(wide);
  await limit.selectOption('1');
  await expect(chips).toHaveCount(1);
  await page.getByRole('radio', { name: 'Menu', exact: true }).check();
  await expect(fit).toBeDisabled();
  await expect(limit).toBeDisabled();
  await filters.getByRole('button', { name: 'Filters', exact: true }).click();
  await expect(filters.getByRole('checkbox')).toHaveCount(12);
  await page.keyboard.press('Escape');
  await page.getByRole('radio', { name: 'Chips' }).check();
  await expect(chips).toHaveCount(1);
});

test('turning Momentum off interrupts an in-flight search focus cue without losing input', async ({ page }) => {
  await page.goto(`${url}#search-compare`);
  const search = page.getByRole('searchbox', { name: 'Search series' });
  const shadows = () => search.evaluate(el => el.getAnimations().filter(animation =>
    animation instanceof CSSTransition && animation.transitionProperty === 'box-shadow').length);
  await search.evaluate(el => el.style.setProperty('--ob-select', '10s'));
  await search.fill('Northstar');
  await expect.poll(shadows).toBe(1);
  await page.getByRole('switch', { name: 'Momentum' }).evaluate((el: HTMLInputElement) => el.click());
  await expect.poll(shadows).toBe(0);
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('Northstar');
});

test('a series pick commits once and the table keeps the same selection across layouts', async ({ page }) => {
  await page.goto(`${url}#search-compare`);
  const picker = page.getByRole('combobox', { name: 'Add a series' });
  const table = page.getByRole('table', { name: 'Series comparison' });
  await page.getByRole('switch', { name: 'Differences only' }).check();
  await expect(table.getByRole('rowheader', { name: 'Publisher' })).toHaveCount(0);
  await picker.fill('field notes');
  const option = page.getByRole('option', { name: /Paper City/ });
  const titleOnly = page.getByRole('option', { name: 'The Ferry Home', exact: true });
  await expect(option).toContainText('Field Notes Comics');
  await expect(titleOnly).toHaveText('The Ferry Home');
  expect((await titleOnly.boundingBox())!.height).toBeLessThan((await option.boundingBox())!.height);
  await picker.press('ArrowDown');
  await expect(picker).toHaveAttribute('aria-activedescendant', (await option.getAttribute('id'))!);
  await picker.press('ArrowDown');
  await expect(picker).toHaveAttribute('aria-activedescendant', (await titleOnly.getAttribute('id'))!);
  await picker.press('Escape');
  await expect(picker).toBeFocused();
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  await expect(table).not.toContainText('The Ferry Home');
  await page.getByRole('radio', { name: 'Titles' }).check();
  await picker.fill('paper');
  await expect(option).toHaveText('Paper City');
  await picker.press('Enter');
  await expect(picker).toHaveValue('');
  await expect(table.getByRole('rowheader', { name: 'Publisher' })).toBeVisible();
  await picker.fill('paper');
  await expect(page.getByText('No matching series.')).toBeVisible();
  await picker.press('Tab');
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('radio', { name: 'Rows' }).check();
  await expect(table.getByRole('rowheader')).toHaveCount(3);
  await expect(table.getByRole('row', { name: /Paper City/ })).toContainText('Field Notes Comics');
  await table.getByRole('button', { name: /Remove Paper City/ }).press('Enter');
  await expect(table.getByRole('button', { name: /Remove Signal/ })).toBeFocused();
  await expect(table.getByRole('columnheader', { name: 'Publisher' })).toHaveCount(0);
  await page.getByRole('button', { name: /The Last Orbit Northstar/ }).click();
  await expect(page.getByRole('switch', { name: 'Differences only' })).toBeDisabled();
  await expect(table.getByRole('rowheader')).toHaveCount(1);
  await table.getByRole('button', { name: /Remove Signal/ }).click();
  await expect(picker).toBeFocused();
  await expect(table).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset samples' }).click();
  await expect(table.getByRole('button')).toHaveCount(2);
  await expect(page.getByRole('radio', { name: 'Columns' })).toBeChecked();
});

test('the comparison keeps its labels on one line and pinned when new columns overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto(`${url}#search-compare`);
  await page.evaluate(() => document.fonts.ready);
  const table = page.getByRole('table', { name: 'Series comparison' });
  const label = table.getByRole('rowheader', { name: 'Publisher' });
  const scroll = page.getByRole('region', { name: 'Series comparison' });
  await expect(label).toHaveCSS('box-shadow', 'none');
  const before = (await label.boundingBox())!;
  const picker = page.getByRole('combobox', { name: 'Add a series' });
  for (const name of ['Paper City', 'Night Orchard', 'High Tide']) {
    await picker.fill(name);
    await picker.press('Enter');
  }
  await expect(table.getByRole('button', { name: /Remove High Tide/ })).toBeInViewport();
  await expect(label).not.toHaveCSS('box-shadow', 'none');
  await expect(label).not.toHaveCSS('border-inline-end-color', 'rgba(0, 0, 0, 0)');
  const after = (await label.boundingBox())!;
  expect(after.x).toBeCloseTo(before.x, 0);
  expect(after.width).toBeCloseTo(before.width, 0);
  expect(await label.evaluate(el => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getClientRects().length;
  })).toBe(1);
  await scroll.evaluate(el => el.scrollLeft = 0);
  await expect(label).toHaveCSS('box-shadow', 'none');
  await expect(label).toHaveCSS('border-inline-end-color', 'rgba(0, 0, 0, 0)');
  await scroll.evaluate(el => el.scrollLeft = 40);
  await expect(label).not.toHaveCSS('box-shadow', 'none');
  expect((await label.boundingBox())!.x).toBeCloseTo(before.x, 0);
});

test.describe('narrow comparison', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 }, reducedMotion: 'reduce' });

  test('row and column edges follow their own scroll axes while the corner stays pinned', async ({ page }) => {
    await page.goto(`${url}#search-compare`);
    const picker = page.getByRole('combobox', { name: 'Add a series' });
    for (const title of ['Paper City', 'High Tide', 'Winter Radio', 'Night Orchard']) {
      await picker.fill(title);
      await picker.press('Enter');
    }
    await page.getByRole('radio', { name: 'Rows' }).check();
    const scroll = page.getByRole('region', { name: 'Series comparison' });
    const header = scroll.locator('thead');
    const corner = header.getByRole('columnheader', { name: 'Series', exact: true });
    await scroll.scrollIntoViewIfNeeded();
    const start = await corner.boundingBox();
    await expect(header).toHaveCSS('box-shadow', 'none');
    await scroll.evaluate(el => el.scrollTop = 100);
    await expect(header).not.toHaveCSS('box-shadow', 'none');
    await expect(corner).toHaveCSS('box-shadow', 'none');
    await scroll.evaluate(el => el.scrollLeft = 80);
    await expect(corner).not.toHaveCSS('box-shadow', 'none');
    await expect(header).not.toHaveCSS('box-shadow', 'none');
    expect(await corner.boundingBox()).toEqual(start);
    await scroll.evaluate(el => el.scrollTop = 0);
    await expect(header).toHaveCSS('box-shadow', 'none');
    await expect(corner).not.toHaveCSS('box-shadow', 'none');
  });

  test('touch can add another series without widening the page', async ({ page }) => {
    await page.goto(`${url}#search-compare`);
    await page.getByRole('button', { name: 'Compare (2)' }).tap();
    await page.getByRole('button', { name: 'Series options' }).tap();
    await page.getByRole('option', { name: /Paper City/ }).tap();
    const table = page.getByRole('table', { name: 'Series comparison' });
    await expect(table.getByRole('button', { name: /Remove Paper City/ })).toBeInViewport();
    await expect(page.getByRole('switch', { name: 'Momentum' })).toBeDisabled();
    await page.getByRole('switch', { name: 'Dark mode' }).tap();
    await expect(table.getByRole('button')).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});

test('touch studio shares a reversible bookmark and leaves room after the opt-in label', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 960 });
  await page.goto(`${url}#touch`);
  const icon = page.getByRole('group', { name: 'Before' }).getByRole('button', { name: 'Bookmark' });
  const labeled = page.getByRole('group', { name: '0.7.1' }).getByRole('button', { name: 'Bookmark' });
  await expect(icon).toHaveText('');
  await expect(labeled).toHaveText('Bookmark');
  await page.evaluate(() => document.fonts.ready);
  for (const dir of ['rtl', 'ltr']) {
    await page.evaluate(direction => document.documentElement.dir = direction, dir);
    const { start, end } = await labeled.evaluate(button => {
      const box = button.getBoundingClientRect();
      const icon = button.querySelector('path')!.getBoundingClientRect();
      const text = button.querySelector('.label')!.getBoundingClientRect();
      return button.matches(':dir(rtl)')
        ? { start: box.right - icon.right, end: text.left - box.left }
        : { start: icon.left - box.left, end: box.right - text.right };
    });
    expect(end).toBeGreaterThanOrEqual(12);
    expect(end).toBeCloseTo(start, 0);
  }
  await icon.focus();
  await expect(page.getByRole('tooltip')).toHaveText('Save your place');
  await icon.press('Escape');
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await expect(icon).toBeFocused();
  await expect(labeled).toHaveAttribute('aria-pressed', 'false');
  await icon.press('Space');
  await expect(labeled).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('tooltip')).toHaveText('Remove bookmark');
  await page.getByRole('button', { name: 'Reset trial' }).click();
  await expect(icon).toHaveAttribute('aria-pressed', 'false');

  await page.getByRole('link', { name: 'Size preview' }).click();
  const frame = page.frameLocator('iframe[title="Design playground"]');
  await frame.getByRole('group', { name: '0.7.1' }).getByRole('button', { name: 'Next page' }).click();
  await expect(frame.getByText('Last input: mouse · Hover: yes')).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Touch input' })).toHaveCount(0);
});

test('touch studies keep the selected example through history and the size preview', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(`${url}#touch`);
  const study = page.getByRole('combobox', { name: 'Study' });
  await page.getByRole('banner').getByRole('switch', { name: 'Dark mode' }).check();
  for (const [path, label] of [
    ['weight/bottom-nav', 'BottomNav'], ['weight/carousel', 'Carousel'],
    ['weight/segments', 'Segmented controls'], ['weight/switch', 'Switch'],
    ['weight/side-nav', 'SideNav'], ['weight/stepper', 'Stepper'],
    ['weight/reorder', 'ReorderableList'], ['weight/pagination', 'Pagination'],
    ['fluid/underline', 'TopNav underline'], ['fluid/bottom-nav', 'BottomNav underline'],
    ['fluid/dot', 'Carousel dot'], ['fluid/pulse', 'Stepper pulse'],
    ['direction', 'Directional press'], ['controls', 'Drag controls'], ['navigation', 'Swipe navigation']
  ]) {
    await study.selectOption({ label });
    await expect(page).toHaveURL(`${url}#touch/${path}`);
    await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible();
    await expect(activeExtra(page)).toHaveAttribute('href', '#touch');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
  await page.goBack();
  await expect(study).toHaveValue('#touch/controls');
  await page.getByRole('link', { name: 'Size preview' }).click();
  const preview = page.frameLocator('iframe[title="Design playground"]');
  await expect(preview.getByRole('combobox', { name: 'Study' })).toHaveValue('#touch/controls');
  await expect(preview.getByRole('banner').getByRole('switch', { name: 'Dark mode' })).toBeChecked();
});

test('weight changes the traveling marker but not the selected row, step or page', async ({ page }) => {
  async function travel(track: Locator, vertical: boolean) {
    return track.evaluate(async (el, vertical) => {
      const animations = el.getAnimations({ subtree: true });
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = Number(animation.effect!.getTiming().duration) * .3;
      }
      await new Promise(requestAnimationFrame);
      const face = getComputedStyle(el, '::before');
      const matrix = new DOMMatrixReadOnly(face.transform);
      const xs = Array.from(face.clipPath.matchAll(/([\d.]+)% [\d.]+%/g), m => Number(m[1]));
      const circle = face.clipPath.match(/^circle\(([\d.]+)px/);
      const width = xs.length ? (Math.max(...xs) - Math.min(...xs)) * parseFloat(face.width) / 100
        : circle ? Number(circle[1]) * 2 : parseFloat(face.width);
      const result = { length: vertical ? parseFloat(face.height) * matrix.d : width * matrix.a, pulse: face.maskImage };
      animations.forEach(animation => animation.finish());
      return result;
    }, vertical);
  }

  for (const [kind, selector] of [
    ['side-nav', '.ob-vertical'], ['stepper', '.ob-stepper'], ['pagination', '.ob-pagination']
  ]) {
    await page.goto(`${url}#touch/weight/${kind}`);
    const vertical = kind === 'side-nav';
    const track = page.locator('.tracks').locator(selector);
    const choices = track.getByRole(vertical ? 'link' : 'button');
    const active = track.locator('[aria-current=page], [aria-pressed=true]');
    await page.getByRole('switch', { name: 'Slow motion' }).check();
    await choices.last().press('Enter');
    const weighted = await travel(track, vertical);
    await page.getByRole('switch', { name: 'Weight transfer' }).uncheck();
    await expect(active).toHaveText(await choices.last().innerText());
    await choices.first().press('Enter');
    const normal = await travel(track, vertical);
    expect(weighted.length).toBeGreaterThan(normal.length);
    if (kind === 'stepper') {
      expect(weighted.length).toBeGreaterThan(normal.length * 1.5);
      expect(weighted.pulse).toContain('linear-gradient');
      expect(normal.pulse).toBe('none');
    }
  }
});

test('Pulled underlines reverse from the end link without folding or jumping back', async ({ page }) => {
  for (const kind of ['underline', 'bottom-nav']) {
    await page.goto(`${url}#touch/fluid/${kind}`);
    const nav = page.getByRole('group', { name: 'Pulled', exact: true }).getByRole('navigation');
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
      // Return on the landing frame, before another frame can clear stale ink.
      const outward = await go(2);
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
  }
});

test('Play both and direct step changes keep all slots and labels stationary', async ({ page }) => {
  await page.goto(`${url}#touch/fluid/pulse`);
  const pair = page.locator('.fluid-pair');
  const buttons = pair.locator('.ob-stepper button');
  const positions = () => buttons.evaluateAll(items => items.map(button => {
    const slot = button.querySelector('.ob-step-dot')!.getBoundingClientRect();
    const label = document.createRange();
    label.selectNodeContents(button.lastChild!);
    const text = label.getBoundingClientRect();
    return [slot.x, slot.y, text.x, text.y, text.width];
  }));
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('switch', { name: 'Slow motion' }).check();
  const start = await positions();
  await page.getByRole('button', { name: 'Play both' }).click();
  await expect(pair.locator('[aria-pressed=true]')).toHaveText(['Read', 'Read']);
  expect(await positions()).toEqual(start);
  await buttons.last().click();
  await expect(pair.locator('[aria-pressed=true]')).toHaveText(['Discuss', 'Discuss']);
  expect(await positions()).toEqual(start);
  await pair.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
  expect(await positions()).toEqual(start);
});

test('shorter Stepper details do not move the timeline at the bottom of the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto(`${url}#touch/weight/stepper`);
  const steps = page.locator('.ob-stepper');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  const start = await steps.boundingBox();
  await steps.getByRole('button', { name: 'Read', exact: true }).click();
  await expect(page.locator('.step-status > :visible')).toContainText('Step 2 of 3');
  expect(await steps.boundingBox()).toEqual(start);
});

test('the moving pulse and its connector paint on the same row at fractional offsets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${url}#touch/fluid/pulse`);
  const steps = page.getByRole('group', { name: 'Pulled', exact: true }).getByRole('group', { name: 'Book club' });
  await page.evaluate(() => document.fonts.ready);
  // The two CSS centers agree even when rasterization snaps only the connector.
  await page.addStyleTag({ content: '.fluid-pair .ob-stepper::before { background:red } .fluid-pair .ob-stepper::after { background:lime }' });
  await steps.evaluate(el => {
    const y = el.getBoundingClientRect().top;
    el.style.top = `${Math.floor(y) + .375 - y}px`;
  });
  await page.getByRole('switch', { name: 'Slow motion' }).check();
  await steps.getByRole('button', { name: 'Discuss' }).press('Enter');
  await steps.evaluate(el => {
    for (const move of el.getAnimations({ subtree: true })) {
      move.pause();
      move.currentTime = Number(move.effect!.getTiming().duration) * .3;
    }
  });
  const [pulse, rail] = await page.evaluate(async image => {
    const bytes = Uint8Array.from(atob(image), c => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const { width, height } = bitmap;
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
  }, (await steps.screenshot()).toString('base64'));
  expect(Math.abs(pulse - rail)).toBeLessThan(.1);
});

test('paired indicators share the destination and stop in place when motion is disabled', async ({ page }) => {
  for (const kind of ['underline', 'bottom-nav', 'pulse']) {
    await page.goto(`${url}#touch/fluid/${kind}`);
    const pair = page.locator('.fluid-pair');
    const pulled = pair.getByRole('group', { name: 'Pulled', exact: true });
    const targets = pair.getByRole(kind === 'pulse' ? 'button' : 'link');
    const selected = pair.locator('[aria-current=page], [aria-pressed=true]');
    const clip = () => pulled.locator('nav, .ob-stepper').evaluate((el, pseudo) =>
      getComputedStyle(el, pseudo).clipPath, kind === 'pulse' ? '::before' : '::after');
    const rest = await clip();
    await page.getByRole('switch', { name: 'Slow motion' }).check();
    await page.getByRole('button', { name: 'Play both' }).click();
    const middle = kind === 'pulse' ? 'Read' : 'Lists';
    await expect(selected).toHaveText([middle, middle]);
    await expect.poll(clip).toContain('polygon');
    await targets.first().press('Enter');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const first = kind === 'pulse' ? 'Recap' : 'Books';
    await expect(selected).toHaveText([first, first]);
    await expect(targets.first()).toBeFocused();
    await expect.poll(clip).toBe(rest);
    await expect(page.getByRole('switch', { name: 'Slow motion' })).toBeDisabled();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
});

test.describe('touch studio on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  async function touchInput(page: Page) {
    const input = await page.context().newCDPSession(page);
    return (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', point?: { x: number; y: number }) =>
      input.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
  }

  test('button feedback precedes activation, cancels cleanly and leaves no false selection', async ({ page }) => {
    await page.goto(`${url}#touch`);
    const promoted = page.getByRole('group', { name: '0.7.1' });
    const next = promoted.getByRole('button', { name: 'Next page' });
    const previous = promoted.getByRole('button', { name: 'Previous' });
    const reading = page.getByRole('slider', { name: 'Page' });
    const depth = () => next.evaluate(button => getComputedStyle(button, '::after').boxShadow);
    const neutral = await previous.evaluate(button => getComputedStyle(button).backgroundColor);
    const touch = await touchInput(page);
    const box = (await next.boundingBox())!;
    await touch('touchStart', { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    await expect.poll(depth).toContain('inset');
    await expect(reading).toHaveValue('12');
    await touch('touchCancel');
    await expect.poll(depth).not.toContain('inset');
    await expect(reading).toHaveValue('12');

    await next.tap();
    await expect(reading).toHaveValue('13');
    await previous.tap();
    await expect(reading).toHaveValue('12');
    await expect(previous).toHaveCSS('background-color', neutral);
    await promoted.getByRole('button', { name: 'Bookmark' }).tap();
    await expect(page.getByRole('button', { name: 'Bookmark', pressed: true })).toHaveCount(2);
  });

  test('directional press moves the face toward contact, not the target or page count', async ({ page }) => {
    await page.goto(`${url}#touch/direction`);
    const sample = page.getByRole('group', { name: 'Directional', exact: true });
    const button = sample.getByRole('button', { name: 'Next page' });
    await page.evaluate(() => document.fonts.ready);
    const box = (await button.boundingBox())!;
    const touch = await touchInput(page);
    const offset = () => button.evaluate(el => parseFloat(getComputedStyle(el, '::after').translate));
    for (const edge of [-1, 1]) {
      await touch('touchStart', { x: box.x + box.width * (.5 + .35 * edge), y: box.y + box.height / 2 });
      await expect.poll(async () => edge * await offset()).toBeGreaterThan(1);
      expect(await button.boundingBox()).toEqual(box);
      await touch('touchCancel');
      await expect.poll(offset).toBe(0);
    }
    await expect(page.getByText('Page 12 of 100')).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await touch('touchStart', { x: box.x + 10, y: box.y + 12 });
    expect(await offset()).toBe(0);
    await touch('touchEnd');
    await expect(page.getByText('Page 13 of 100')).toBeVisible();
  });

  test('switch drag previews, cancels and commits once without consuming the next tap', async ({ page }) => {
    await page.goto(`${url}#touch/controls`);
    const bold = page.getByRole('switch', { name: 'Bold text' });
    const sample = page.getByText('The tide turned at dusk.');
    const thumb = () => bold.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el, '::before').transform).m41);
    const touch = await touchInput(page);
    const box = (await bold.boundingBox())!;
    const at = (offset: number) => ({ x: box.x + offset, y: box.y + box.height / 2 });
    await touch('touchStart', at(12));
    await touch('touchMove', at(23));
    await expect.poll(thumb).toBeCloseTo(11, 0);
    await expect(bold).not.toBeChecked();
    await expect(sample).toHaveCSS('font-weight', '400');
    await touch('touchCancel');
    await expect.poll(thumb).toBe(0);
    await expect(bold).not.toBeChecked();

    await touch('touchStart', at(12));
    await touch('touchMove', at(26));
    await touch('touchEnd');
    await expect(bold).toBeChecked();
    await expect(sample).toHaveCSS('font-weight', '700');
    await bold.tap();
    await expect(bold).not.toBeChecked();
  });

  test('segment drag reverses before release and keeps the selection when changing modes', async ({ page }) => {
    await page.goto(`${url}#touch/controls`);
    const medium = page.getByRole('radio', { name: 'Medium' });
    const small = page.getByRole('radio', { name: 'Small' });
    const position = () => page.locator('.preferences .ob-segment-ink').evaluate(el =>
      Number(getComputedStyle(el).getPropertyValue('--ob-segment-start')));
    const touch = await touchInput(page);
    const center = (await medium.boundingBox())!;
    const step = center.x - (await small.boundingBox())!.x;
    const at = (offset: number) => ({
      x: center.x + center.width / 2 + step * offset, y: center.y + center.height / 2
    });
    await touch('touchStart', at(0));
    await touch('touchMove', at(.6));
    await expect.poll(position).toBeCloseTo(1.6, 1);
    await touch('touchMove', at(-.7));
    await expect.poll(position).toBeCloseTo(.3, 1);
    await expect(medium).toBeChecked();
    await touch('touchEnd');
    await expect(small).toBeChecked();
    await expect.poll(position).toBe(0);
    await page.getByRole('checkbox', { name: 'Follow drag' }).tap();
    await expect(small).toBeChecked();
    await small.press('ArrowRight');
    await expect(medium).toBeChecked();
  });

  function underlinePosition(nav: Locator) {
    return nav.evaluate(el => {
      const style = getComputedStyle(el, '::after');
      return new DOMMatrixReadOnly(style.transform).m41 / parseFloat(style.width);
    });
  }

  test('swipe shapes redistribute the same moving underline and return to the plain stroke', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(`${url}#touch/navigation`);
    const nav = page.getByRole('navigation', { name: 'Comic Desk' });
    const track = page.getByRole('group', { name: 'Comic Desk pages' });
    const clip = () => nav.evaluate(el => getComputedStyle(el, '::after').clipPath);
    await page.evaluate(() => document.fonts.ready);
    const initial = (await track.boundingBox())!;
    const rest = await clip();
    const touch = await touchInput(page);
    async function halfway(name: string) {
      await page.getByRole('radio', { name, exact: true }).tap();
      const box = (await track.boundingBox())!;
      expect(box.y).toBeCloseTo(initial.y, 0);
      const start = { x: box.x + box.width * .75, y: box.y + box.height / 2 };
      await touch('touchStart', start);
      await touch('touchMove', { ...start, x: start.x - box.width / 2 });
      await expect.poll(() => underlinePosition(nav)).toBeCloseTo(.5, 2);
      const path = await clip();
      await touch('touchMove', start);
      await expect.poll(() => underlinePosition(nav)).toBeCloseTo(0, 2);
      await touch('touchCancel');
      await expect.poll(clip).toBe(rest);
      return path;
    }
    function shape(path: string) {
      const points = Array.from(path.matchAll(/([\d.]+)% ([\d.]+)%/g), m => ({ x: +m[1], y: +m[2] }));
      const left = Math.min(...points.map(p => p.x));
      const height = (leading: boolean) => Math.max(...points.filter(p => (p.x > 50) === leading).map(p => p.y - 50));
      return { left, head: height(true), tail: height(false) };
    }
    expect(await halfway('Plain')).toBe(rest);
    const taper = shape(await halfway('Taper'));
    const full = shape(await halfway('Full'));
    const trail = shape(await halfway('Trail'));
    expect(taper.head).toBeGreaterThan(taper.tail);
    expect(full.head).toBeGreaterThan(taper.head);
    expect(trail.left).toBeLessThan(taper.left);
    await expect(nav.locator('[aria-current=page]')).toHaveText('Books');
    await page.getByRole('button', { name: 'Reset trial' }).tap();
    await expect(page.getByRole('radio', { name: 'Full', exact: true })).toBeChecked();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.getByRole('radio', { name: 'Plain' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Trail' })).toBeDisabled();
  });

  test('the live underline previews a swipe without committing a cancelled destination', async ({ page }) => {
    await page.goto(`${url}#touch/navigation`);
    const nav = page.getByRole('navigation', { name: 'Comic Desk' });
    const track = page.getByRole('group', { name: 'Comic Desk pages' });
    const active = nav.locator('[aria-current=page]');
    const underline = () => underlinePosition(nav);
    const touch = await touchInput(page);
    const box = (await track.boundingBox())!;
    const at = (fraction: number) => ({ x: box.x + fraction * box.width, y: box.y + box.height / 2 });
    await touch('touchStart', at(.8));
    await touch('touchMove', at(.4));
    await expect.poll(underline).toBeCloseTo(.4, 1);
    await touch('touchMove', at(.6));
    await expect.poll(underline).toBeCloseTo(.2, 1);
    await expect(active).toHaveText('Books');
    await touch('touchCancel');
    await expect.poll(underline).toBeCloseTo(0, 2);
    await expect(active).toHaveText('Books');

    await page.getByRole('switch', { name: 'Live underline' }).tap();
    await touch('touchStart', at(.8));
    await touch('touchMove', at(.2));
    await expect.poll(() => track.evaluate(el =>
      new DOMMatrixReadOnly(getComputedStyle(el.firstElementChild!).transform).m41
    )).toBeLessThan(-box.width / 2);
    expect(await underline()).toBe(0);
    await touch('touchEnd');
    await expect(active).toHaveText('Lists');
    await expect.poll(underline).toBeCloseTo(1, 2);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await nav.getByRole('link', { name: 'Notes' }).press('Enter');
    await expect(active).toHaveText('Notes');
    await expect(page).toHaveURL(`${url}#touch/navigation`);
  });

  for (const kind of ['bottom-nav', 'carousel']) {
    test(`${kind} transfers weight during the swipe, not after the selection`, async ({ page }) => {
      await page.goto(`${url}#touch/weight/${kind}`);
      const dots = kind === 'carousel';
      const marker = dots ? page.getByRole('group', { name: 'Choose a view' }) :
        page.getByRole('navigation', { name: 'Comic Desk' });
      const active = marker.locator('[aria-current=page], [aria-pressed=true]');
      const clip = () => marker.evaluate((el, pseudo) => getComputedStyle(el, pseudo).clipPath, dots ? '::before' : '::after');
      const rest = await clip();
      const track = page.getByRole('group', { name: 'Comic Desk pages' });
      const box = (await track.boundingBox())!;
      const at = (fraction: number) => ({ x: box.x + box.width * fraction, y: box.y + box.height / 2 });
      const touch = await touchInput(page);
      await touch('touchStart', at(.8));
      await touch('touchMove', at(.2));
      await expect.poll(clip).toContain('polygon');
      await expect(active).toHaveAccessibleName(/Books/);
      await touch('touchEnd');
      await expect(active).toHaveAccessibleName(/Lists/);
      await expect.poll(clip).toBe(rest);

      await page.getByRole('switch', { name: 'Weight transfer' }).tap();
      await touch('touchStart', at(.2));
      await touch('touchMove', at(.7));
      await expect.poll(() => track.evaluate(el =>
        -new DOMMatrixReadOnly(getComputedStyle(el.firstElementChild!).transform).m41 / el.clientWidth
      )).toBeCloseTo(.5, 1);
      expect(await clip()).toBe(rest);
      await touch('touchCancel');
      await expect(active).toHaveAccessibleName(/Lists/);
    });
  }

  test('the pulled dot narrows and reverses its rounded trail without bending or selecting early', async ({ page }) => {
    await page.goto(`${url}#touch/fluid/dot`);
    const sample = page.getByRole('group', { name: 'Pulled', exact: true });
    const dots = sample.getByRole('group', { name: 'Choose a book' });
    const active = dots.getByRole('button', { pressed: true });
    const box = (await sample.getByRole('group', { name: 'Books', exact: true }).boundingBox())!;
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
    await expect(active).toHaveAccessibleName(/The Last Orbit/);
    await touch('touchCancel');
    await expect.poll(shape).toBe(rest);
    await expect(active).toHaveAccessibleName(/The Last Orbit/);
  });

  test('a weighted drag reshapes the switch and segment without selecting either early', async ({ page }) => {
    await page.goto(`${url}#touch/weight/switch`);
    const touch = await touchInput(page);
    const bold = page.getByRole('switch', { name: 'Bold text' });
    const weight = page.getByRole('switch', { name: 'Weight transfer' });
    const box = (await bold.boundingBox())!;
    const thumb = () => bold.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el, '::before').transform).d);
    const point = (offset: number) => ({ x: box.x + offset, y: box.y + box.height / 2 });
    await touch('touchStart', point(12));
    await touch('touchMove', point(21));
    await expect.poll(thumb).toBeGreaterThan(1);
    await expect(bold).not.toBeChecked();
    await touch('touchMove', point(29));
    await touch('touchEnd');
    await expect(bold).toBeChecked();
    await expect.poll(thumb).toBe(1);
    await weight.tap();
    await expect(bold).toBeChecked();

    await page.getByRole('combobox', { name: 'Study' }).selectOption({ label: 'Segmented controls' });
    const medium = page.getByRole('radio', { name: 'Medium' });
    const center = (await medium.boundingBox())!;
    const step = (await page.getByRole('radio', { name: 'Large' }).boundingBox())!.x - center.x;
    const at = (stop: number) => ({ x: center.x + center.width / 2 + stop * step, y: center.y + center.height / 2 });
    const ink = page.locator('.preferences .ob-segment-ink');
    const width = () => ink.evaluate(el => {
      const style = getComputedStyle(el);
      return 3 - Number(style.getPropertyValue('--ob-segment-start')) - Number(style.getPropertyValue('--ob-segment-end'));
    });
    await touch('touchStart', at(0));
    await touch('touchMove', at(.5));
    await expect.poll(width).toBeGreaterThan(1.1);
    await expect(medium).toBeChecked();
    await touch('touchCancel');
    await expect.poll(width).toBeCloseTo(1, 2);
    await expect(medium).toBeChecked();
  });

  test('a lifted title returns on cancellation and lands in the chosen slot on drop', async ({ page }) => {
    await page.goto(`${url}#touch/weight/reorder`);
    const list = page.getByRole('list', { name: 'Reading order' });
    const rows = list.getByRole('listitem');
    const grip = list.getByRole('button', { name: 'Move The Last Orbit', exact: true });
    const lift = page.getByRole('switch', { name: 'Lift and drop' });
    const touch = await touchInput(page);
    const box = (await grip.boundingBox())!;
    const target = (await rows.nth(2).boundingBox())!;
    const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const end = { x: start.x, y: target.y + target.height / 2 };
    await touch('touchStart', start);
    const rise = () => grip.evaluate(el => getComputedStyle(el.closest('li')!, '::before').translate);
    await expect.poll(rise).toBe('0px -4px');
    expect(await grip.boundingBox()).toEqual(box);
    await touch('touchMove', end);
    await expect(rows.first()).toHaveAttribute('data-held', '');
    await touch('touchCancel');
    await expect(list.locator('[data-held]')).toHaveCount(0);
    await expect(rows.first()).toContainText('The Last Orbit');
    await touch('touchStart', start);
    await expect.poll(rise).toBe('0px -4px');
    await touch('touchMove', end);
    await touch('touchEnd');
    await expect(rows.nth(2)).toContainText('The Last Orbit');
    await expect(list.locator('[data-raised]')).toHaveCount(0);
    await lift.tap();
    await expect(rows.nth(2)).toContainText('The Last Orbit');
    await grip.press('ArrowUp');
    await expect(grip).toBeFocused();
    await expect(rows.nth(1)).toContainText('The Last Orbit');
  });
});

test('touch simulator converts mouse input independently of the viewport and keeps the same book', async ({ page }) => {
  await openTouchPreview(page);
  const toggle = page.getByRole('switch', { name: 'Touch input' });
  const frame = page.frameLocator('iframe[title="Design playground"]');
  const reading = frame.getByRole('slider', { name: 'Page' });
  const next = frame.getByRole('group', { name: '0.7.1' }).getByRole('button', { name: 'Next page' });
  const capabilities = () => reading.evaluate(() => [
    innerWidth, navigator.maxTouchPoints, matchMedia('(hover: none) and (pointer: coarse)').matches
  ]);
  await expect.poll(capabilities).toEqual([390, 1, true]);
  await toggle.press('Space');
  await expect.poll(capabilities).toEqual([390, 0, false]);
  await expect(toggle).toBeFocused();
  await next.click();
  await expect(frame.getByText('Last input: mouse · Hover: yes')).toBeVisible();
  await page.getByRole('button', { name: 'Tablet' }).press('Enter');
  await expect.poll(capabilities).toEqual([768, 0, false]);
  await toggle.press('Space');
  await expect.poll(capabilities).toEqual([768, 1, true]);
  await expect(reading).toHaveValue('13');

  // Device Mode consumes the mouse commands without always acknowledging them.
  // Observe the converted event in the frame, then detach the input session.
  const input = await page.context().newCDPSession(page);
  try {
    const box = (await next.boundingBox())!;
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await input.send('Input.dispatchMouseEvent', { ...point, type: 'mouseMoved' });
    const click = { ...point, button: 'left', clickCount: 1 } as const;
    const tap = Promise.all([
      input.send('Input.dispatchMouseEvent', { ...click, type: 'mousePressed', buttons: 1 }),
      input.send('Input.dispatchMouseEvent', { ...click, type: 'mouseReleased', buttons: 0 })
    ]);
    const received = frame.getByText('Last input: touch · Hover: no');
    await Promise.race([tap, received.waitFor()]);
    await expect(received).toBeVisible();
    await expect(reading).toHaveValue('14');
  } finally {
    await input.detach();
  }
  await toggle.press('Space');
  await expect.poll(capabilities).toEqual([768, 0, false]);
  await page.reload();
  await expect(toggle).not.toBeChecked();
});

test('test bench keeps row actions independent of reordering and recovers focus after removal', async ({ page }) => {
  await page.goto(`${url}#test-bench`);
  const list = page.getByRole('list', { name: 'Draft shortlist' });
  const rows = list.getByRole('listitem');
  const preview = list.getByRole('button', { name: 'Preview Emberkit' });
  const remove = list.getByRole('button', { name: 'Remove Emberkit' });
  const previewBox = (await preview.boundingBox())!;
  const removeBox = (await remove.boundingBox())!;
  expect(removeBox.x - previewBox.x - previewBox.width).toBeGreaterThanOrEqual(8);
  expect(Math.min(previewBox.width, removeBox.width)).toBeGreaterThanOrEqual(44);
  await preview.press('ArrowUp');
  await preview.press('Enter');
  await expect(rows.nth(1)).toContainText('Pick 2');
  const grip = list.getByRole('button', { name: 'Move Emberkit', exact: true });
  await grip.press('ArrowUp');
  await expect(grip).toBeFocused();
  await expect(rows.first()).toContainText('Pick 1');
  await expect(rows.first().getByRole('img', { name: 'Taken' })).toBeVisible();
  await list.getByRole('button', { name: 'Remove Emberkit' }).click();
  const next = list.getByRole('button', { name: 'Remove Mossfin' });
  await expect(next).toBeFocused();
  await next.press('Space');
  await list.getByRole('button', { name: 'Remove Voltwing' }).press('Space');
  await expect(page.getByText('Your shortlist is empty.')).toBeFocused();
  await page.getByRole('button', { name: 'Reset all examples' }).click();
  await expect(rows).toHaveCount(3);
});

test('test bench reveals an invalid field and preserves corrections in a closed accordion', async ({ page }) => {
  await page.goto(`${url}#test-bench`);
  const form = page.getByRole('form', { name: 'Draft room setup' });
  const section = form.getByRole('button', { name: /^Room host/ });
  const save = form.getByRole('button', { name: 'Save setup' });
  await expect(section).toHaveAttribute('aria-expanded', 'false');
  await save.press('Enter');
  const field = form.getByRole('textbox', { name: 'Trainer name' });
  await expect(field).toBeFocused();
  await expect(field).toHaveAccessibleDescription('Enter a trainer name.');
  await field.fill('Morgan');
  await expect(form.getByRole('alert')).toHaveCount(0);
  await section.press('Space');
  await expect(section).toHaveAccessibleName('Room host: Morgan');
  await save.press('Enter');
  await expect(form.getByRole('status')).toHaveText('Draft room setup saved.');
  await expect(section).toHaveAttribute('aria-expanded', 'false');
});

test('test bench resets repeated commands and rolls back a focused Select after a failed load', async ({ page }) => {
  await page.goto(`${url}#test-bench`);
  const study = page.getByRole('region', { name: 'Select', exact: true });
  const card = study.getByRole('combobox', { name: 'Add card' });
  await card.focus();
  for (const count of [1, 2]) {
    await card.selectOption('strike');
    await expect(card).toHaveValue('');
    await expect(study.getByRole('status', { name: 'Deck' })).toContainText(`Strike × ${count}`);
  }
  const game = study.getByRole('combobox', { name: 'Game history' });
  await game.focus();
  await game.selectOption('2');
  await game.selectOption('3');
  await expect(study.getByRole('alert')).toContainText('Game 3 is unavailable');
  await expect(game).toBeFocused();
  await expect(game).toHaveValue('2');
  await expect(study.getByRole('status', { name: 'Loaded game' })).toContainText('Game 2');
  await game.evaluate((select: HTMLSelectElement) => select.add(new Option('Game 4', '4')));
  await expect(game).toHaveValue('2');
  await game.selectOption('1');
  await expect(study.getByRole('alert')).toHaveCount(0);
  await expect(game).toHaveValue('1');
});

test('test bench keeps Dropdown controls clickable over the sticky comparison bar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${url}#test-bench`);
  const decks = page.getByRole('region', { name: 'Deck comparison' });
  await decks.scrollIntoViewIfNeeded();
  await decks.evaluate(el => el.scrollTop = 80);
  const filters = decks.getByRole('button', { name: 'Filters' });
  await filters.click();
  const choice = decks.getByRole('checkbox', { name: '20+ games' });
  const bar = (await decks.getByRole('status').boundingBox())!;
  const box = (await choice.boundingBox())!;
  expect(box.y + box.height / 2).toBeGreaterThan(bar.y);
  expect(box.y + box.height / 2).toBeLessThan(bar.y + bar.height);
  await choice.check();
  await expect(decks.getByRole('status')).toContainText('1 pick');
  await page.keyboard.press('Escape');
  await expect(filters).toBeFocused();
  await expect(filters).toHaveAttribute('aria-expanded', 'false');
});

test('light logo previews reset to the approved colors without changing the comparison', async ({ page }) => {
  await page.goto(`${url}#logo`);
  const main = page.getByRole('main', { name: 'Light mode logo' });
  const original = main.getByRole('img', { name: 'Previous · Garnet' });
  const src = await original.getAttribute('src');
  await main.getByRole('button', { name: 'Indigo' }).click();
  await expect(main.getByLabel('Rims')).toHaveValue('#394895');
  await expect(main.getByRole('img', { name: 'Indigo' })).toBeVisible();
  await expect(original).toHaveAttribute('src', src!);
  await main.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(main.getByRole('button', { name: 'Ink violet' })).toHaveAttribute('aria-pressed', 'true');
  await expect(main.getByRole('button', { name: 'Pewter' })).toHaveAttribute('aria-pressed', 'true');
});

test('playground opens the approved Undo study and scrolls the honeycomb at quarter speed', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 440 });
  await page.goto(url);
  await expect(activeExtra(page)).toHaveAttribute('href', '#undo');
  await expect(page.getByRole('button', { name: 'Lift', exact: true })).toHaveAttribute('aria-pressed', 'true');

  const grid = page.locator('.experiment-grid');
  await expect(grid).toHaveCSS('background-image', /url\(/);
  await page.evaluate(() => window.scrollTo(0, 120));
  await expect(grid).toHaveCSS('background-position-y', '90px');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(grid).toHaveCSS('background-position-y', '0px');
});

test('Recovery in Extras separates retry from checking an unknown outcome', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`${url}#recovery`);
  await expect(activeExtra(page)).toHaveAttribute('href', '#recovery');
  const main = page.getByRole('main', { name: 'Feedback and recovery' });
  const button = (name: string) => main.getByRole('button', { name, exact: true });
  await button('Rejected').click();
  await page.evaluate(() => document.fonts.ready);
  const primary = await button('Send recommendation').boundingBox();
  const notice = await main.getByRole('status').boundingBox();
  await button('Send recommendation').press('Enter');
  await expect(main.getByRole('button', { name: /Sending/ })).toBeDisabled();
  const secondary = await button('Cancel').boundingBox();
  expect(await main.getByRole('button', { name: /Sending/ }).boundingBox()).toEqual(primary);
  await page.clock.fastForward(1600);
  await expect(button('Retry')).toBeFocused();
  expect(await button('Retry').boundingBox()).toEqual(primary);
  expect(await main.getByRole('alert').boundingBox()).toEqual(notice);
  await button('Retry').click();
  await page.clock.fastForward(1600);
  await expect(main).toContainText('Recommendation sent to Mara');
  await expect(main).toContainText('Send attempts: 2');
  await button('Unconfirmed').click();
  await button('Send recommendation').click();
  await page.clock.fastForward(1600);
  await expect(button('Retry')).toHaveCount(0);
  await button('Check status').click();
  expect(await button('Stop checking').boundingBox()).toEqual(secondary);
  await button('Stop checking').click();
  await button('Check status').click();
  await page.clock.fastForward(1100);
  await expect(main).toContainText('No second send');
  await expect(main).toContainText('Send attempts: 1');
  expect(await button('Sent').boundingBox()).toEqual(primary);
  expect(await main.getByRole('status').boundingBox()).toEqual(notice);
  await button('Reset').click();
  await button('Send recommendation').click();
  await button('Reset').click();
  await page.clock.fastForward(1600);
  await expect(button('Send recommendation')).toBeEnabled();
  await expect(main).toContainText('Send attempts: 0');
});

test('cancelling a send does not consume the simulated rejection', async ({ page }) => {
  await page.clock.install();
  await page.goto(`${url}#recovery`);
  const main = page.getByRole('main');
  const send = main.getByRole('button', { name: 'Send recommendation' });
  await main.getByRole('button', { name: 'Rejected' }).click();
  await send.click();
  await main.getByRole('button', { name: 'Cancel' }).click();
  await expect(main).toContainText('Nothing was sent');
  await send.click();
  await page.clock.fastForward(1600);
  await expect(main.getByRole('alert')).toContainText('safe to retry');
  await main.getByRole('button', { name: 'Retry' }).click();
  await page.clock.fastForward(1600);
  await expect(main).toContainText('Recommendation sent to Mara');
});

test('Undo restores the reading list before expiry and confirmation waits for approval', async ({ page }) => {
  await page.clock.install();
  await page.goto(`${url}#undo`);
  await expect(page.getByRole('main', { name: 'Undo or confirm?' })).toBeVisible();
  const list = page.getByRole('list', { name: 'Weekend reading' });
  const remove = page.getByRole('button', { name: 'Remove from list' });
  await remove.click();
  await expect(list).not.toContainText('The Last Orbit');
  await page.getByRole('button', { name: 'Undo', exact: true }).press('Enter');
  await expect(list).toContainText('The Last Orbit');
  await expect.poll(() => list.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  const slow = page.getByRole('switch', { name: 'Slow motion' });
  await slow.check();
  await remove.click();
  await expect.poll(() => list.evaluate(el => el.getAnimations({ subtree: true })
    .some(animation => animation.effect?.getTiming().duration === 960))).toBe(true);
  await page.clock.fastForward(11000);
  await expect(page.getByRole('status')).toContainText('Undo expired');
  await slow.uncheck();
  await page.getByRole('button', { name: 'Add back to list' }).click();
  await page.getByRole('button', { name: 'Confirm first' }).click();
  await remove.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Remove from list?' });
  await expect(dialog).toContainText('The Last Orbit will be removed from Weekend reading');
  await page.keyboard.press('Escape');
  await expect(remove).toBeFocused();
  await remove.click();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(remove).toBeFocused();
  await expect(list).toContainText('The Last Orbit');
  await remove.click();
  await dialog.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(list).not.toContainText('The Last Orbit');
});

test('removal swipes the title aside before closing the gap and can reverse mid-flight', async ({ page }) => {
  await page.goto(`${url}#undo`);
  await page.getByRole('button', { name: 'Swipe', exact: true }).click();
  const list = page.getByRole('list', { name: 'Weekend reading' });
  const title = list.getByText('The Last Orbit');
  const neighbor = list.getByText('Paper City');
  const remove = page.getByRole('button', { name: 'Remove from list' });
  const undo = page.getByRole('button', { name: 'Undo', exact: true });
  await page.evaluate(() => document.fonts.ready);
  const origin = (await title.boundingBox())!;
  const below = (await neighbor.boundingBox())!;
  await remove.click();
  const sample = (progress: number) => expect.poll(() => list.evaluate((el, progress) => {
    const motion = el.getAnimations({ subtree: true }).find(a => Number(a.effect?.getTiming().duration) > 0);
    if (!motion) return false;
    motion.pause();
    motion.currentTime = Number(motion.effect!.getTiming().duration) * progress;
    return true;
  }, progress)).toBe(true);
  await sample(.25);
  expect((await title.boundingBox())!.x).toBeGreaterThan(origin.x);
  expect((await neighbor.boundingBox())!.y).toBeCloseTo(below.y, 0);
  await sample(.75);
  const closing = (await neighbor.boundingBox())!;
  expect(closing.y).toBeGreaterThan(origin.y);
  expect(closing.y).toBeLessThan(below.y);
  await undo.click();
  await expect.poll(() => title.boundingBox()).toEqual(origin);
  await expect.poll(() => neighbor.boundingBox()).toEqual(below);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await remove.click();
  await expect(list).not.toContainText('The Last Orbit');
  await undo.click();
  expect(await title.boundingBox()).toEqual(origin);
  expect(await list.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test('Tooltips share a short hover window, cancel stale hints and show focus immediately', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.goto(`${url}#tooltips`);
  await expect(activeExtra(page)).toHaveAttribute('href', '#tooltips');
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  const tools = page.getByRole('group', { name: 'Issue tools' });
  const first = tools.getByRole('button', { name: 'Favorite' });
  const next = tools.getByRole('button', { name: 'Read later' });
  const tip = tools.getByRole('tooltip');
  await expect(page.getByRole('button', { name: 'Shared delay' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Short pause' }).click();
  await first.hover();
  await page.clock.runFor(450);
  await expect(tip).toHaveCount(0);
  await next.hover();
  await page.clock.runFor(100);
  await expect(tip).toHaveCount(0);
  await page.clock.runFor(400);
  await expect(tip).toHaveText('Read later');
  await tools.getByRole('button', { name: 'Mark as read' }).hover();
  await page.clock.runFor(60);
  await first.hover();
  await page.clock.runFor(119);
  await expect(tip).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(tip).toHaveText('Favorite');
  await page.getByRole('heading', { level: 2 }).hover();
  await page.clock.runFor(400);
  await next.hover();
  await expect(tip).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.clock.runFor(600);
  await expect(tip).toHaveCount(0);
  await first.focus();
  await expect(tip).toHaveText('Favorite');
  await expect(tip).toHaveCSS('animation-name', 'none');
  await page.keyboard.press('Escape');
  await expect(tip).toHaveCount(0);
  await expect(first).toBeFocused();
  for (const [mode, delay] of [['Shared delay', 0], ['Delay every tool', 500]] as const) {
    await page.getByRole('button', { name: mode }).click();
    await first.hover();
    await page.clock.runFor(500);
    await expect(tip).toHaveText('Favorite');
    await next.hover();
    if (delay) {
      await page.clock.runFor(delay - 1);
      await expect(tip).toHaveCount(0);
      await page.clock.runFor(1);
    }
    await expect(tip).toHaveText('Read later');
  }
});

test('shared hints stay centered and only the first hover moves vertically', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.goto(`${url}#tooltips`);
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  const tools = page.getByRole('group', { name: 'Issue tools' });
  await page.evaluate(() => document.fonts.ready);
  await tools.evaluate(el => el.addEventListener('animationstart', event => {
    if (event.target instanceof HTMLElement) event.target.getAnimations().forEach(animation => animation.pause());
  }));
  for (const [index, button] of (await tools.getByRole('button').all()).entries()) {
    await button.hover();
    if (index === 0) await page.clock.runFor(500);
    await expect(tools.getByRole('tooltip')).toHaveText((await button.getAttribute('aria-label'))!);
    const frames = await button.evaluate(node => {
      const hint = document.getElementById(node.getAttribute('aria-describedby')!)!;
      const trigger = node.getBoundingClientRect();
      const animations = hint.getAnimations();
      return [0, .5, 1].map(progress => {
        for (const animation of animations) {
          animation.pause();
          animation.currentTime = Number(animation.effect!.getTiming().duration) * progress;
        }
        const rect = hint.getBoundingClientRect();
        return {
          offset: Math.abs(rect.left + rect.width / 2 - trigger.left - trigger.width / 2),
          top: rect.top - trigger.bottom,
          opacity: Number(getComputedStyle(hint).opacity)
        };
      });
    });
    expect(frames.every(frame => frame.offset < 1)).toBe(true);
    expect(frames[0].opacity).toBeLessThan(frames[2].opacity);
    if (index === 0) expect(frames[0].top).toBeLessThan(frames[2].top);
    else expect(frames.every(frame => frame.top === frames[2].top)).toBe(true);
  }
});

test('Gestures resist the first edge, cancel a drag and support reduced-motion keyboard steps', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#gestures`);
  await expect(activeExtra(page)).toHaveAttribute('href', '#gestures');
  await expect(page.getByRole('switch', { name: 'Release velocity' })).toBeChecked();
  await expect(page.getByRole('switch', { name: 'Edge resistance' })).toBeChecked();
  const track = page.getByRole('slider', { name: 'Series' });
  const bounds = (await track.boundingBox())!;
  const offset = () => track.evaluate(el => new DOMMatrix(getComputedStyle(el.firstElementChild!).transform).m41);
  await page.mouse.move(bounds.x + 60, bounds.y + 60);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 160, bounds.y + 60);
  expect(await offset()).toBeGreaterThan(0);
  expect(await offset()).toBeLessThan(100);
  await track.press('Escape');
  await page.mouse.up();
  expect(await offset()).toBe(0);
  await track.press('ArrowRight');
  await expect(track).toHaveAttribute('aria-valuetext', 'Paper City');
  expect(await offset()).toBeCloseTo(-bounds.width, 0);
});

test('Disclosure restores row focus and shares only saved edits between sheet and in-place editor', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 660 });
  await page.goto(`${url}#disclosure`);
  await expect(activeExtra(page)).toHaveAttribute('href', '#disclosure');
  const edit = page.getByRole('button', { name: 'Edit reminder for Paper City' });
  await page.getByRole('button', { name: 'Adaptive sheet' }).click();
  await edit.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Paper City' });
  const close = sheet.getByRole('button', { name: 'Close', exact: true });
  await expect(close).toBeFocused();
  await expect(close.locator('svg')).toBeVisible();
  await sheet.getByLabel('Reading time').selectOption('Morning');
  await close.click();
  await expect(edit).toBeFocused();
  await edit.press('Enter');
  await expect(sheet.getByLabel('Reading time')).toHaveValue('Evening');
  const advanced = sheet.getByRole('button', { name: 'Advanced settings' });
  await expect(advanced).toHaveAttribute('aria-expanded', 'false');
  await advanced.press('Enter');
  await expect(advanced).toHaveAttribute('aria-expanded', 'true');
  await expect(advanced.locator('.ob-chevron')).toHaveCSS('rotate', '225deg');
  await expect.poll(() => sheet.evaluate(el => el.getBoundingClientRect().bottom)).toBeCloseTo(660, 0);
  await sheet.getByLabel('Repeat').selectOption('Daily');
  await sheet.getByRole('button', { name: 'Save reminder' }).click();
  await expect(edit).toBeFocused();
  await page.getByRole('button', { name: 'In place' }).click();
  await edit.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Paper City' })).toBeFocused();
  await expect(edit).toHaveCount(0);
  const inlineAdvanced = page.getByRole('button', { name: 'Advanced settings' });
  await expect(inlineAdvanced).toHaveAttribute('aria-expanded', 'false');
  await inlineAdvanced.press('Space');
  await expect(page.getByLabel('Repeat', { exact: true })).toHaveValue('Daily');
  await page.getByLabel('Reading time').selectOption('Morning');
  await page.keyboard.press('Escape');
  await expect(edit).toBeFocused();
  await expect(page.getByRole('main')).toContainText('Evening · Daily');
});

test('Disclosure swaps views inside the panel and centers the desktop sheet', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(`${url}#disclosure`);
  const main = page.getByRole('main');
  const edit = main.getByRole('button', { name: 'Edit reminder for Night Orchard' });
  const panel = main.locator('.experiment-panel');
  await page.evaluate(() => document.fonts.ready);
  const start = await panel.boundingBox();
  await edit.click();
  await expect(main.getByLabel('Reading time')).toBeVisible();
  expect(await panel.boundingBox()).toEqual(start);
  await main.getByLabel('Reading time').selectOption('Morning');
  await main.getByRole('button', { name: 'Save reminder' }).click();
  await expect(edit).toBeFocused();
  await main.getByRole('button', { name: 'Adaptive sheet' }).click();
  await edit.click();
  const sheet = page.getByRole('dialog', { name: 'Night Orchard' });
  await expect(sheet.getByLabel('Reading time')).toHaveValue('Morning');
  await expect.poll(() => sheet.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return Math.abs(rect.top + rect.height / 2 - innerHeight / 2);
  })).toBeLessThan(1);
  await page.keyboard.press('Escape');
  await expect(edit).toBeFocused();
});

test('Zoom drill-down filters by publisher and returns focus through the library breadcrumb', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(`${url}#zoom`);
  await expect(activeExtra(page)).toHaveAttribute('href', '#zoom');
  await expect(page.getByRole('button', { name: 'Drill-down' })).toHaveAttribute('aria-pressed', 'true');
  const main = page.getByRole('main');
  const trail = main.getByRole('navigation', { name: 'Library breadcrumb' });
  const publisher = main.getByRole('button', { name: /^Northstar Press 3 series/ });
  const series = main.getByRole('button', { name: /^Signal \/ Noise/ });
  await publisher.press('Enter');
  await expect(trail.getByRole('heading', { name: 'Northstar Press' })).toBeFocused();
  await expect(main.getByRole('button', { name: /Paper City/ })).toHaveCount(0);
  await series.press('Enter');
  const issues = main.getByRole('list', { name: 'Signal / Noise issues' });
  await expect(issues.getByRole('listitem')).toHaveCount(8);
  await expect(issues.getByRole('listitem', { name: /Missing/ })).toHaveText(['#3 Missing', '#4 Missing']);
  await expect(main).toContainText('Library total: 71 issues · 25 unread');
  await trail.getByRole('button', { name: 'Northstar Press' }).press('Enter');
  await expect(series).toBeFocused();
  await series.press('Enter');
  await trail.getByRole('button', { name: 'Library' }).press('Enter');
  await expect(publisher).toBeFocused();
});

test('Density keeps the selected series in view and preserves its issues across modes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#zoom`);
  const main = page.getByRole('main');
  const button = (name: string) => main.getByRole('button', { name, exact: true });
  await main.getByRole('button', { name: /^Northstar Press/ }).click();
  const title = main.getByRole('button', { name: /^Signal \/ Noise/ });
  await title.click();
  await button('Density').click();
  await button('Less detail').click();
  await expect(title).toHaveAttribute('aria-pressed', 'true');
  await expect(button('Less detail')).toBeDisabled();
  await button('More detail').click();
  await button('More detail').click();
  await expect(title).toBeInViewport();
  await expect(main.getByRole('list', { name: / issues$/ })).toHaveCount(9);
  const issues = main.getByRole('list', { name: 'Signal / Noise issues' });
  await expect(issues.getByRole('listitem', { name: /Missing/ })).toHaveText(['#3 Missing', '#4 Missing']);
  await button('Drill-down').click();
  await expect(main.getByRole('heading', { name: 'Signal / Noise' })).toBeVisible();
  await button('Reset').click();
  await expect(main.getByRole('heading', { name: 'Library' })).toBeVisible();
});

test('Original tabs keep the selected series within a multi-series publisher', async ({ page }) => {
  await page.goto(`${url}#zoom`);
  const main = page.getByRole('main');
  await main.getByRole('button', { name: 'Original tabs' }).click();
  const series = main.getByRole('button', { name: /Signal \/ Noise/ });
  await series.click();
  await main.getByRole('button', { name: 'Publishers' }).click();
  await expect(main.getByRole('button', { name: /Northstar Press.*28 issues/ })).toHaveAttribute('aria-pressed', 'true');
  await main.getByRole('button', { name: 'Details' }).click();
  await expect(main.getByRole('heading', { name: 'Signal / Noise' })).toBeVisible();
  await expect(main).toContainText('71 issues · 25 unread');
  await main.getByRole('button', { name: 'Series', exact: true }).click();
  await expect(series).toHaveAttribute('aria-pressed', 'true');
});

test('Dropdown playground stages multiple filters and discards unapplied changes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${url}#dropdown`);
  const studio = page.getByRole('main', { name: 'Dropdown playground' });
  const trigger = studio.getByRole('button', { name: /^Filters/ });
  const items = studio.getByRole('listitem');
  const available = studio.getByRole('checkbox', { name: 'Available' });
  const favorites = studio.getByRole('checkbox', { name: 'Favorites' });
  await expect(items).toHaveCount(6);
  await available.check();
  await favorites.check();
  await expect(items).toHaveCount(6);
  await studio.getByRole('button', { name: 'Apply' }).click();
  await expect(trigger).toHaveAccessibleName('Filters (2)');
  await expect(trigger).toBeFocused();
  await expect(items).toHaveCount(2);
  await trigger.click();
  await studio.getByRole('button', { name: 'Clear all' }).click();
  await expect(available).not.toBeChecked();
  await page.keyboard.press('Escape');
  await trigger.click();
  await expect(available).toBeChecked();
  await expect(favorites).toBeChecked();
  await studio.getByRole('button', { name: 'Clear all' }).click();
  await studio.getByRole('heading', { name: 'Dropdown', exact: true }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await expect(favorites).toBeChecked();
  await studio.getByRole('button', { name: 'Clear all' }).click();
  await studio.getByRole('button', { name: 'Apply' }).click();
  await expect(items).toHaveCount(6);
  await expect(trigger).toHaveAccessibleName('Filters');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('Dropdown chevron anticipates hover and reverses without moving the button', async ({ page }) => {
  await page.goto(`${url}#dropdown`);
  const studio = page.getByRole('main', { name: 'Dropdown playground' });
  const trigger = studio.getByRole('button', { name: 'Filters', exact: true });
  const arrow = trigger.locator('.ob-chevron');
  await studio.getByRole('switch', { name: 'Slow motion' }).check();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(arrow).toHaveCSS('rotate', '45deg');
  const resting = await trigger.boundingBox();
  await trigger.hover();
  await expect(arrow).toHaveCSS('translate', '0px');
  await trigger.click();
  await expect(arrow).toHaveCSS('transition-duration', '0.64s, 0.64s');
  await expect.poll(() => arrow.evaluate(el => parseFloat(getComputedStyle(el).rotate))).toBeGreaterThan(90);
  await trigger.press('Escape');
  await expect(arrow).toHaveCSS('rotate', '45deg');
  expect(await trigger.boundingBox()).toEqual(resting);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trigger.press('Space');
  await expect(arrow).toHaveCSS('rotate', '225deg');
  await expect(arrow).toHaveCSS('transition-duration', '0s');
  await expect(studio.getByRole('group', { name: 'Filters' })).toHaveCSS('transition-duration', /^0s/);
});

test('Turn alerts keeps independent switches open and only plays requested samples', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      start.call(this, when);
      const body = document.body;
      body.dataset.pings = String(Number(body.dataset.pings ?? 0) + 1);
    };
  });
  await page.goto(`${url}#turn-alerts`);
  const studio = page.getByRole('main', { name: 'Turn alerts playground' });
  const trigger = studio.getByRole('button', { name: 'Turn alerts', exact: true });
  const simulate = studio.getByRole('button', { name: 'Simulate turn' });
  await simulate.click();
  await expect(page.locator('body')).not.toHaveAttribute('data-pings');
  const before = await simulate.boundingBox();
  await trigger.press('Enter');
  const sound = studio.getByRole('switch', { name: 'Turn sound' });
  const alerts = studio.getByRole('switch', { name: 'Browser alerts' });
  await page.keyboard.press('Tab');
  await expect(sound).toBeFocused();
  expect(await simulate.boundingBox()).toEqual(before);
  await page.keyboard.press('Space');
  await expect(sound).toBeChecked();
  await expect(alerts).not.toBeChecked();
  await expect(page.locator('body')).toHaveAttribute('data-pings', '1');
  await alerts.check();
  await expect(sound).toBeChecked();
  await expect(alerts).toBeChecked();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await simulate.click();
  await expect(studio.getByRole('status')).toContainText('Simulated browser alert');
  await expect(page.locator('body')).toHaveAttribute('data-pings', '2');
  await trigger.click();
  await sound.uncheck();
  await expect(alerts).toBeChecked();
  await simulate.click();
  await expect(studio.getByRole('status')).toContainText('Simulated browser alert');
  await expect(page.locator('body')).toHaveAttribute('data-pings', '2');
  await studio.getByRole('button', { name: 'Reset' }).click();
  await simulate.click();
  await expect(studio.getByRole('status')).toHaveText('Turn 1.');
  await expect(page.locator('body')).toHaveAttribute('data-pings', '2');
});

test('TopNav follows history and keeps the playground session separate', async ({ page }) => {
  await page.goto(`${url}#styles`);
  const search = page.getByRole('region', { name: 'Exploration A' }).getByLabel('Search cards');
  await search.fill('Justice');
  await chooseExtra(page, '#navigation');
  const studio = page.getByRole('main', { name: 'Navigation review' });
  await expect(studio.getByRole('combobox')).toHaveCount(1);
  await expect(studio.getByLabel('Navigation type')).toBeVisible();
  const links = studio.getByRole('navigation', { name: 'Reading Room' });
  await expect(links.getByRole('link', { name: 'Library' })).toHaveAttribute('aria-current', 'page');
  await links.getByRole('link', { name: 'Reading list' }).press('Enter');
  await expect(page).toHaveURL(url + '#navigation/reading-list');
  await expect(activeExtra(page)).toHaveAttribute('href', '#navigation');
  await expect(studio.getByRole('heading', { name: 'Reading list' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(url + '#navigation');
  await expect(links.getByRole('link', { name: 'Library' })).toHaveAttribute('aria-current', 'page');
  await page.goForward();
  await expect(links.getByRole('link', { name: 'Reading list' })).toHaveAttribute('aria-current', 'page');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.getByRole('banner').getByLabel('Dark mode').check();
  const toggle = studio.getByRole('button', { name: 'Account' });
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await studio.getByRole('button', { name: 'Reading preferences' }).click();
  const preferences = page.getByRole('dialog', { name: 'Reading preferences' });
  const row = studio.getByRole('listitem').first();
  const height = await row.evaluate(el => el.clientHeight);
  await preferences.getByRole('switch', { name: 'Compact layout' }).check();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  expect(await row.evaluate(el => el.clientHeight)).toBeLessThan(height);
  await links.getByRole('link', { name: 'Activity' }).click();
  await expect(studio.getByRole('heading', { name: 'Activity' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await chooseExtra(page, '#styles');
  await expect(search).toHaveValue('Justice');
});

test('navigation layouts keep the current page and restore focus after drawer selection', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${url}#navigation/reading-list`);
  const studio = page.getByRole('main', { name: 'Navigation review' });
  const picker = studio.getByLabel('Navigation type');
  const links = studio.getByRole('navigation', { name: 'Reading Room' });
  await picker.selectOption('bottom');
  await expect(links.getByRole('link', { name: 'Reading list' })).toHaveAttribute('aria-current', 'page');
  await links.getByRole('link', { name: 'Activity' }).click();
  await picker.selectOption('side');
  await studio.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(links.getByRole('link', { name: 'Activity' })).toHaveAttribute('aria-current', 'page');
  await links.getByRole('link', { name: 'Library' }).click();
  await studio.getByRole('button', { name: 'Expand sidebar' }).click();
  await picker.selectOption('drawer');
  const menu = studio.getByRole('button', { name: 'Menu', exact: true });
  await menu.press('Enter');
  const drawer = studio.getByRole('dialog', { name: 'Reading Room' });
  await expect(drawer.getByRole('button', { name: 'Close' })).toBeFocused();
  await expect(picker).toBeEnabled();
  await expect(picker).toBeVisible();
  await drawer.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  const preview = (await studio.getByRole('region', { name: 'Reading room preview' }).boundingBox())!;
  const panel = (await drawer.boundingBox())!;
  expect(panel.y).toBeGreaterThanOrEqual(preview.y);
  expect(panel.y + panel.height).toBeLessThanOrEqual(preview.y + preview.height);
  expect(panel.x).toBeGreaterThan(preview.x);
  expect(panel.x + panel.width).toBeLessThanOrEqual(preview.x + preview.width);
  await expect(links.getByRole('link', { name: 'Library' })).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await menu.click();
  await links.getByRole('link', { name: 'Reading list' }).click();
  await expect(menu).toBeFocused();
  await menu.click();
  await studio.getByRole('button', { name: 'Dismiss navigation' }).click({ position: { x: 12, y: 60 } });
  await expect(menu).toBeFocused();
  await menu.click();
  await picker.selectOption('top');
  await expect(drawer).toHaveCount(0);
  await expect(links.getByRole('link', { name: 'Reading list' })).toHaveAttribute('aria-current', 'page');
  expect(errors).toEqual([]);
});

test('Reading Room previews link destinations without navigating or moving the labels', async ({ page }) => {
  await page.goto(`${url}#navigation`);
  const nav = page.getByRole('navigation', { name: 'Reading Room' });
  for (const layout of ['top', 'bottom', 'side', 'drawer']) {
    await page.getByLabel('Navigation type').selectOption(layout);
    if (layout === 'drawer') {
      await page.getByRole('button', { name: 'Menu', exact: true }).click();
      const drawer = page.getByRole('dialog', { name: 'Reading Room' });
      await drawer.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    }
    const link = nav.getByRole('link', { name: 'Activity' });
    await link.scrollIntoViewIfNeeded();
    const resting = await link.boundingBox();
    await link.hover();
    await expect(link).toBeInViewport();
    if (layout === 'top' || layout === 'bottom') {
      await expect.poll(() => nav.evaluate(el => getComputedStyle(el, '::after').clipPath)).toContain('polygon');
    } else {
      await expect.poll(() => nav.evaluate(el =>
        new DOMMatrixReadOnly(getComputedStyle(el, '::before').transform).m42)).toBeGreaterThan(0);
    }
    expect(await link.boundingBox()).toEqual(resting);
    await expect(nav.getByRole('link', { name: 'Library' })).toHaveAttribute('aria-current', 'page');
    await expect(page).toHaveURL(`${url}#navigation`);
  }
});

function showMotion(page: Page, name: string) {
  return page.getByRole('navigation', { name: 'Motion examples' }).getByRole('button', { name, exact: true }).click();
}

test('Motion uses one alphabetical index for both samples', async ({ page }) => {
  await page.goto(`${url}#motion`);
  const nav = page.getByRole('navigation', { name: 'Motion examples' });
  await expect(nav.locator('[aria-current=true]')).toHaveText('Accordion');
  await expect(page.getByRole('heading', { name: 'Accordion', level: 4 })).toHaveCount(2);
  const names = await nav.getByRole('button').allTextContents();
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  await expect(page.getByRole('combobox', { name: 'Example' })).toHaveCount(0);
  for (const name of names) {
    await showMotion(page, name);
    await expect(nav.locator('[aria-current=true]')).toHaveText(name);
    await expect(page.getByRole('heading', { name, exact: true, level: 4 })).toHaveCount(2);
  }
  await showMotion(page, 'Dropdown');
  await page.getByRole('button', { name: 'Play both' }).click();
  const moving = page.getByRole('region', { name: 'Momentum' });
  await moving.getByRole('button', { name: 'Author' }).click();
  await expect(page.getByRole('button', { name: 'Sort by: Author', expanded: false })).toHaveCount(2);
  await expect(moving.getByRole('button', { name: 'Sort by: Author' })).toBeFocused();
});

test('Momentum reveals and retracts panels while keeping closing content inert', async ({ page }) => {
  await page.goto(`${url}#motion`);
  const moving = page.getByRole('region', { name: 'Momentum' });
  const play = page.getByRole('button', { name: 'Play both' });
  await page.getByRole('switch', { name: 'Slow motion' }).check();
  for (const name of ['Accordion', 'Dropdown', 'Drawer', 'NavDrawer']) {
    await showMotion(page, name);
    const panel = moving.locator('.motion-fold').first();
    const drawer = name.endsWith('Drawer');
    const position = () => panel.evaluate((el, horizontal) => horizontal
      ? el.firstElementChild!.getBoundingClientRect().left - el.getBoundingClientRect().left
      : el.getBoundingClientRect().height, drawer);
    const closed = await position();
    let open = 0;
    for (const opening of [true, false]) {
      await play.click();
      await expect(panel).toHaveJSProperty('inert', !opening);
      await panel.evaluate(el => {
        for (const animation of el.getAnimations({ subtree: true })) {
          animation.pause();
          animation.currentTime = Number(animation.effect!.getTiming().duration) * .35;
        }
      });
      const middle = await position();
      await panel.evaluate(el => el.getAnimations({ subtree: true }).forEach(a => a.finish()));
      const end = await position();
      expect(middle, name).toBeGreaterThan(0);
      if (opening) open = end;
      expect(middle, name).toBeLessThan(drawer ? closed : open);
      if (!opening) {
        expect(end).toBeCloseTo(closed);
        await expect(panel).toBeHidden();
      }
    }
  }
});

test('opening a menu allows immediate keyboard entry and Escape returns focus during motion', async ({ page }) => {
  await page.goto(`${url}#motion`);
  const sample = page.getByRole('region', { name: 'Momentum' });
  for (const [example, first] of [['Dropdown', 'Title'], ['NavDrawer', 'Books']]) {
    await showMotion(page, example);
    const trigger = sample.getByRole('button').first();
    await trigger.press('Enter');
    await page.keyboard.press('Tab');
    await expect(sample.getByRole('button', { name: first, exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  }
});

test('Motion reorders both reading lists on drop or keyboard input, but not on Escape', async ({ page }) => {
  await page.goto(`${url}#motion`);
  await showMotion(page, 'Drag and drop');
  const moving = page.getByRole('region', { name: 'Momentum' });
  const grip = moving.getByRole('button', { name: 'Move The Secret Garden', exact: true });
  const rows = moving.getByRole('listitem');
  const start = (await grip.boundingBox())!;
  const end = (await rows.last().boundingBox())!;
  const drag = async () => {
    await page.mouse.move(start.x + 12, start.y + 12);
    await page.mouse.down();
    await page.mouse.move(start.x + 12, end.y + 20, { steps: 4 });
  };
  await drag();
  await expect(rows.last()).not.toHaveCSS('translate', 'none');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(rows.first()).toContainText('The Secret Garden');
  await drag();
  await page.mouse.up();
  await expect(page.locator('.motion-order li:last-child')).toHaveText([/The Secret Garden/, /The Secret Garden/]);
  await grip.press('ArrowUp');
  await expect(grip).toBeFocused();
  await expect(page.locator('.motion-order li:nth-child(2)')).toHaveText([/The Secret Garden/, /The Secret Garden/]);
});

test('momentum anticipates the next view without changing either selection', async ({ page }) => {
  await page.goto(`${url}#motion`);
  await showMotion(page, 'Indicator');
  const links = page.getByRole('region', { name: 'Momentum' }).getByRole('group', { name: 'Reading view' });
  await page.getByRole('region', { name: 'Solid' }).getByRole('button', { name: 'Lists' }).click();
  await links.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
  const bounds = () => links.evaluate(el => {
    const style = getComputedStyle(el, '::after');
    const points = Array.from(style.clipPath.matchAll(/([\d.]+)% [\d.]+%/g), m => Number(m[1]));
    return { left: Math.min(...points), right: Math.max(...points), offset: new DOMMatrixReadOnly(style.transform).m41 };
  });
  const settled = (await bounds()).offset;
  for (const name of ['Notes', 'Books']) {
    const button = links.getByRole('button', { name });
    const label = button.locator('span');
    const restingLabel = await label.boundingBox();
    await button.hover({ position: { x: 8, y: 10 } });
    await links.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
    expect(await label.boundingBox()).toEqual(restingLabel);
    const { left, right, offset } = await bounds();
    expect(right - left).toBeGreaterThan(50);
    expect(right - left).toBeLessThan(70);
    if (name === 'Notes') expect((left + right) / 2).toBeGreaterThan(50);
    else expect((left + right) / 2).toBeLessThan(50);
    expect(Math.abs(offset - settled)).toBeLessThan(1);
    await expect(page.getByRole('button', { name: 'Lists', pressed: true })).toHaveCount(2);
    await expect(page).toHaveURL(`${url}#motion`);
    await page.mouse.move(0, 0);
    await expect.poll(() => links.evaluate(el => getComputedStyle(el, '::after').clipPath)).toContain('inset');
  }
});

test('hover marks the carousel target without selecting it or moving its dot', async ({ page }) => {
  await page.goto(`${url}#motion`);
  await showMotion(page, 'Carousel');
  const sample = page.getByRole('region', { name: 'Momentum' });
  const dot = sample.getByRole('button', { name: 'Slide 5' });
  const ring = () => dot.evaluate(el => getComputedStyle(el, '::after').outlineStyle);
  expect(await ring()).toBe('none');
  await dot.hover({ position: { x: 6, y: 10 } });
  await expect.poll(ring).toBe('solid');
  expect(await dot.evaluate(el => getComputedStyle(el, '::after').translate)).toBe('none');
  await expect(sample.getByRole('button', { name: 'Slide 1', pressed: true })).toBeVisible();
  await page.mouse.move(0, 0);
  await expect.poll(ring).toBe('none');
});

test('hovering opposite ends of the slider leaves the thumb at the same value and position', async ({ page }) => {
  await page.goto(`${url}#motion`);
  await showMotion(page, 'Slider & Meter');
  const slider = page.getByRole('region', { name: 'Momentum' }).getByRole('slider');
  // Compare the whole thumb without the shadow that fades in on hover.
  await page.addStyleTag({ content: '.motion-range .ob-slider-input { --ob-thumb-shadow: none !important; }' });
  const box = (await slider.boundingBox())!;
  const hoverAt = async (x: number) => {
    await slider.hover({ position: { x, y: box.height / 2 } });
    await expect(slider).toHaveValue('25');
    return slider.screenshot();
  };
  const left = await hoverAt(6);
  expect(left.equals(await hoverAt(box.width - 6))).toBe(true);
});

test('Momentum anticipates switch and tab choices without moving targets or committing', async ({ page }) => {
  await page.goto(`${url}#motion`);
  const sample = page.getByRole('region', { name: 'Momentum' });
  await showMotion(page, 'Switch');
  const toggle = sample.getByRole('switch');
  const box = (await toggle.boundingBox())!;
  const label = (await sample.locator('label').boundingBox())!;
  const pull = () => toggle.evaluate(el => parseFloat(getComputedStyle(el, '::before').translate));
  await page.mouse.move(box.x + box.width - 8, label.y - 3);
  await expect.poll(pull).toBeGreaterThan(0);
  expect(await toggle.evaluate(el => el.matches(':hover'))).toBe(false);
  await expect(toggle).not.toBeChecked();
  expect(await toggle.boundingBox()).toEqual(box);
  await page.mouse.move(0, 0);
  await expect.poll(pull).toBe(0);
  await toggle.click();
  await toggle.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
  await toggle.hover({ position: { x: 5, y: 10 } });
  await expect.poll(pull).toBeLessThan(0);
  await expect(toggle).toBeChecked();

  await showMotion(page, 'TabGroup');
  const tabs = sample.getByRole('tablist');
  const lean = () => tabs.evaluate(el => getComputedStyle(el, '::before').translate);
  const rest = await lean();
  await tabs.getByRole('tab', { name: 'Notes' }).hover();
  await expect.poll(lean).not.toBe(rest);
  await expect(sample.getByRole('tabpanel', { name: 'Books' })).toBeVisible();
  await page.mouse.move(0, 0);
  await expect.poll(lean).toBe(rest);
});

test('Motion compares synchronized controls and stops playback for reduced motion', async ({ page }) => {
  await page.goto(`${url}#navigation`);
  await chooseExtra(page, '#motion');
  await showMotion(page, 'Indicator');
  const slow = page.getByRole('switch', { name: 'Slow motion' });
  const play = page.getByRole('button', { name: 'Play both' });
  const momentum = page.getByRole('region', { name: 'Momentum' });
  const solid = page.getByRole('region', { name: 'Solid' });
  const line = momentum.getByRole('group', { name: 'Reading view' });
  const toggle = momentum.getByRole('switch', { name: 'Reminders' });
  const shape = (el: Element) => getComputedStyle(el, el.matches('input') ? '::before' : '::after').clipPath;
  await slow.check();
  await expect(toggle).toHaveCount(0);
  await play.click();
  await expect.poll(() => line.evaluate(shape)).toContain('polygon');
  await expect(page.getByRole('button', { name: 'Lists', pressed: true })).toHaveCount(2);
  await solid.getByRole('button', { name: 'Books' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Books', pressed: true })).toHaveCount(2);
  await showMotion(page, 'Switch');
  await expect(line).toHaveCount(0);
  await expect(toggle).not.toBeChecked();
  await play.click();
  await expect.poll(() => toggle.evaluate(shape)).toContain('polygon');
  await expect(page.getByRole('switch', { name: 'Reminders', checked: true })).toHaveCount(2);
  expect(await solid.getByRole('switch').evaluate(shape)).toBe('none');
  await toggle.press('Space');
  await expect(solid.getByRole('switch')).not.toBeChecked();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(slow).toBeDisabled();
  await expect.poll(() => toggle.evaluate(shape)).toBe('none');
  await play.click();
  await expect(toggle).toBeChecked();
  expect(await momentum.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await showMotion(page, 'Indicator');
  await expect.poll(() => line.evaluate(shape)).toBe('none');
  await expect(page.getByRole('button', { name: 'Books', pressed: true })).toHaveCount(2);
  await page.goBack();
  await expect(page.getByLabel('Navigation type')).toBeVisible();
  await expect(slow).toHaveCount(0);
});

test('skipping a tab stretches the momentum marker farther without delaying the new panel', async ({ page }) => {
  await page.goto(`${url}#motion`);
  await showMotion(page, 'TabGroup');
  await page.getByRole('switch', { name: 'Slow motion' }).check();
  const solid = page.getByRole('region', { name: 'Solid' });
  const moving = page.getByRole('region', { name: 'Momentum' });
  const jump = async (name: string) => {
    await solid.getByRole('tab', { name }).click();
    await expect(moving.getByRole('tabpanel', { name })).toBeVisible();
    return moving.getByRole('tablist').evaluate(el => {
      const animations = el.getAnimations({ subtree: true });
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = Number(animation.effect!.getTiming().duration) * .30;
      }
      const width = new DOMMatrixReadOnly(getComputedStyle(el, '::before').transform).a;
      animations.forEach(a => a.finish());
      return width;
    });
  };
  await page.evaluate(() => { Math.random = () => 0; });
  const adjacent = await jump('Lists');
  await jump('Books');
  await page.evaluate(() => { Math.random = () => .999; });
  const repeated = await jump('Lists');
  await jump('Books');
  await page.evaluate(() => { Math.random = () => 0; });
  const skipped = await jump('Notes');
  expect(adjacent).toBeGreaterThan(1);
  expect(repeated).toBeGreaterThan(adjacent);
  expect(repeated - adjacent).toBeLessThan(.05);
  expect(skipped).toBeGreaterThan(repeated);
});

test('RadioGroup hides the dot between the two facing edges', async ({ page }) => {
  await page.goto(`${url}#motion`);
  await showMotion(page, 'RadioGroup');
  await page.getByRole('switch', { name: 'Slow motion' }).check();
  await page.getByRole('region', { name: 'Solid' }).getByRole('radio', { name: 'Audio' }).check();
  const sample = page.getByRole('region', { name: 'Momentum' });
  await expect(sample.getByRole('radio', { name: 'Audio' })).toBeChecked();
  const [leaving, hidden, entering, popping, settled] = await sample.evaluate(el => {
    const animations = el.getAnimations({ subtree: true });
    const duration = Math.max(...animations.map(a => Number(a.effect!.getComputedTiming().endTime)));
    animations.forEach(a => a.pause());
    return [.25, .45, .55, .8, 1].map(progress => {
      animations.forEach(a => a.currentTime = progress * duration);
      return Array.from(el.querySelectorAll('input'), input => {
        const matrix = new DOMMatrixReadOnly(getComputedStyle(input, '::before').transform);
        return { scale: matrix.a, x: matrix.m41 };
      });
    });
  });
  expect(leaving[0].x).toBeGreaterThan(0);
  expect(leaving[0].scale).toBeGreaterThan(0);
  expect(leaving[0].scale).toBeLessThan(1);
  expect(hidden.map(dot => dot.scale)).toEqual([0, 0, 0]);
  expect(entering[2].x).toBeLessThan(0);
  expect(entering[2].scale).toBeGreaterThan(0);
  expect(popping[2].scale).toBeGreaterThan(1);
  expect(settled[2]).toEqual({ scale: 1, x: 0 });
});

test('Momentum stretches farther for every additional stop, even at opposite elasticity extremes', async ({ page }) => {
  await page.goto(`${url}#motion`);
  await page.getByRole('switch', { name: 'Slow motion' }).check();
  const solid = page.getByRole('region', { name: 'Solid' });
  const moving = page.getByRole('region', { name: 'Momentum' });
  for (const example of ['Pagination', 'Carousel', 'SideNav', 'NavDrawer', 'Stepper']) {
    await showMotion(page, example);
    if (example === 'NavDrawer') await solid.getByRole('button', { name: 'Open drawer' }).click();
    const stops = solid.locator('.motion-track button, .motion-drawer button');
    const marker = moving.locator('.motion-track');
    const jump = async (i: number, random: number) => {
      await page.evaluate(value => { Math.random = () => value; }, random);
      await stops.nth(i).click();
      return marker.evaluate(el => {
        const animations = el.getAnimations({ subtree: true });
        for (const animation of animations) {
          animation.pause();
          animation.currentTime = Number(animation.effect!.getTiming().duration) * .3;
        }
        const matrix = new DOMMatrixReadOnly(getComputedStyle(el, '::before').transform);
        animations.forEach(animation => animation.finish());
        return Math.max(matrix.a, matrix.d);
      });
    };
    let previous = 1;
    const count = await stops.count();
    expect(count).toBeGreaterThan(2);
    for (let i = 1; i < count; i++) {
      expect(await jump(i, 0), `${example}: ${i} stops`).toBeGreaterThan(previous);
      previous = await jump(0, .999);
    }
  }
});

test('motion samples mirror user choices, including collapsed navigation and drawer dismissal', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#motion`);
  const solid = page.getByRole('region', { name: 'Solid' });
  const moving = page.getByRole('region', { name: 'Momentum' });
  await showMotion(page, 'SideNav');
  await solid.getByRole('button', { name: 'Collapse' }).click();
  await expect(moving.getByRole('button', { name: 'Expand' })).toBeVisible();
  for (const [example, name] of [['SideNav', 'Notes'], ['Pagination', 'Page 5'], ['Stepper', 'Borrow'], ['Carousel', 'Slide 5']]) {
    await showMotion(page, example);
    await moving.getByRole('button', { name }).click();
    await expect(solid.getByRole('button', { name, pressed: true })).toBeVisible();
    expect(await moving.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await showMotion(page, 'RadioGroup');
  await solid.getByRole('radio', { name: 'Audio' }).check();
  await expect(moving.getByRole('radio', { name: 'Audio' })).toBeChecked();
  await showMotion(page, 'Slider & Meter');
  await moving.getByRole('slider').press('End');
  await expect(solid.getByRole('slider')).toHaveValue('100');
  await expect(moving.getByRole('meter')).toHaveAttribute('aria-valuenow', '100');
  await showMotion(page, 'NavDrawer');
  const open = moving.getByRole('button', { name: 'Open drawer' });
  await open.click();
  await moving.getByRole('button', { name: 'Lists' }).click();
  await expect(solid.getByRole('button', { name: 'Lists', pressed: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await expect(solid.getByRole('button', { name: 'Open drawer' })).toBeVisible();
});

test('studio preserves edits across preset tabs without losing the style lab session', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(`${url}#styles`);
  const a = page.getByRole('region', { name: 'Exploration A' });
  await a.getByLabel('Search cards').fill('Justice');
  await chooseExtra(page, '#interactions');
  await expect(activeExtra(page)).toHaveAttribute('href', '#interactions');
  const controls = page.getByRole('region', { name: 'Interactive controls' });
  await controls.getByRole('tab', { name: 'Focus' }).press('ArrowRight');
  const tab = controls.getByRole('tab', { name: 'Break' });
  await expect(tab).toBeFocused();
  await expect(controls.locator('.study-indicator')).toHaveCSS('box-shadow', /inset/);
  await controls.getByLabel('Preset name').fill('  ');
  await controls.getByRole('button', { name: 'Apply preset' }).click();
  await expect(controls.getByRole('alert')).toBeVisible();
  await controls.getByLabel('Preset name').fill('Afternoon');
  await controls.getByLabel('Sound').selectOption('Chimes');
  await controls.getByRole('slider').press('End');
  await controls.getByRole('checkbox', { name: 'Reminders' }).check();
  await controls.getByRole('radio', { name: 'Quick' }).check();
  await controls.getByRole('switch').press('Space');
  await controls.getByRole('button', { name: 'Keep notes' }).click();
  const pin = controls.getByRole('button', { name: 'Pin preset' });
  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => pin.evaluate(el => getComputedStyle(el, '::after').boxShadow)).toContain('inset');
  await controls.getByRole('button', { name: 'Apply preset' }).click();
  await expect(controls.locator('.study-status')).toContainText('Afternoon · Chimes at 100%');
  await tab.press('Home');
  await expect(controls.getByLabel('Preset name')).toHaveValue('Focus');
  await tab.click();
  await expect(controls.getByLabel('Preset name')).toHaveValue('Afternoon');
  await expect(controls.getByRole('radio', { name: 'Quick' })).toBeChecked();
  await expect(controls.getByRole('button', { name: 'Keep notes' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('combobox', { name: 'Accent', exact: true }).selectOption('amber');
  await page.getByRole('button', { name: 'Reset controls' }).click();
  await expect(controls).toHaveAttribute('data-accent', 'amber');
  await expect(controls.getByRole('radio', { name: 'Steady' })).toBeChecked();
  await expect(controls.getByRole('slider')).toHaveValue('45');
  await expect(controls.getByRole('tab', { name: 'Focus' })).toHaveAttribute('aria-selected', 'true');
  await page.goBack();
  await expect(a.getByLabel('Search cards')).toHaveValue('Justice');
});

test('preset indicators follow rapid selection, resize and reduced motion without losing edits', async ({ page }) => {
  await page.goto(`${url}#interactions`);
  const column = page.getByRole('region', { name: 'Interactive controls', exact: true });
  const tabs = column.getByRole('tablist');
  const indicator = tabs.locator('.study-indicator');
  const style = page.getByLabel('Tab style', { exact: true });
  const focus = tabs.getByRole('tab', { name: 'Focus' });
  const review = tabs.getByRole('tab', { name: 'Review' });
  const alignment = () => tabs.evaluate(list => {
    const active = list.querySelector('[aria-selected="true"]')!.getBoundingClientRect();
    const marker = list.querySelector('.study-indicator')!.getBoundingClientRect();
    return Math.abs((active.left + active.right - marker.left - marker.right) / 2);
  });
  await column.getByLabel('Preset name').fill('Deep work');
  await review.click();
  await expect(column.getByRole('tabpanel', { name: 'Review' })).toBeVisible();
  await expect.poll(alignment).toBeLessThan(1);
  await style.selectOption('underline');
  await review.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(tabs.getByRole('tab', { name: 'Break' })).toBeFocused();
  await expect.poll(alignment).toBeLessThan(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(alignment).toBeLessThan(1);
  await style.selectOption('keys');
  await expect(indicator).toBeHidden();
  await focus.click();
  await expect(focus).toHaveCSS('box-shadow', /inset/);
  await expect(column.getByLabel('Preset name')).toHaveValue('Deep work');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await style.selectOption('segment');
  await focus.press('End');
  await expect(review).toHaveAttribute('aria-selected', 'true');
  await expect(indicator).toHaveCSS('transition-duration', '0s');
  expect(await alignment()).toBeLessThan(1);
});

test('Obando UI uses the same crisp field press in Reference and Interaction studio', async ({ page }) => {
  for (const [hash, field, menu] of [
    ['reference', 'Series title', 'Read next'],
    ['interactions', 'Preset name', 'Sound']
  ]) {
    await page.goto(`${url}#${hash}`);
    if (hash === 'reference') await page.getByRole('tab', { name: 'Forms' }).click();
    const sample = hash === 'reference' ? page.getByRole('main') : page.getByRole('region', { name: 'Interactive controls' });
    const input = sample.getByLabel(field);
    const select = sample.getByLabel(menu);
    const position = await input.boundingBox();
    const rest = await input.evaluate(el => getComputedStyle(el).boxShadow);
    await input.hover();
    const caret = sample.locator('.ob-caret');
    await expect(caret).toBeVisible();
    await expect(input).toHaveCSS('box-shadow', rest);
    expect(await input.boundingBox()).toEqual(position);
    await input.click({ position: { x: 15, y: 20 } });
    await expect(caret).toHaveCount(0);
    expect(await input.evaluate(el => (el as HTMLInputElement).selectionStart)).toBe(0);
    await expect(input).toHaveCSS('box-shadow', /0px 2px 0px 0px inset$/);
    const edge = await input.evaluate(el => getComputedStyle(el).boxShadow);
    await input.press('Tab');
    if (hash === 'reference') await page.keyboard.press('Tab');
    await expect(select).toBeFocused();
    await expect(select).toHaveCSS('outline-width', '2px');
    await expect(select).toHaveCSS('outline-offset', '2px');
    const pickerShadow = await select.evaluate(el => getComputedStyle(el, '::picker(select)').boxShadow);
    expect(pickerShadow).toMatch(/0px 1px 0px 0px$/);
    await select.click();
    await expect(select).toHaveCSS('box-shadow', edge);
    await page.keyboard.press('Escape');
    await expect(select).not.toHaveCSS('box-shadow', edge);
    if (hash === 'interactions') {
      await select.selectOption('Chimes');
      await expect(select.locator('selectedcontent')).toHaveText('Chimes');
      const row = sample.getByRole('button', { name: 'Keep notes' });
      if (await row.getAttribute('aria-pressed') !== 'true') await row.click();
      await expect(row).toHaveCSS('box-shadow', edge);
    }
  }
});

test('caret reveal follows the last character without blinking or changing the input', async ({ page }) => {
  await page.goto(`${url}#reference`);
  await page.getByRole('tab', { name: 'Forms' }).click();
  const title = page.getByLabel('Series title');
  const caret = page.locator('.ob-caret');
  await page.evaluate(() => document.fonts.ready);
  for (const text of ['Thin iii', 'Wide WWW']) {
    await title.fill(text);
    await title.press('Tab');
    await page.mouse.move(0, 0);
    await title.hover();
    await expect(caret).toBeVisible();
    await expect(title).toHaveValue(text);
    const textEnd = await title.evaluate((el, value) => {
      const style = getComputedStyle(el);
      const mirror = document.createElement('span');
      mirror.style.font = style.font;
      mirror.textContent = value;
      document.body.append(mirror);
      const width = mirror.getBoundingClientRect().width;
      mirror.remove();
      return el.getBoundingClientRect().left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft) + width;
    }, text);
    expect(Math.abs((await caret.boundingBox())!.x - textEnd)).toBeLessThan(1);
    await expect(caret).toHaveCSS('animation-iteration-count', '1');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(caret).toHaveCSS('animation-name', 'none');
    await page.mouse.move(0, 0);
    await expect(caret).toHaveCount(0);
  }
  await title.fill('W'.repeat(150));
  await title.press('Tab');
  await title.hover();
  await expect(caret).toHaveCount(0);
});

test('studio keeps full accent selections, stationary inputs and a responsive dropdown face', async ({ page }) => {
  await page.goto(`${url}#interactions`);
  await page.getByRole('banner').getByLabel('Dark mode').check();
  const column = page.getByRole('region', { name: 'Interactive controls', exact: true });
  const primary = column.getByRole('button', { name: 'Apply preset' });
  const input = column.getByLabel('Preset name');
  const select = column.getByLabel('Sound');
  await page.getByRole('combobox', { name: 'Accent', exact: true }).selectOption('blue');
  const palette = await primary.evaluate(el => {
    const style = getComputedStyle(el);
    return { fill: style.backgroundColor, ink: style.color };
  });
  await expect(column.locator('.study-indicator')).toHaveCSS('background-color', palette.fill);
  await expect(column.getByRole('tab', { selected: true }).locator('.study-tab-ink')).toHaveCSS('color', palette.ink);
  await input.hover();
  await expect(input).toHaveCSS('box-shadow', /inset/);
  await input.click();
  await input.press('a');
  await expect(input).toBeFocused();
  await expect(input).toHaveCSS('outline-style', 'none');
  await expect(input).toHaveCSS('box-shadow', /inset/);
  const accentBorder = await input.evaluate(el => getComputedStyle(el).borderColor);
  await input.press('Tab');
  await select.press('Shift+Tab');
  await expect(input).toBeFocused();
  await expect(input).toHaveCSS('outline-style', 'solid');
  await expect(input).toHaveCSS('border-color', accentBorder);
  await expect(input).toHaveCSS('box-shadow', /inset/);
  await column.getByText('Preset name', { exact: true }).click();
  await expect(input).toBeFocused();
  await expect(input).toHaveCSS('outline-style', 'none');

  const faceX = () => select.evaluate(el => parseFloat(getComputedStyle(el, '::before').translate));
  const chevron = () => select.evaluate(el => getComputedStyle(el, '::picker-icon').rotate);
  await select.hover({ position: { x: 8, y: 12 } });
  await expect.poll(faceX).toBeLessThan(0);
  await expect.poll(chevron).toBe('67deg');
  await select.click();
  await expect(select).toHaveCSS('box-shadow', /inset/);
  await expect.poll(chevron).toBe('225deg');
  const selected = select.locator('option:checked');
  await expect(selected).toHaveCSS('background-color', palette.fill);
  await expect(selected).toHaveCSS('color', palette.ink);
  await page.keyboard.press('Escape');
  await expect.poll(chevron).toBe('67deg');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await input.focus();
  await select.hover({ position: { x: 8, y: 12 } });
  await expect.poll(faceX).toBe(0);
});

test('studio retains pressed cues under reduced motion on mobile', async ({ page }) => {
  await page.goto(`${url}#interactions`);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('banner').getByLabel('Dark mode').press('Space');
  const controls = page.getByRole('region', { name: 'Interactive controls' });
  await expect(controls).toHaveAttribute('data-theme', 'dark');
  const pin = controls.getByRole('button', { name: 'Pin preset' });
  await pin.hover();
  expect(await pin.evaluate(el => getComputedStyle(el, '::after').translate)).toBe('0px');
  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await controls.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(pin).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('copying appearance settings keeps the current scene, edits and keyboard controls', async ({ page }) => {
  await page.goto(`${url}#styles`);
  await page.getByRole('banner').getByLabel('Dark mode').check();
  await page.getByLabel('Scene', { exact: true }).selectOption('components');
  const b = page.getByRole('region', { name: 'Exploration B' });
  const field = b.getByLabel('Session name');
  await field.fill('Working copy');
  await page.getByLabel('Grid speed A').press('ArrowRight');
  await page.getByRole('button', { name: 'Copy A to B' }).click();
  await expect(field).toHaveValue('Working copy');
  await expect(page.getByLabel('Grid speed B', { exact: true })).toHaveValue('26');
  await expect(b.locator('.lab-preview')).toHaveAttribute('data-theme', 'dark');
  await field.click();
  await expect(field).toHaveCSS('outline-style', 'none');
  await expect(field).toHaveCSS('box-shadow', /inset/);
  await field.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(field).toHaveCSS('outline-style', 'solid');
  await page.getByLabel('Scene', { exact: true }).selectOption('updates');
  const views = b.getByRole('group', { name: 'Update Hub views' });
  await views.getByRole('button', { name: 'Official tools' }).click();
  await expect(views.getByRole('button', { name: 'Official tools' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => views.evaluate(group => {
    const tab = group.querySelector('[aria-pressed="true"]')!.getBoundingClientRect();
    const marker = group.querySelector('.study-indicator')!.getBoundingClientRect();
    return Math.abs(marker.left - tab.left);
  })).toBeLessThan(1);
  await page.reload();
  await expect(views.locator('.study-indicator')).toBeVisible();
});

test('named favorites persist, restore either side, and can be removed', async ({ page }) => {
  await page.goto(`${url}#styles`);
  const darkMode = page.getByRole('banner').getByLabel('Dark mode');
  await darkMode.press('Space');
  await expect(page.locator('.lab')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.lab-preview[data-theme="dark"]')).toHaveCount(2);
  await (await showControl(page, 'Background A')).selectOption('mesh');
  const dots = await showControl(page, 'Surface dots A');
  await dots.press('Home');
  await dots.press('ArrowRight');
  await (await showControl(page, 'Accent A')).selectOption('blue');
  await (await showControl(page, 'Secondary buttons A')).selectOption('text');
  await (await showControl(page, 'Density A')).selectOption('compact');
  await (await showControl(page, 'Motion A')).selectOption('deep');
  await page.getByLabel('Grid speed A', { exact: true }).press('ArrowRight');
  await (await showControl(page, 'Favorite name A')).fill('Quiet blue');
  await page.getByRole('button', { name: 'Save favorite A', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Load Quiet blue into B', exact: true })).toBeVisible();
  await page.reload();
  await expect(darkMode).toBeChecked();
  await expect(page.getByLabel('Grid speed A', { exact: true })).toHaveValue('26');
  await darkMode.press('Space');
  await expect(page.locator('.lab-preview[data-theme="light"]')).toHaveCount(2);
  await expect(await showControl(page, 'Background A')).toHaveValue('mesh');
  await page.getByRole('button', { name: 'Load Quiet blue into B', exact: true }).click();
  await expect(darkMode).toBeChecked();
  await expect(page.locator('.lab-preview[data-theme="dark"]')).toHaveCount(2);
  for (const [label, value] of [
    ['Grid speed B', '26'],
    ['Background B', 'mesh'],
    ['Surface dots B', '1'],
    ['Accent B', 'blue'],
    ['Secondary buttons B', 'text'],
    ['Density B', 'compact']
  ]) {
    await expect(await showControl(page, label)).toHaveValue(value);
  }
  await expect(await showControl(page, 'Motion B')).toHaveValue('deep');
  await page.getByRole('button', { name: 'Remove favorite Quiet blue', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Load Quiet blue into B', exact: true })).toHaveCount(0);
});

test('every scene remains usable on a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await page.goto(`${url}#styles`);
  for (const scene of ['components', 'deck', 'draft', 'comics', 'updates']) {
    await page.getByLabel('Scene', { exact: true }).selectOption(scene);
    for (const side of ['A', 'B']) {
      await expect(page.getByRole('region', { name: `Exploration ${side}`, exact: true })).toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), scene).toBe(true);
  }
  await page.screenshot({ path: test.info().outputPath('mobile-comparison.png'), fullPage: true });
});

test('Obando UI keeps add keys tactile and species selection separate from drafting', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 960 });
  await page.goto(`${url}#styles`);
  const b = page.getByRole('region', { name: 'Scrollable preview B' });
  const add = b.getByRole('button', { name: 'Add For Justice!' });
  const depth = () => add.evaluate(el => getComputedStyle(el, '::after').boxShadow);
  await expect(add).toHaveCSS('width', '44px');
  await expect.poll(depth).not.toBe('none');
  await add.hover();
  await page.mouse.down();
  await expect.poll(depth).toContain('inset');
  await page.mouse.up();
  await expect(add).toBeDisabled();
  await expect.poll(depth).toBe('none');
  const remove = b.getByRole('button', { name: 'Remove For Justice!' });
  await expect(remove).toHaveCSS('width', '44px');
  await remove.hover();
  await page.mouse.down();
  await expect.poll(() => remove.evaluate(el => getComputedStyle(el, '::after').boxShadow)).toContain('inset');
  await page.mouse.up();
  await expect(add).toBeEnabled();
  await expect(b.getByRole('button', { name: 'View details' })).toHaveCSS('box-shadow', 'none');

  await page.getByLabel('Scene', { exact: true }).selectOption('draft');
  const row = b.getByRole('button', { name: /^Dratini/ });
  await row.click();
  await expect(row).toHaveAttribute('aria-pressed', 'true');
  await expect(row.locator('.ob-indicator')).toHaveCSS('transition-property', /--ob-press-scale/);
  await expect(row.locator('.ob-indicator svg')).toHaveCSS('transform', 'none');
  await expect(b.locator('.lab-species-art')).toHaveCSS('animation-name', 'ob-reveal');
  await expect(b.getByRole('button', { name: 'Draft Dratini' })).toBeInViewport();
  const shortlist = b.getByRole('button', { name: 'Shortlist', exact: true });
  await expect(shortlist).toHaveAttribute('aria-pressed', 'false');
  await shortlist.press('Space');
  await expect(shortlist).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => shortlist.evaluate(el => getComputedStyle(el, '::after').boxShadow)).toContain('inset');
  await expect(row).toContainText('Shortlist');
  await shortlist.click();
  await expect(shortlist).toHaveAttribute('aria-pressed', 'false');
  await expect(row).not.toContainText('Shortlist');
  await expect(b.locator('.lab-turn')).toContainText('12 remaining');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await b.getByRole('button', { name: /^Pikachu/ }).press('Space');
  await expect(row).toHaveAttribute('aria-pressed', 'false');
  await expect(b.locator('.lab-species-preview h4')).toHaveText('Pikachu');
  await expect(b.locator('.lab-species-list [aria-pressed="true"] .ob-indicator')).toHaveCSS('transition-duration', '0s');
  await expect(b.locator('.lab-species-art')).toHaveCSS('animation-name', 'none');
  await expect(b.locator('.lab-stat-track > span').last()).toHaveCSS('transition-duration', '0s');
});

test('Obando UI distinguishes selected series, checked updates and momentary menu presses', async ({ page }) => {
  await page.goto(`${url}#styles`);
  const scene = page.getByLabel('Scene', { exact: true });
  const b = page.getByRole('region', { name: 'Scrollable preview B' });
  await scene.selectOption('comics');
  const series = b.getByRole('button', { name: /Paper City/ });
  const cover = series.locator('.lab-comic-cover');
  const originalCover = await cover.evaluate(el => getComputedStyle(el).backgroundColor);
  await series.hover();
  await expect(cover).not.toHaveCSS('transform', 'none');
  await series.click();
  await expect(series).toHaveAttribute('aria-pressed', 'true');
  await expect(cover).not.toHaveCSS('background-color', originalCover);
  await expect(cover).toHaveCSS('transform', 'none');
  await expect(b.getByRole('region', { name: 'Selected series details' })).toContainText('Paper City');
  const review = b.getByRole('button', { name: 'Review import' });
  await expect.poll(() => review.evaluate(el => getComputedStyle(el, '::after').boxShadow)).not.toBe('none');
  await review.click();
  await page.getByRole('dialog').press('Escape');
  await expect(review).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await b.getByRole('button', { name: /Night Orchard/ }).hover();
  await expect(b.locator('.lab-comic-cover').first()).toHaveCSS('transform', 'none');

  await scene.selectOption('updates');
  const update = b.getByRole('button', { name: /Canvas Studio/ });
  await update.press('Space');
  await expect(update).toHaveAttribute('aria-pressed', 'false');
  await update.press('Space');
  await expect(update).toHaveCSS('box-shadow', /inset/);
  await expect(update.locator('.ob-indicator')).toHaveCSS('transition-duration', '0s');

  await scene.selectOption('components');
  await b.getByRole('button', { name: 'Session actions' }).click();
  const item = b.getByRole('button', { name: 'Use a fresh name' });
  await item.hover();
  await page.mouse.down();
  await expect(item).toHaveCSS('box-shadow', /0px 2px 0px 0px inset$/);
  await page.mouse.up();
  await expect(b.getByLabel('Session name')).toHaveValue('Untitled session');
});

test('sample workflows change only their own pane and require explicit confirmations', async ({ page }) => {
  await page.goto(`${url}#styles`);
  const a = page.getByRole('region', { name: 'Exploration A', exact: true });
  const b = page.getByRole('region', { name: 'Exploration B', exact: true });
  await a.getByRole('button', { name: 'Add For Justice!', exact: true }).click();
  await expect(a.locator('.lab-stat')).toContainText('7');
  await expect(b.locator('.lab-stat')).toContainText('6');
  await a.getByRole('button', { name: 'Save deck', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm sample save', exact: true }).click();
  await expect(a.locator('.lab-scene-status')).toContainText('7 cards');
  await a.getByRole('button', { name: 'Clear deck', exact: true }).press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(a.getByRole('button', { name: 'Clear deck', exact: true })).toBeFocused();
  await expect(a.locator('.lab-stat')).toContainText('7');

  await page.getByLabel('Scene', { exact: true }).selectOption('draft');
  await a.getByRole('button', { name: 'Draft Bulbasaur', exact: true }).click();
  await expect(a.locator('.lab-scene-status')).toContainText('Bulbasaur drafted');
  await expect(b.getByRole('button', { name: 'Draft Bulbasaur', exact: true })).toBeEnabled();
  await a.getByRole('button', { name: 'Simulate opponent pick', exact: true }).click();
  await a.getByRole('button', { name: 'Simulate opponent pick', exact: true }).click();
  await expect(a.locator('.lab-turn')).toContainText('Your turn');
  await expect(a.locator('.lab-turn')).toContainText('9 remaining');

  await page.getByLabel('Scene', { exact: true }).selectOption('comics');
  await a.getByRole('button', { name: 'Mark as read', exact: true }).click();
  await expect(a.getByRole('region', { name: 'Selected series details' })).toContainText('Caught up');
  await expect(b.getByRole('region', { name: 'Selected series details' })).toContainText('4 unread');
  await a.getByRole('button', { name: 'Review import', exact: true }).click();
  await page.getByRole('button', { name: 'Import sample issues', exact: true }).click();
  await expect(a.getByRole('region', { name: 'Selected series details' })).toContainText('Low Tide Dispatch');
  await expect(b).not.toContainText('Low Tide Dispatch');

  await page.getByLabel('Scene', { exact: true }).selectOption('updates');
  await a.getByRole('button', { name: 'Review selected', exact: true }).click();
  await expect(page.getByRole('dialog').locator('.lab-approval-list li')).toHaveCount(2);
  await page.getByRole('button', { name: 'Confirm simulation', exact: true }).click();
  await expect(a.locator('.lab-scene-status')).toContainText('No system changes');
  await a.getByRole('button', { name: 'Activity (2)', exact: true }).click();
  await expect(a).toContainText('nothing was installed');
  await expect(b.getByRole('button', { name: 'Review selected', exact: true })).toBeEnabled();
});

test('dark component overlays, keyboard return, and reduced-motion changes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto(`${url}#styles`);
  await page.getByLabel('Scene', { exact: true }).selectOption('components');
  await page.getByRole('banner').getByLabel('Dark mode').press('Space');
  const b = page.getByRole('region', { name: 'Exploration B', exact: true });
  const review = b.getByRole('button', { name: 'Review changes', exact: true });
  await review.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(element => getComputedStyle(element).colorScheme)).toBe('dark');
  await expect(dialog.getByLabel('Review note', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(review).toBeFocused();
  await b.getByLabel('Preview state', { exact: true }).selectOption('error');
  await expect(b.getByRole('alert')).toContainText('Example error');

  await page.getByLabel('Scene', { exact: true }).selectOption('updates');
  await (await showControl(page, 'Motion B')).selectOption('deep');
  const background = b.locator('.lab-background');
  await expect.poll(() => background.evaluate(element => element.style.getPropertyValue('--lab-scroll-y'))).not.toBe('');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.lab-motion-note')).toContainText('Reduced motion');
  await expect(page.getByLabel('Grid speed B', { exact: true })).toBeDisabled();
  const normalOffset = await b.locator('.lab-viewport').evaluate(element => -(element.scrollTop % 27.7128));
  await expect.poll(() => b.locator('.lab-honeycomb').evaluate(element => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42)).toBeCloseTo(normalOffset, 3);
});

test('unreadable favorites survive startup and edits until explicit replacement', async ({ page }) => {
  const future = JSON.stringify({ version: 999, favorites: [{ name: 'Keep this' }] });
  await page.goto(`${url}#styles`);
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [STORAGE_KEY, future]);
  await page.reload();
  const replace = page.getByRole('button', { name: 'Replace unreadable data' });
  await expect(replace).toBeVisible();
  await page.getByRole('banner').getByLabel('Dark mode').check();
  expect(await page.evaluate(key => localStorage.getItem(key), STORAGE_KEY)).toBe(future);
  await replace.click();
  await expect(replace).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('banner').getByLabel('Dark mode')).toBeChecked();
});

test('stale tabs cannot overwrite a newer favorite', async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`${url}#styles`);
  const stale = await context.newPage();
  await stale.goto(`${url}#showcase`);
  await expect(stale.getByLabel('Sample app')).toBeVisible();
  const name = 'W'.repeat(60);
  await page.getByLabel('Favorite name A').fill(name);
  await page.getByRole('button', { name: 'Save favorite A' }).click();
  await expect(page.getByRole('button', { name: `Load ${name} into A` })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await stale.getByRole('banner').getByLabel('Dark mode').check();
  await stale.getByRole('link', { name: 'Playground' }).click();
  await expect(stale.getByText(/changed in another tab/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: `Load ${name} into A` })).toBeVisible();
});

test('Back closes the previous modal and a new comparison scene starts at the top', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto(`${url}#feedback`);
  await chooseExtra(page, '#styles');
  const a = page.getByRole('region', { name: 'Scrollable preview A' });
  await a.getByRole('button', { name: 'Save deck' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.locator('dialog:modal')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset samples' }).click();
  await chooseExtra(page, '#styles');
  await a.evaluate(el => el.scrollTop = el.scrollHeight);
  await page.getByLabel('Scene', { exact: true }).selectOption('draft');
  await expect.poll(() => a.evaluate(el => el.scrollTop)).toBe(0);
});

test('reset restores the original session content, controls and validation state', async ({ page }) => {
  await page.goto(`${url}#showcase`);
  await page.getByLabel('Sample app').selectOption('components');
  const app = page.getByRole('region', { name: 'App preview' });
  const notes = app.getByLabel('Session notes');
  const initialNotes = await notes.inputValue();
  await notes.fill('Draft');
  await app.getByLabel('Session template').selectOption('game');
  await app.getByLabel('Private session').check();
  await app.getByLabel('Session name').fill('');
  await app.getByRole('button', { name: 'Review changes' }).click();
  await app.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(notes).toHaveValue(initialNotes);
  await expect(app.getByLabel('Session template')).toHaveValue('workshop');
  await expect(app.getByLabel('Private session')).not.toBeChecked();
  await expect(app.getByRole('alert')).toHaveCount(0);
});

test('storage failures are visible without blocking comparison', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage blocked for test', 'QuotaExceededError'); };
  });
  await page.goto(`${url}#styles`);
  await page.getByRole('banner').getByLabel('Dark mode').press('Space');
  await expect(page.getByRole('status').filter({ hasText: 'Could not persist' })).toBeVisible();
  await (await showControl(page, 'Favorite name B')).fill('Unsynced direction');
  await page.getByRole('button', { name: 'Save favorite B', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Load Unsynced direction into A', exact: true })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Could not persist' })).toBeVisible();
});

test('legacy favorites remain intact when used as a motion baseline', async ({ page }) => {
  const config = {
    theme: 'dark', background: 'mesh', surfaceDots: 1, accent: 'blue',
    secondary: 'text', density: 'compact', motion: true
  };
  await page.addInitScript(({ key, value }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
  }, {
    key: STORAGE_KEY,
    value: JSON.stringify({
      version: 1, scene: 'components',
      configs: { A: config, B: { ...config, motion: false } },
      favorites: [{ id: 'saved-baseline', name: 'Baseline', scene: 'updates', config }]
    })
  });
  await page.goto(`${url}#styles`);
  await expect(await showControl(page, 'Motion A')).toHaveValue('natural');
  await expect(await showControl(page, 'Motion B')).toHaveValue('natural');
  await expect(page.getByRole('banner').getByLabel('Dark mode')).toBeChecked();
  await page.getByLabel('Saved baseline', { exact: true }).selectOption('saved-baseline');
  await page.getByRole('button', { name: 'Compare from baseline', exact: true }).click();
  await expect(page.getByLabel('Scene', { exact: true })).toHaveValue('updates');
  for (const side of ['A', 'B']) {
    for (const [label, value] of [
      ['Background', 'mesh'], ['Surface dots', '1'],
      ['Accent', 'blue'], ['Secondary buttons', 'text'], ['Density', 'compact']
    ]) await expect(await showControl(page, `${label} ${side}`)).toHaveValue(value);
  }
  await expect(await showControl(page, 'Motion A')).toHaveValue('fixed');
  await expect(await showControl(page, 'Motion B')).toHaveValue('deep');
  await (await showControl(page, 'Motion B')).selectOption('illuminate');
  await page.reload();
  await expect(await showControl(page, 'Motion B')).toHaveValue('illuminate');
  await page.getByRole('button', { name: 'Load Baseline into B', exact: true }).click();
  await expect(await showControl(page, 'Motion B')).toHaveValue('natural');
  await page.getByLabel('Saved baseline', { exact: true }).selectOption('saved-baseline');
  await page.getByRole('button', { name: 'Remove favorite Baseline', exact: true }).click();
  await expect(page.getByLabel('Saved baseline', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Compare from baseline', exact: true })).toHaveCount(0);
});

test('previous scroll comparisons and mouse favorites migrate to the new motion controls', async ({ page }) => {
  const config = {
    theme: 'light', background: 'open', surfaceDots: 2, accent: 'green',
    secondary: 'text', density: 'comfortable', motion: 'scroll'
  };
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: STORAGE_KEY,
    value: JSON.stringify({
      version: 2, scene: 'components',
      configs: { A: config, B: { ...config, theme: 'dark', motion: 'feedback' } },
      favorites: [{ id: 'legacy', name: 'Legacy', scene: 'deck', config: { ...config, theme: 'dark', motion: 'pointer' } }]
    })
  });
  await page.goto(`${url}#styles`);
  await expect(page.locator('.lab-preview[data-theme="light"]')).toHaveCount(2);
  await expect(page.getByLabel('Motion A', { exact: true })).toHaveValue('deep');
  await expect(page.getByLabel('Motion B', { exact: true })).toHaveValue('natural');
  await expect(page.locator('option[value="pointer"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Load Legacy into A' }).click();
  await expect(page.getByLabel('Motion A', { exact: true })).toHaveValue('natural');
  await expect(page.locator('.lab-preview[data-theme="dark"]')).toHaveCount(2);
});

test('fixed, deep and natural backgrounds respond only to their own frame and live speed', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto(`${url}#styles`);
  const a = page.getByRole('region', { name: 'Exploration A', exact: true });
  const b = page.getByRole('region', { name: 'Exploration B', exact: true });
  const viewport = b.locator('.lab-viewport');
  const motion = page.getByLabel('Motion B', { exact: true });
  const speed = page.getByLabel('Grid speed B', { exact: true });
  const gridY = () => b.locator('.lab-honeycomb').evaluate(element => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42);
  await viewport.scrollIntoViewIfNeeded();
  await viewport.hover();
  await page.mouse.wheel(0, 20);
  await expect.poll(gridY).toBeCloseTo(-5);
  expect(await a.locator('.lab-viewport').evaluate(element => element.scrollTop)).toBe(0);
  await speed.press('ArrowRight');
  await expect.poll(gridY).toBeCloseTo(-5.2);
  await speed.press('Home');
  await expect.poll(gridY).toBe(0);
  await speed.press('End');
  await expect.poll(gridY).toBeCloseTo(-20);
  await motion.selectOption('fixed');
  await expect(speed).toBeDisabled();
  await viewport.evaluate(element => { element.scrollTop = 25; });
  await expect.poll(gridY).toBe(0);
  await motion.selectOption('natural');
  await expect.poll(gridY).toBeCloseTo(-25);
  await motion.selectOption('deep');
  await speed.press('Home');
  await speed.press('ArrowRight');
  await expect.poll(gridY).toBeCloseTo(-0.25);
  await page.evaluate(() => window.scrollBy(0, 160));
  await viewport.hover();
  expect(await gridY()).toBeCloseTo(-0.25);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(gridY).toBeCloseTo(-25);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(gridY).toBeCloseTo(-0.25);
});

test('v3 foreground feedback favorites can pair with parallax without changing the saved original', async ({ page }) => {
  const config = {
    background: 'mesh', surfaceDots: 2, accent: 'amber', speed: 25,
    secondary: 'outlined', density: 'comfortable', motion: 'feedback'
  };
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value), {
    key: STORAGE_KEY,
    value: JSON.stringify({
      version: 3, scene: 'deck', theme: 'dark',
      configs: { A: { ...config, motion: 'deep' }, B: config },
      favorites: [{ id: 'legacy', name: 'Amber', scene: 'deck', theme: 'dark', config }]
    })
  });
  await page.goto(`${url}#styles`);
  await page.getByLabel('Saved baseline', { exact: true }).selectOption('legacy');
  await page.getByRole('button', { name: 'Compare from baseline' }).click();
  await expect(page.getByLabel('Grid speed B', { exact: true })).toHaveValue('25');
  await (await showControl(page, 'Accent B')).selectOption('green');
  await page.getByRole('button', { name: 'Load Amber into B' }).click();
  await expect(page.getByLabel('Accent B', { exact: true })).toHaveValue('amber');
  await expect(page.getByLabel('Motion B', { exact: true })).toHaveValue('natural');
});

test('magnetic face follows the pointer while its hit target stays put and the open menu stays down', async ({ page }) => {
  await page.goto(`${url}#styles`);
  await page.getByLabel('Scene', { exact: true }).selectOption('components');
  const b = page.getByRole('region', { name: 'Scrollable preview B' });
  const button = b.getByRole('button', { name: 'Session actions' });
  const faceX = () => button.evaluate(el => parseFloat(getComputedStyle(el, '::after').translate));
  const depth = () => button.evaluate(el => getComputedStyle(el, '::after').boxShadow);
  await button.scrollIntoViewIfNeeded();
  const target = await button.boundingBox();
  await button.hover({ position: { x: 8, y: 10 } });
  await expect.poll(faceX).toBeLessThan(-1);
  await button.hover({ position: { x: 110, y: 22 } });
  await expect.poll(faceX).toBeGreaterThan(1);
  expect(await button.boundingBox()).toEqual(target);
  await page.mouse.down();
  await expect.poll(depth).toContain('inset');
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(faceX).toBe(0);
  expect(await depth()).toContain('inset');
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect.poll(depth).not.toContain('inset');
  await button.hover({ position: { x: 8, y: 10 } });
  await expect.poll(faceX).toBeLessThan(-1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(faceX).toBe(0);
  await expect.poll(() => button.evaluate(el => el.style.getPropertyValue('--ob-pull-x'))).toBe('');
});

test('magnetic controls remain recessed only while open, checked or selected', async ({ page }) => {
  await page.goto(`${url}#styles`);
  await page.getByLabel('Scene', { exact: true }).selectOption('components');
  const b = page.getByRole('region', { name: 'Scrollable preview B' });
  const select = b.getByLabel('Session template');
  await select.click();
  await expect(select).toHaveCSS('box-shadow', /inset/);
  await page.keyboard.press('Escape');
  await expect(select).not.toHaveCSS('box-shadow', /inset/);
  const toggle = b.getByRole('switch', { name: 'Private session' });
  await toggle.press('Space');
  await expect(toggle).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(toggle).toHaveCSS('box-shadow', /inset/);
  await toggle.press('Space');
  await expect(toggle).not.toHaveCSS('box-shadow', /inset/);
  const row = b.getByRole('button', { name: /Keep the shared checklist/ });
  await row.hover();
  await expect(row).toHaveCSS('box-shadow', /inset/);
  await row.click();
  await expect(row).not.toHaveCSS('box-shadow', /inset/);
});

test('illumination and foreground feedback stay local to the pointer and controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto(`${url}#styles`);
  const b = page.getByRole('region', { name: 'Exploration B', exact: true });
  const viewport = b.locator('.lab-viewport');
  const background = b.locator('.lab-background');
  await (await showControl(page, 'Motion B')).selectOption('illuminate');
  const litBounds = await b.locator('.lab-preview').boundingBox();
  expect(litBounds).not.toBeNull();
  await page.mouse.move(litBounds!.x + 80, litBounds!.y + 70);
  await expect.poll(() => background.evaluate(element => element.style.getPropertyValue('--lab-illumination'))).toBe('1');
  expect(await b.locator('.lab-honeycomb').evaluate(element => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42)).toBe(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => background.evaluate(element => element.style.getPropertyValue('--lab-illumination'))).toBe('');
  expect(await b.locator('.lab-hex-highlight').evaluate(element => getComputedStyle(element).opacity)).toBe('0');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.mouse.move(0, 0);
  await expect.poll(() => background.evaluate(element => element.style.getPropertyValue('--lab-illumination'))).toBe('');
  await b.locator('.lab-preview').dispatchEvent('pointermove', { pointerType: 'touch', clientX: litBounds!.x + 80, clientY: litBounds!.y + 70 });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
  expect(await background.evaluate(element => element.style.getPropertyValue('--lab-illumination'))).toBe('');

  await page.getByLabel('Scene', { exact: true }).selectOption('updates');
  const review = b.getByRole('button', { name: 'Review selected', exact: true });
  await review.hover();
  await expect.poll(() => review.evaluate(element => getComputedStyle(element, '::after').boxShadow)).not.toBe('none');
  await expect(page.getByLabel('Motion B', { exact: true })).toHaveValue('illuminate');
  await page.getByLabel('Scene', { exact: true }).selectOption('deck');
  const field = b.getByLabel('Search cards', { exact: true });
  await field.hover();
  await expect(field).toHaveCSS('box-shadow', /inset/);
  await page.mouse.move(0, 0);
  await field.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(field).toBeFocused();
  await expect(field).toHaveCSS('outline-style', 'solid');
  await viewport.evaluate(element => { element.scrollTop = 0; });
  await viewport.focus();
  await page.keyboard.press('PageDown');
  await expect.poll(() => viewport.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
});

test('reference dropdown swaps whole labels without moving the control or retaining stale text', async ({ page }) => {
  await page.goto(`${url}#reference`);
  await page.getByRole('tab', { name: 'Forms' }).click();
  const select = page.getByRole('combobox', { name: 'Read next' });
  // Opening a native picker can scroll the page to fit its options.
  const placement = () => select.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return [rect.left + scrollX, rect.top + scrollY, rect.width, rect.height];
  });
  const start = await placement();
  const label = select.locator('selectedcontent');
  const outgoing = select.locator('button span[aria-hidden]');
  await select.click();
  const option = select.getByRole('option', { name: 'Night Orchard' });
  await option.click();
  await expect(select).toHaveValue('night');
  await expect(label).toHaveText('Night Orchard');
  await select.selectOption({ label: 'The Last Orbit' });
  await expect(label).toHaveText('The Last Orbit');
  await expect(outgoing).toBeEmpty();
  expect(await placement()).toEqual(start);
  await page.getByRole('radio', { name: 'Fade', exact: true }).check();
  await select.selectOption({ label: 'Paper City' });
  await expect(label).toHaveText('Paper City');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(outgoing).toBeEmpty();
  await select.selectOption({ label: 'Night Orchard' });
  await expect(label).toHaveText('Night Orchard');
  expect(await label.evaluate(el => el.getAnimations().length)).toBe(0);
});

test('reference dialog entrances respect reduced motion and restore focus', async ({ page }) => {
  await page.goto(`${url}#reference`);
  await page.getByRole('tab', { name: 'Feedback' }).click();
  const entrance = page.getByLabel('Dialog entrance');
  await expect(entrance).toHaveValue('lift');
  const open = page.getByRole('button', { name: 'Open dialog' });
  const dialog = page.getByRole('dialog', { name: 'Update reading progress' });
  for (const [mode, animation] of [['lift', 'ob-dialog-lift'], ['scale', 'dialog-scale'], ['backdrop', 'none'], ['fade', 'none']]) {
    await entrance.selectOption(mode);
    await open.press('Enter');
    await expect(dialog).toHaveCSS('animation-name', animation);
    const dim = await dialog.evaluate(el => getComputedStyle(el, '::backdrop').animationName);
    expect(dim).toBe(mode === 'fade' ? 'none' : 'ob-dialog-dim');
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
    await expect(dialog).toBeHidden();
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await entrance.selectOption('scale');
  await open.click();
  await expect(dialog).toHaveCSS('animation-name', 'none');
  await expect(dialog).toHaveCSS('transition-duration', '0s');
});

test('reference field focus choices keep edits and the caret in place', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 960 });
  await page.goto(`${url}#reference`);
  await page.getByRole('tab', { name: 'Forms' }).click();
  const title = page.getByLabel('Series title');
  const note = page.getByLabel('Reading note');
  const atRest = await title.boundingBox();
  const noteShadow = await note.evaluate(el => getComputedStyle(el).boxShadow);
  await note.hover();
  await expect(page.locator('.ob-caret')).toBeVisible();
  await expect(note).toHaveCSS('box-shadow', noteShadow);
  await title.click();
  await expect(title).toHaveCSS('box-shadow', /0px 2px 0px 0px inset$/);
  await title.fill('Weekend reads');
  await page.getByLabel('Accent sweep').check();
  await title.click();
  await expect(title).toHaveCSS('background-size', '100% 2px');
  await expect(title).toHaveCSS('outline-style', 'none');
  await expect(title).toHaveValue('Weekend reads');
  expect(await title.boundingBox()).toEqual(atRest);
  await title.press('Tab');
  await expect(note).toBeFocused();
  await expect(note).toHaveCSS('outline-style', 'solid');
  await expect(note).toHaveCSS('background-size', '100% 2px');
  await expect(title).toHaveCSS('background-size', '0% 2px');
  await note.fill('');
  await expect(note).toHaveAccessibleDescription('Enter a note.');
  await expect(note).toHaveCSS('background-size', '0% 2px');
  await title.fill('');
  await title.press('Tab');
  await title.hover();
  await expect(page.locator('.ob-caret')).toHaveCount(0);
  await expect(title).toHaveCSS('box-shadow', /inset$/);
  await page.getByRole('button', { name: 'Reset examples' }).click();
  await expect(page.getByLabel('Gentle press')).toBeChecked();
});

test.describe('reference field focus on touch', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 800 }, reducedMotion: 'reduce' });

  test('tint is immediate in dark mode without an extra ring', async ({ page }) => {
    await page.goto(`${url}#reference`);
    await page.getByRole('switch', { name: 'Dark mode' }).check();
    await page.getByRole('tab', { name: 'Forms' }).tap();
    await page.getByLabel('Soft tint').tap();
    const note = page.getByLabel('Reading note');
    const fill = await note.evaluate(el => getComputedStyle(el).backgroundColor);
    await note.tap();
    await expect(note).toBeFocused();
    await expect(note).not.toHaveCSS('background-color', fill);
    await expect(note).toHaveCSS('outline-style', 'none');
    expect(await note.evaluate(el => el.getAnimations().length)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});

test('reference busy preview confirms completion without changing the bookmark', async ({ page }) => {
  await page.clock.install();
  await page.goto(`${url}#reference`);
  const busy = page.getByLabel('Simulate busy');
  await page.getByRole('button', { name: 'Add bookmark' }).click();
  await busy.check();
  const saving = page.getByRole('button', { name: 'Saving…' });
  await expect(saving).toBeDisabled();
  await expect(saving.locator('.ob-feedback-spinner')).toBeVisible();
  await busy.uncheck();
  await expect(page.getByRole('button', { name: 'Saved', exact: true }).locator('svg')).toBeVisible();
  await page.clock.fastForward(1400);
  await expect(page.getByRole('button', { name: 'Remove bookmark' })).toBeEnabled();
  await busy.check();
  await busy.uncheck();
  await page.getByRole('button', { name: 'Reset examples' }).click();
  await expect(page.getByRole('button', { name: 'Add bookmark' })).toBeEnabled();
});

test('Obando UI releases 2px button presses and keeps lighter checked insets', async ({ page }) => {
  for (const hash of ['reference', 'interactions']) {
    await page.goto(`${url}#${hash}`);
    const reference = hash === 'reference';
    const sample = reference ? page.getByRole('main') : page.getByRole('region', { name: 'Interactive controls' });
    const button = sample.getByRole('button', { name: reference ? /bookmark/i : 'Apply preset' });
    const depth = () => button.evaluate(el => getComputedStyle(el, '::after').boxShadow);
    await button.hover();
    await page.mouse.down();
    await expect.poll(depth).toMatch(/0px 2px 0px 0px inset$/);
    await page.mouse.up();
    await expect.poll(depth).not.toContain('inset');

    if (reference) {
      await sample.getByRole('tab', { name: 'Forms' }).click();
      expect(await sample.locator('.ob-tabs').evaluate(el => getComputedStyle(el, '::before').boxShadow))
        .toMatch(/0px 2px 0px 0px inset$/);
    } else {
      await expect(sample.locator('.study-indicator')).toHaveCSS('box-shadow', /0px 2px 0px 0px inset$/);
    }
    const choices = reference ? ['Notes', 'Weekly', 'Lock title, note and series'] : ['Reminders', 'Quick', 'Private'];
    for (const label of choices) {
      const choice = sample.getByLabel(label, { exact: true });
      await choice.check();
      await page.mouse.move(0, 0);
      await expect(choice).toHaveCSS('box-shadow', /0px 1px 0px 0px inset$/);
    }
  }
});

test('reference preserves edits between component categories', async ({ page }) => {
  await page.goto(`${url}#reference`);
  const panel = page.getByRole('tabpanel');
  const headings = () => panel.getByRole('heading', { level: 3 });
  await expect(headings()).toHaveText(['Button', 'ActionMenu', 'SelectableRow']);
  await panel.getByLabel('Simulate busy').check();
  await expect(panel.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  const move = panel.getByRole('button', { name: 'Move to shelf' });
  await openMenuWithLift(move, 3);
  await expect(panel.getByRole('button', { name: 'Up next' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(move).toBeFocused();
  await expect(panel.getByText('Shelf: Up next')).toBeVisible();
  await panel.getByRole('button', { name: /Paper City/ }).click();
  await expect(panel.getByText(/Field Notes Comics/)).toBeVisible();
  await page.getByRole('tab', { name: 'Actions' }).press('ArrowRight');
  const forms = page.getByRole('tab', { name: 'Forms' });
  await expect(forms).toBeFocused();
  await expect(headings()).toHaveText(['TextField', 'Textarea', 'Select', 'Checkbox', 'RadioGroup', 'Switch']);
  await panel.getByLabel('Inner line').check();
  const title = panel.getByLabel('Series title');
  await title.click();
  await expect(title).toHaveCSS('outline-style', 'none');
  await expect(title).toHaveCSS('box-shadow', /0px 0px 0px 1px inset/);
  await title.fill('');
  await expect(title).toHaveAccessibleDescription('Enter a series title.');
  await expect(title).toHaveCSS('outline-style', 'solid');
  await title.fill('Notes for Saturday');
  await title.press('Tab');
  await expect(panel.getByLabel('Reading note')).toHaveCSS('outline-style', 'solid');
  await panel.getByLabel('Reading note').click();
  await expect(panel.getByLabel('Reading note')).toHaveCSS('box-shadow', /0px 0px 0px 1px inset/);
  await panel.getByLabel('Read next').selectOption({ label: 'Night Orchard' });
  const all = panel.getByLabel('Include all extras');
  await expect(all).toBeChecked({ indeterminate: true });
  const mark = () => all.evaluate(el => getComputedStyle(el, '::before').clipPath);
  const bar = await mark();
  expect(await all.evaluate(el => getComputedStyle(el, '::before').transitionProperty)).toContain('clip-path');
  await all.press('Space');
  await expect(panel.getByLabel('Notes', { exact: true })).toBeChecked();
  await expect.poll(mark).not.toBe(bar);
  await panel.getByLabel('Notes', { exact: true }).uncheck();
  await expect.poll(mark).toBe(bar);
  await panel.getByLabel('Notes', { exact: true }).check();
  await panel.getByLabel('Weekly').check();
  await expect(panel.getByRole('alert')).toHaveCount(0);
  await panel.getByRole('switch', { name: /Lock title/ }).check();
  await expect(title).toBeDisabled();
  await forms.press('End');
  await expect(headings()).toHaveText(['Dialog', 'Drawer', 'Notice']);
  await expect(panel.getByRole('region', { name: 'Notice' }).getByRole('status')).toHaveCount(4);
  await expect(panel.getByRole('alert')).toContainText('missing');
  const open = panel.getByRole('button', { name: 'Open dialog' });
  await open.click();
  await page.getByRole('button', { name: 'Mark all read' }).click();
  await expect(open).toBeFocused();
  await expect(panel.getByText(/0 unread/)).toBeVisible();
  await panel.getByRole('button', { name: 'Open drawer' }).click();
  await expect(page.getByRole('dialog', { name: 'Series details' })).toContainText('Shelf: Up next');
  await page.keyboard.press('Escape');
  await forms.click();
  await expect(title).toHaveValue('Notes for Saturday');
  await page.getByRole('button', { name: 'Reset examples' }).click();
  await expect(title).toBeEnabled();
  await expect(title).toHaveValue('The Last Orbit');
});

test('Obando UI keeps Layered depth, dither and keyboard overlays scoped in both themes', async ({ page }) => {
  await page.goto(`${url}#reference`);
  const region = page.getByRole('main').locator('.ob-refined');
  const surface = region.getByRole('region', { name: 'Button', exact: true });
  const dither = (el: Element) => getComputedStyle(el, '::before').opacity;
  for (const dark of [false, true]) {
    await page.getByRole('banner').getByLabel('Dark mode').setChecked(dark);
    await page.getByRole('tab', { name: 'Actions' }).click();
    const edge = await surface.evaluate(el => getComputedStyle(el).boxShadow);
    expect(edge).toMatch(/0px 1px 0px 0px$/);
    await expect(surface).toHaveCSS('border-color', dark ? 'rgb(70, 81, 102)' : 'rgb(211, 213, 220)');
    expect(await surface.evaluate(dither)).toBe('0.02');
    await expect(region.locator('.ob-row[aria-pressed=true]')).toHaveCSS('box-shadow', /0px 2px 0px 0px inset$/);
    const menu = region.getByRole('button', { name: 'Move to shelf' });
    await menu.click();
    const popup = region.getByRole('group', { name: 'Move to shelf' });
    await expect(popup).toHaveCSS('box-shadow', edge);
    for (const target of [menu, popup, region.locator('.ob-row').first()]) {
      expect(await target.evaluate(el => getComputedStyle(el, '::before').content)).toBe('none');
    }
    await page.keyboard.press('Escape');
    await page.getByRole('tab', { name: 'Feedback' }).click();
    await expect(region.getByRole('alert')).toHaveCSS('box-shadow', edge);
    const notices = region.getByRole('region', { name: 'Notice' });
    const paper = await notices.evaluate(el => getComputedStyle(el).backgroundColor);
    for (const kind of ['info', 'loading', 'empty', 'success', 'error']) {
      const notice = notices.locator(`[data-kind="${kind}"]`);
      await expect(notice).toHaveCSS('border-inline-start-width', '2px');
      await expect(notice).not.toHaveCSS('background-color', paper);
      const tone = await notice.locator('strong').evaluate(el => getComputedStyle(el).color);
      await expect(notice).toHaveCSS('border-inline-start-color', tone);
    }
    for (const name of ['Open dialog', 'Open drawer']) {
      const trigger = region.getByRole('button', { name });
      await trigger.press('Enter');
      const dialog = page.getByRole('dialog', { name: name === 'Open drawer' ? 'Series details' : 'Update reading progress' });
      await expect(dialog).toHaveCSS('box-shadow', name === 'Open drawer' ? edge.replace('0px 1px', '-1px 0px') : edge);
      expect(await dialog.evaluate(el => getComputedStyle(el, '::backdrop').backdropFilter)).toBe('blur(2px)');
      await expect(dialog).toHaveCSS('color-scheme', dark ? 'dark' : 'light');
      expect(await dialog.evaluate(dither)).toBe('0.02');
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    }
  }
});

test('reference keeps hit targets stationary and returns to natural scroll with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto(`${url}#reference`);
  const host = page.getByRole('main').locator('.ob-refined');
  const primary = host.getByRole('button', { name: 'Add bookmark' });
  const before = await primary.boundingBox();
  const faceX = () => primary.evaluate(el => parseFloat(getComputedStyle(el, '::after').translate));
  await primary.hover({ position: { x: 8, y: 8 } });
  await expect.poll(faceX).toBeLessThan(-.5);
  expect(await primary.boundingBox()).toEqual(before);
  const gridY = () => host.evaluate(el => el.getBoundingClientRect().top + parseFloat(getComputedStyle(el).backgroundPositionY));
  const start = await gridY();
  await page.evaluate(() => window.scrollBy(0, 120));
  await expect.poll(gridY).toBeCloseTo(start - 30, 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(host).toHaveCSS('background-position-y', '0px');
  await primary.hover({ position: { x: 8, y: 8 } });
  await expect.poll(faceX).toBe(0);
  await page.getByRole('tab', { name: 'Forms' }).click();
  const tabs = host.getByRole('tablist');
  expect(await tabs.evaluate(el => getComputedStyle(el, '::before').transitionDuration)).toBe('0s');
  for (const name of ['Forms', 'Feedback', 'Actions']) {
    await page.getByRole('tab', { name }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
