import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const guide = pathToFileURL(resolve('guide.html')).href;
const components = readdirSync('dist').filter(file => file.endsWith('.svelte'));
const windowsSnapshots: string[] = [];
const triggers = new Map([
  ['ActionMenu', 'Sort by'], ['Dropdown', 'Filters'], ['Dialog', 'Review draft'], ['Drawer', 'View details'],
  ['Combobox', 'Browse books'], ['FilterBar', 'More filters']
]);
const sizes = {
  desktop: { width: 1280, height: 800 },
  tablet: { width: 768, height: 1024 },
  mobile: { width: 375, height: 812 }
};

test.use({ offline: true, reducedMotion: 'reduce', deviceScaleFactor: 1 });

async function visit(page: Page, name: string) {
  await page.goto(`${guide}#${name}`);
  const entry = page.getByRole('article', { name, exact: true });
  await expect(entry.locator('.entry-title')).toHaveText(name);
  await expect(entry.locator('.example > *').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return entry;
}

async function openOverlay(page: Page, name: string, trigger: string) {
  const entry = page.getByRole('article', { name, exact: true });
  await entry.getByRole('button', { name: trigger }).press('Enter');
  const overlay = name === 'Combobox'
    ? entry.getByRole('listbox')
    : name === 'Dialog' || name === 'Drawer'
      ? entry.getByRole('dialog')
      : entry.getByRole('group', { name: trigger, exact: true });
  await expect(overlay).toBeVisible();
  return overlay;
}

async function scan(page: Page, state: string) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  if (violations.length) {
    await test.info().attach(`${state}.json`, {
      body: JSON.stringify(violations, null, 2), contentType: 'application/json'
    });
  }
  const failures = violations.flatMap(rule => rule.nodes.map(node =>
    `${rule.id} at ${node.target.join(' ')}: ${node.failureSummary} (${rule.helpUrl})`
  ));
  expect.soft(failures, state).toEqual([]);
}

for (const [size, viewport] of Object.entries(sizes)) {
  test.describe(`Guide ${size}`, () => {
    test.use({ viewport, colorScheme: size === 'desktop' ? 'light' : 'dark' });

    test('Foundations accessibility', async ({ page }) => {
      await page.goto(`${guide}#Foundations`);
      await expect(page.locator('h1')).toHaveText('Foundations');
      await page.evaluate(() => document.fonts.ready);
      await scan(page, 'Foundations');
    });

    test('Components overview accessibility', async ({ page }) => {
      await page.goto(`${guide}#Components`);
      await expect(page.locator('h1')).toHaveText('Components');
      await page.evaluate(() => document.fonts.ready);
      await scan(page, 'Components-overview');
    });

    test('Patterns accessibility', async ({ page }) => {
      await page.goto(`${guide}#Patterns`);
      await expect(page.locator('h1')).toHaveText('Patterns');
      await page.evaluate(() => document.fonts.ready);
      await scan(page, 'Patterns-overview');
      const links = page.locator('.index a:not([href="#Patterns"])');
      await expect(links.first()).toBeAttached();
      const routes = await links.evaluateAll(links => links.map(link => link.getAttribute('href')!));
      for (const route of routes) {
        await page.goto(guide + route);
        const entry = page.locator('.guide-entry');
        await expect(entry).toHaveAttribute('id', route.slice(1));
        await expect(entry.locator('.example > *').first()).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await scan(page, route.slice(1).replace('/', '-'));
      }
    });
  });

  for (const file of components) {
    const name = basename(file, '.svelte');
    const trigger = triggers.get(name);
    test.describe(`${name} ${size}`, () => {
      test.use({ viewport });

      test('accessibility', async ({ page }) => {
        await page.emulateMedia({ colorScheme: size === 'desktop' ? 'light' : 'dark' });
        await visit(page, name);
        await scan(page, 'default');
        if (trigger) {
          await openOverlay(page, name, trigger);
          await scan(page, 'open');
        }
      });

      for (const colorScheme of ['light', 'dark'] as const) {
        const snapshot = `${name}-${size}-${colorScheme}`;
        windowsSnapshots.push(`${snapshot}-win32.png`);
        test(`${colorScheme} @visual`, async ({ page }) => {
          await page.emulateMedia({ colorScheme });
          const entry = await visit(page, name);
          const target = trigger ? await openOverlay(page, name, trigger) : entry.locator('.play');
          if (!trigger) {
            // Chromium can leave the bottom of a tall example unpainted below the sticky guide header.
            await page.addStyleTag({ content: ':root { scroll-padding: 0; } .masthead, .mobile-index { position: static; }' });
            await target.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
          } else if (name === 'Dialog') {
            // Keep unrelated page content out of the dialog's rounded corners.
            await page.addStyleTag({ content: '.ob-dialog::backdrop { background: var(--ob-bg); }' });
          }
          if (name === 'ComparisonTable') {
            await entry.getByRole('region', { name: 'Borrowing limits' }).press('Tab');
            await expect(target.getByRole('button', { name: 'Remove Personal from comparison' })).toBeFocused();
          }
          await expect(target).toBeInViewport({ ratio: 1 });
          const capture = { animations: 'disabled', caret: 'hide', scale: 'css' } as const;
          const info = test.info();
          // With --update-snapshots=none, Playwright fails before capturing a missing image.
          const baseline = info.snapshotPath(`${snapshot}.png`, { kind: 'screenshot' });
          if (info.config.updateSnapshots === 'none' && !existsSync(baseline)) {
            info.annotations.push({ type: 'missing-snapshot', description: basename(baseline) });
            await info.attach(`${snapshot}-actual.png`, {
              body: await target.screenshot(capture), contentType: 'image/png'
            });
          }
          await expect(target).toHaveScreenshot(`${snapshot}.png`, { ...capture, maxDiffPixels: 0 });
        });
      }
    });
  }
}

// Registration above runs even when the local command filters out pixel comparisons.
if (process.platform !== 'win32') {
  test('Windows screenshot inventory only (pixel comparisons require Windows)', ({}, info) => {
    const files = new Set(readdirSync(info.snapshotDir, { withFileTypes: true })
      .filter(file => file.isFile()).map(file => file.name));
    const missing = windowsSnapshots.filter(name => !files.has(name));
    for (const name of missing) info.annotations.push({ type: 'missing-snapshot', description: name });
    expect(missing, 'Missing Windows baselines. Review the Windows preflight captures before adding them.').toEqual([]);
  });
}
