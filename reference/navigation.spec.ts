import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// CI: pnpm build && pnpm exec playwright test reference/navigation.spec.ts
const url = pathToFileURL(resolve('guide.html')).href;
test.use({ channel: process.env.PLAYWRIGHT_CHANNEL, offline: true });

test('keyboard disclosure returns focus, allows Tab out and follows history', async ({ page }) => {
  await page.goto(url);
  await page.getByRole('link', { name: 'Navigation', exact: true }).click();
  const nav = page.getByRole('navigation', { name: 'Type specimens' });
  const menu = nav.getByRole('button', { name: 'Menu' });
  const next = page.getByRole('main').getByRole('link', { name: 'Drawer' });
  await menu.press('Space');
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'Heading' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Tab');
  await expect(next).toBeFocused();

  await menu.press('Enter');
  await nav.getByRole('link', { name: 'Body' }).press('Enter');
  await expect(page).toHaveURL(url + '#Navigation/Body');
  await expect(page.getByRole('heading', { name: 'IBM Plex Sans' })).toBeVisible();
  await expect(menu).toBeFocused();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Outfit' })).toBeVisible();
  await page.goForward();
  await menu.press('Enter');
  await expect(nav.locator('[aria-current=page]')).toHaveAccessibleName('Body');
  await nav.getByRole('link').last().press('Tab');
  await expect(next).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('deep links, outside dismissal and copyable Svelte source work offline', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.goto(url + '#Navigation/Serif');
  const title = page.getByRole('heading', { name: 'Georgia' });
  await expect(title).toBeVisible();
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  await menu.click();
  await title.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Copy code' }).click();
  const source = readFileSync(resolve('reference', 'navigation', 'Navigation.svelte'), 'utf8').trim();
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(source.replaceAll('\r\n', '\n'));
});

test.describe('small touch screen', () => {
  test.use({ viewport: { width: 320, height: 720 }, hasTouch: true, reducedMotion: 'reduce', colorScheme: 'dark' });

  test('all ten patterns fit, open without motion and navigate by touch', async ({ page }) => {
    await page.goto(url);
    await page.getByLabel('Explore').selectOption('Navigation');
    const picker = page.getByLabel('Pattern', { exact: true });
    const preview = page.getByRole('region', { name: 'Navigation preview' });
    const nav = preview.getByRole('navigation');
    const menu = nav.getByRole('button');
    const patterns = [
      'Morphing navigation', 'Top morphing navigation', 'Layered drawer', 'Right side drawer',
      'Bottom morphing navigation', 'Serif side drawer', 'Diagonal full screen', 'Minimal top morph',
      'Page drop navigation', 'Push-down drawer'
    ];
    for (const [index, label] of patterns.entries()) {
      await picker.selectOption({ label });
      await menu.tap();
      await expect(menu).toHaveAttribute('aria-expanded', 'true');
      await expect(nav.getByRole('link')).toHaveCount(4);
      await expect(nav.locator('[aria-current=page]')).toHaveAccessibleName(index % 2 ? 'Mono' : 'Heading');
      await preview.scrollIntoViewIfNeeded();
      expect(await preview.evaluate(el => el.getAnimations({ subtree: true }).length), label).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label).toBe(true);
      for (const link of await nav.getByRole('link').all()) {
        await link.tap({ trial: true });
      }
      await nav.getByRole('link', { name: index % 2 ? 'Heading' : 'Mono' }).tap();
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
      await expect(preview.getByRole('heading')).toHaveText(index % 2 ? 'Outfit' : 'Consolas');
    }
  });
});
