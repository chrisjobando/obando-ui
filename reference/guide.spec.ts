import { expect, test } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const url = pathToFileURL(resolve('guide.html')).href;
test.use({ channel: process.env.PLAYWRIGHT_CHANNEL, offline: true });

test('one working page and exact source for every shipped component', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()); });
  await page.goto(url);
  const components = readdirSync('dist').filter(f => f.endsWith('.svelte'));
  await expect(page.locator('.index a')).toHaveCount(components.length);
  for (const file of components) {
    const name = file.replace('.svelte', '');
    await page.locator(`.index a[href="#${name}"]`).click();
    await expect(page.locator('h1')).toHaveText(name);
    await expect(page.locator('.example > *').first()).toBeVisible();
    await expect(page.locator('.keyboard')).not.toBeEmpty();
    const source = readFileSync(resolve('reference', 'examples', file), 'utf8').trim();
    expect((await page.locator('.source code').innerText()).replaceAll('\r\n', '\n'))
      .toBe(source.replaceAll('\r\n', '\n'));
  }
  expect(errors).toEqual([]);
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
    await page.locator(`.index a[href="#${name}"]`).click();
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
  for (const name of ['Checkbox','Switch','Textarea','Select','RadioGroup','SelectableRow','Notice','Foundations']) {
    await explore.selectOption(name);
    await expect(page.locator('h1')).toHaveText(name);
    if (name === 'Checkbox') {
      await page.getByRole('checkbox').press('Space');
      await expect(page.getByRole('status').first()).toHaveText('All selected');
    }
    if (name === 'Switch') {
      await page.getByRole('switch').click();
      await expect(page.getByRole('switch')).not.toBeChecked();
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
  await page.getByLabel('Name', {exact:true}).fill('Sketch');
  await expect(page.locator('.swatch strong')).toHaveText('Sketch');
  const theme = page.getByRole('button', { name: 'Dark mode' });
  await expect(theme).toHaveAttribute('aria-pressed', 'true');
  await theme.click();
  await expect(theme).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
});
