import { expect, test, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const url = pathToFileURL(resolve('guide.html')).href;
test.use({ channel: process.env.PLAYWRIGHT_CHANNEL, offline: true });

async function chooseComponent(page: Page, name: string) {
  await page.locator(`.index a[href="#${name}"]`).click();
}

test('component index groups stay open, match Explore and keep search visible', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url + '#Preview');
  const index = page.locator('.index');
  const groups = index.locator('.index-group');
  const search = index.getByRole('searchbox');
  const desktop = await groups.evaluateAll(sections => sections.map(section => ({
    label: section.querySelector('h2')!.firstChild!.textContent!.trim(),
    names: Array.from(section.querySelectorAll('a'), link => link.textContent!.trim())
  })));
  expect(desktop.map(item => item.label)).toEqual([
    'Inputs & actions', 'Navigation', 'Content & layout', 'Feedback & overlays'
  ]);
  await expect(index.locator('.ob-side[data-collapsed=false]')).toHaveCount(4);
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
  await expect(index.getByRole('link').first()).toBeInViewport();
  await expect(search).toBeFocused();
  await search.fill('selectable');
  await expect(index.getByRole('link')).toHaveText(['SelectableCard', 'SelectableRow']);
  await expect(index.locator('.index-count')).toHaveText('2');
  await search.fill('not a component');
  await index.getByRole('button', { name: 'Clear search' }).click();
  await expect(search).toBeFocused();
  await expect(index.getByRole('heading', { level: 2 })).toHaveCount(4);
  await chooseComponent(page, 'TextField');
  await expect(page.locator('h1')).toHaveText('TextField');
  await page.goBack();
  await expect(index.locator('a[aria-current=page]')).toHaveText('Preview');
  await expect(index.locator('a[aria-current=page]')).toBeInViewport();
  await page.goForward();
  await expect(page.locator('main')).toBeFocused();
  await expect(index.locator('a[aria-current=page]')).toHaveText('TextField');
  await expect(index.locator('a[aria-current=page]')).toBeInViewport();
  await page.setViewportSize({ width: 390, height: 844 });
  const explore = page.getByRole('combobox', { name: 'Explore' });
  await expect(explore).toBeVisible();
  await expect(explore.locator('option')).toHaveText(desktop.flatMap(group => group.names));
  expect(await explore.locator('optgroup').evaluateAll(options => options.map(group => ({
    label: group.getAttribute('label'),
    names: Array.from(group.querySelectorAll('option'), option => option.textContent!.trim())
  })))).toEqual(desktop);
});

test('desktop index fills the remaining viewport before and after the header scrolls away', async ({ page }) => {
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

test('fresh guide exposes every destination and maps component pages to Components', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url);
  await expect(page.locator('h1')).toHaveText('Button');
  await expect(page.locator('.index a')).toHaveCount(36);
  await expect(page.locator('.index a:visible')).toHaveCount(36);
  const nav = page.getByRole('navigation', { name: 'Reference sections' });
  await expect(nav).toHaveClass('ob-links');
  for (const name of ['Button', 'TooltipGroup', 'Foundations', 'unknown-destination']) {
    await page.evaluate(name => location.hash = name, name);
    await expect(page.locator('h1')).toHaveText(name === 'unknown-destination' ? 'Button' : name);
    await expect(nav.locator('[aria-current=page]')).toHaveText(name === 'Foundations' ? 'Foundations' : 'Components');
    await expect(page.locator('.index a[aria-current=page]')).toHaveCount(name === 'Foundations' ? 0 : 1);
  }
});

test('search preserves old category aliases and reveals destinations excluded by the query', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(url);
  const index = page.locator('.index');
  const search = index.getByRole('searchbox');
  const entries = [
    ['Actions', ['ActionMenu', 'Button', 'UndoAction']],
    ['Forms', ['Checkbox', 'RadioGroup', 'Select', 'Slider', 'Switch', 'TextField', 'Textarea']],
    ['Data display', ['Accordion', 'Carousel', 'GestureCarousel', 'ReorderableList', 'SelectableCard', 'SelectableRow']],
    ['Utilities', ['Preview']],
    ['Feedback', ['Badge', 'FeedbackCaption', 'Meter', 'Notice', 'RecoveryAction']],
    ['Overlays', ['Dialog', 'Drawer', 'Dropdown', 'InPlace', 'Tooltip', 'TooltipGroup']]
  ] as const;
  for (const [query, names] of entries) {
    await search.fill(query);
    await expect(index.getByRole('link')).toHaveText([...names].sort((a, b) => a.localeCompare(b, 'en')));
    await expect(index.locator('[hidden]')).toHaveCount(0);
  }
  await search.fill('Inputs & actions');
  await expect(index.getByRole('link')).toHaveCount(10);
  await search.fill('Utilities');
  await page.evaluate(() => location.hash = 'Tooltip');
  await expect(search).toHaveValue('');
  await expect(index.locator('a[aria-current=page]')).toHaveText('Tooltip');
  await expect(index.locator('a[aria-current=page]')).toBeInViewport();
  await expect(page.locator('main')).toBeFocused();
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
  await expect(main.getByText('Font licenses', { exact: true })).toBeVisible();
});

test('guide navigation examples update their own destination without leaving the guide', async ({ page }) => {
  const example = page.locator('.example');
  for (const name of ['TopNav', 'BottomNav', 'SideNav', 'NavDrawer']) {
    await page.goto(`${url}#${name}`);
    const menu = example.getByRole('button', { name: 'Menu', exact: true });
    if (name === 'NavDrawer') await menu.press('Enter');
    if (name === 'SideNav') await example.getByRole('button', { name: 'Collapse sidebar' }).click();
    const link = example.getByRole('link', { name: 'Activity' });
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
  const example = page.locator('.example');
  const first = example.getByRole('button', { name: /How long/ });
  await first.press('Space');
  await expect(example.getByRole('region')).toContainText('21 days');
  await example.getByRole('button', { name: /renew/ }).press('Enter');
  await expect(first).toHaveAttribute('aria-expanded', 'false');
  await expect(example.getByRole('region')).toContainText('another reader');
  await page.goto(`${url}#Tooltip`);
  const trigger = example.getByRole('button', { name: 'Renewal limit' });
  await trigger.focus();
  await expect(trigger).toHaveAccessibleDescription('Renew each book up to twice.');
  await expect(example.getByRole('tooltip')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(example.getByRole('tooltip')).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('RecoveryAction checks a lost acknowledgment without placing another hold', async ({ page }) => {
  await page.clock.install();
  await page.goto(`${url}#RecoveryAction`);
  const demo = page.locator('.example');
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
  const demo = page.locator('.example');
  const edit = demo.getByRole('button', { name: 'Edit reminder' });
  await edit.press('Enter');
  await demo.getByRole('radio', { name: '3 days before' }).check();
  await page.keyboard.press('Escape');
  await expect(edit).toBeFocused();
  await expect(demo.getByRole('status')).toContainText('1 day before');
  await demo.getByRole('radio', { name: 'Dialog' }).check();
  await edit.press('Enter');
  const dialog = demo.getByRole('dialog', { name: 'Edit reminder' });
  await expect(dialog.getByRole('radio', { name: '1 day before' })).toBeChecked();
  await dialog.getByRole('button', { name: 'Close' }).press('Enter');
  await expect(edit).toBeFocused();
});

test('GestureCarousel aligns the active slide with arrow and external controls in RTL', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#GestureCarousel`);
  const demo = page.locator('.example');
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

test('DrillDown restores the correct row when skipping an ancestor', async ({ page }) => {
  await page.goto(`${url}#DrillDown`);
  const demo = page.locator('.example');
  const shelf = demo.getByRole('button', { name: 'Mystery' });
  await shelf.press('Enter');
  await demo.getByRole('button', { name: 'The Moonstone' }).press('Enter');
  await expect(demo).toContainText('Bookmark: page 57');
  await demo.getByRole('button', { name: 'Library' }).press('Enter');
  await expect(shelf).toBeFocused();
});

test('ReorderableList keeps focus and preserves the bound records when moved', async ({ page }) => {
  await page.goto(`${url}#ReorderableList`);
  const example = page.locator('.example');
  const grip = example.getByRole('button', { name: 'Move Treasure Island', exact: true });
  await grip.press('ArrowUp');
  await expect(grip).toBeFocused();
  await expect(example.getByRole('status')).toContainText('position 1 of 3');
  await expect(example).toContainText('Up next: Treasure Island by Robert Louis Stevenson');
  await example.getByRole('button', { name: 'Move Treasure Island down' }).click();
  await expect(example).toContainText('Up next: The Secret Garden');
});

test('ReorderableList accepts arrow keys immediately after cancelling a drag', async ({ page }) => {
  await page.goto(`${url}#ReorderableList`);
  const example = page.locator('.example');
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

test('page, step, slide and card selections expose the chosen item immediately', async ({ page }) => {
  const example = page.locator('.example');
  for (const [component, name] of [
    ['Pagination', 'Page 5'], ['Stepper', 'Borrow'], ['Carousel', 'Slide 5'], ['SelectableCard', 'Little Women']
  ]) {
    await page.goto(`${url}#${component}`);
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
    for (const section of ['Foundations', 'Components']) {
      const link = nav.getByRole('link', { name: section });
      await link.click();
      await expect(link).toHaveAttribute('aria-current', 'page');
      await page.mouse.move(0, 0);
      const selected = await link.evaluate(el => getComputedStyle(el).color);
      await link.hover();
      await expect(link).toHaveCSS('color', selected);
      const other = nav.locator('a:not([aria-current])');
      const rest = await other.evaluate(el => getComputedStyle(el).color);
      await other.hover();
      await expect(other).not.toHaveCSS('color', rest);
      await expect(nav.locator('a[aria-current=page]')).toHaveCount(1);
    }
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

test('refined tab motion synchronizes the moving highlight and stretch without delaying the panel', async ({ page }) => {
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

test('Slider and Meter keep their visible and accessible readings in sync', async ({ page }) => {
  await page.goto(url + '#Slider');
  const slider = page.getByRole('slider', { name: 'Volume' });
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('45');
  await expect(slider).toHaveAttribute('aria-valuetext', '45%');
  await expect(page.locator('.example output')).toHaveText('45%');
  await slider.press('End');
  await expect(page.locator('.example output')).toHaveText('100%');
  await page.goto(url + '#Meter');
  const meter = page.getByRole('meter', { name: 'Storage used' });
  await expect(meter).toHaveAttribute('aria-valuenow', '65');
  const free = page.getByRole('button', { name: 'Free up space' });
  await free.click();
  await expect(meter).toHaveAttribute('aria-valuetext', '55%');
  await expect(page.locator('.example')).toContainText('55%');
  for (let i = 0; i < 6; i++) await free.click();
  await expect(meter).toHaveAttribute('aria-valuenow', '0');
  await expect(free).toBeDisabled();
});

test('one working page and exact source for every shipped component', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()); });
  await page.goto(url);
  const components = readdirSync('dist').filter(f => f.endsWith('.svelte'));
  await expect(page.locator('.index a')).toHaveCount(components.length);
  for (const file of components) {
    const name = file.replace('.svelte', '');
    await chooseComponent(page, name);
    await expect(page.locator('h1')).toHaveText(name);
    await expect(page.locator('.example > *').first()).toBeVisible();
    await expect(page.locator('.keyboard')).not.toBeEmpty();
    const source = readFileSync(resolve('reference', 'examples', file), 'utf8').trim();
    expect((await page.locator('.source code').innerText()).replaceAll('\r\n', '\n'))
      .toBe(source.replaceAll('\r\n', '\n'));
  }
  expect(errors).toEqual([]);
});

test('Base and Refined preserve example state and source while switching styles', async ({ page }) => {
  await page.goto(url + '#Button');
  const styles = page.getByRole('group', { name: 'Example style' });
  const base = styles.getByRole('radio', { name: 'Base' });
  const refined = styles.getByRole('radio', { name: 'Refined' });
  const play = page.locator('.play');
  const clear = play.getByRole('button', { name: 'Clear', exact: true });
  const source = await page.locator('.source code').innerText();
  await expect(refined).toBeChecked();
  await expect(play).not.toHaveCSS('background-image', 'none');
  await play.getByRole('button', { name: 'Add one' }).click();
  await expect(clear).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await refined.press('ArrowLeft');
  await expect(base).toBeChecked();
  await expect(play).toHaveCSS('background-image', 'none');
  await expect(clear).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(play).toContainText('Count: 1');
  await expect(page.locator('.source code')).toHaveText(source);
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(play).toContainText('Count: 0');
  await expect(base).toBeChecked();
  await chooseComponent(page, 'Select');
  await expect(base).toBeChecked();
  const select = page.getByRole('combobox', { name: 'File type' });
  await expect(select.locator('selectedcontent')).toHaveCount(0);
  await select.selectOption('images');
  await base.press('ArrowRight');
  await expect(refined).toBeChecked();
  await expect(select.locator('selectedcontent')).toHaveText('Images');
  await expect(play).toContainText('Selected value: images');
  await base.check();
  await expect(select.locator('selectedcontent')).toHaveCount(0);
  await expect(select).toHaveValue('images');
});

test('TextField hover stays in the input row and never treats the placeholder as a value', async ({ page }) => {
  await page.goto(url + '#TextField');
  const field = page.getByLabel('Display name');
  const caret = page.locator('.example .ob-caret');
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
  const caret = page.locator('.example .ob-caret');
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
    await field.evaluate((el, size) => {
      el.style.font = `${size}px/24px monospace`;
      el.style.width = 'calc(10ch + 28px)';
    }, size);
    await field.press('End');
    await field.press('ArrowUp');
    const column = await field.evaluate(el => (el as HTMLTextAreaElement).selectionStart);
    await field.press('Tab');
    await field.hover();
    const box = (await field.boundingBox())!;
    const cue = (await page.locator('.example .ob-caret').boundingBox())!;
    expect(Math.abs(cue.x - box.x - 14 - column * (box.width - 28) / 10)).toBeLessThan(1);
  }
});

test('the packaged feedback caption follows the button state and resets without stale timers', async ({ page }) => {
  await page.clock.install();
  await page.goto(url + '#FeedbackCaption');
  const example = page.locator('.example');
  const submit = example.getByRole('button');
  await submit.press('Enter');
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAttribute('aria-busy', 'true');
  await expect(submit.locator('.ob-feedback-spinner')).toBeVisible();
  await page.clock.fastForward(1000);
  await expect(submit).toHaveAccessibleName('Saved');
  await expect(submit.locator('svg')).toBeVisible();
  await page.getByRole('button', { name: 'Reset' }).click();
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
  const example = page.locator('.example');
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
  const example = page.locator('.example');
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
  const example = page.locator('.example');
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
  const example = page.locator('.example');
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
  const nav = page.getByRole('navigation', { name: 'Reading Room' });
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
  await expect(page.locator('.example [role=status]')).toHaveText('Approved');
  await expect(review).toBeFocused();
  await page.goto(url + '#Drawer');
  const details = page.getByRole('button', { name: 'View details' });
  await details.click();
  await page.getByRole('checkbox', { name: 'Keep open on Escape' }).check();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Back to files' }).click();
  await expect(page.locator('.example [role=status]')).toHaveText('Details closed');
  await expect(details).toBeFocused();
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
  await expect(ink).toHaveCSS('transition-duration', '0.31s, 0.25s, 0.1s');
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
  const example = page.locator('.example');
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
  // The base stylesheet must anchor its native icon too, without refined markup.
  await page.locator('.example').evaluate(el => {
    for (const ancestor of [el, ...Array.from(document.querySelectorAll('.ob-refined'))]) ancestor.classList.remove('ob-refined');
    const select = document.createElement('select');
    select.className = 'ob-control';
    select.setAttribute('aria-label', 'Base picker');
    select.innerHTML = '<option>All books</option><option>Favorites</option>';
    el.append(select);
  });
  const base = page.getByRole('combobox', { name: 'Base picker' });
  expect(await base.evaluate(el => parseFloat(getComputedStyle(el, '::picker-icon').marginInlineStart))).toBeGreaterThan(0);
  await base.evaluate(el => el.style.appearance = 'auto');
  await base.selectOption({ label: 'Favorites' });
  await expect(base).toHaveValue('Favorites');
  await expect(base.locator('.ob-select-face')).toHaveCount(0);
  await expect(base).toHaveCSS('appearance', 'auto');
});

test('NavDrawer shows reading context, current links and counts while retaining its local route', async ({ page }) => {
  await page.goto(url + '#NavDrawer');
  const example = page.locator('.example');
  await example.getByRole('textbox', { name: 'Find a book' }).fill('garden');
  await expect(example.locator('.room-list li')).toHaveCount(1);
  const menu = example.getByRole('button', { name: 'Menu', exact: true });
  await menu.click();
  await expect(example.getByRole('link', { name: 'Library 17', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(example.locator('.room-content')).toHaveAttribute('inert', '');
  await example.getByRole('link', { name: 'Activity', exact: true }).click();
  await expect(menu).toBeFocused();
  await expect(example.getByRole('heading', { name: 'Activity' })).toBeVisible();
  await expect(example).toContainText('Bookmark at page 42');
  await expect(example.getByRole('textbox', { name: 'Find a book' })).toBeHidden();
  await menu.click();
  await example.getByRole('link', { name: 'Library 17', exact: true }).click();
  await expect(example.getByRole('textbox', { name: 'Find a book' })).toHaveValue('garden');
  await expect(example.locator('.room-list li')).toHaveCount(1);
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
      body: `<style>${readFileSync(resolve('dist', 'refined.css'), 'utf8')}</style>
        <body class="ob-refined ob-honeycomb" style="--ob-honeycomb-image:url('/honeycomb.svg')"></body>`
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
  await expect(page.locator('.example [role=status]')).toContainText('Available');
  await trigger.click();
  const outside = page.getByRole('button', { name: 'Copy code' });
  await outside.focus();
  await expect(outside).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('Dropdown label clicks keep draft filters open; Apply commits and dismissal cancels', async ({ page }) => {
  await page.setViewportSize({ width: 680, height: 900 });
  await page.goto(url + '#Dropdown');
  const example = page.locator('.example');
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
  await page.getByRole('button', { name: 'Copy code' }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await expect(favorites).toBeChecked();
});

test('ActionMenu stays inside nested preview bounds without scrolling the trigger', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url + '#ActionMenu');
  const frame = page.locator('.example');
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
  await expect(page.locator('.example [role=status]')).toHaveText('Order: Alphabetical');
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

  const example = page.locator('.example');
  await example.evaluate(el => el.style.display = 'none');
  await expect(previous).toBeEmpty();
  await picker.evaluate((el: HTMLSelectElement) => { el.value = 'docs'; });
  await expect(face.locator('selectedcontent')).toHaveText('Documents');
  await expect(face).not.toHaveAttribute('data-swap');
  await example.evaluate(el => el.style.removeProperty('display'));
  await expect(face.locator('selectedcontent')).toHaveCSS('animation-name', 'none');
});

test('guide examples use the shared opt-in behaviors without playground CSS', async ({ page }) => {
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
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value: string) => { document.body.dataset.copied = value; } }
    });
  });
  await page.goto(url);
  await page.getByText('Add one', { exact: true }).click();
  await expect(page.getByText('Count: 1')).toBeVisible();
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByText('Count: 0')).toBeVisible();
  await page.getByRole('button', { name: 'Copy code' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-copied', await page.locator('.source code').innerText());
  for (const [name, trigger] of [['ActionMenu', 'Sort by'], ['Dialog', 'Review draft'], ['Drawer', 'View details']]) {
    await chooseComponent(page, name);
    const button = page.getByRole('button', { name: trigger });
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
  await page.getByRole('button', { name: 'Copy code' }).click();
  await expect(page.locator('.feedback')).toContainText('Code selected');
  expect(await page.evaluate(() => window.getSelection()?.toString())).toContain('TextField');
  for (const name of ['Checkbox','Switch','Textarea','Select','RadioGroup','SelectableRow','Notice']) {
    await explore.selectOption(name);
    await expect(page.locator('h1')).toHaveText(name);
    if (name === 'Checkbox') {
      await page.getByRole('checkbox').press('Space');
      await expect(page.getByRole('status').first()).toHaveText('All selected');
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
      await expect(page.getByRole('alert')).toContainText('Could not save');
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
  await expect(explore).toHaveValue('Button');
});
