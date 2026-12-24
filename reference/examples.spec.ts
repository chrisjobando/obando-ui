import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const guide = pathToFileURL(resolve('guide.html')).href;
const components = readdirSync('dist').filter(file => file.endsWith('.svelte'));
const triggers = new Map([
  ['ActionMenu', 'Sort by'], ['Dropdown', 'Filters'], ['Dialog', 'Review draft'], ['Drawer', 'View details']
]);
const sizes = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 375, height: 812 }
};

test.use({ offline: true, reducedMotion: 'reduce', deviceScaleFactor: 1 });

async function visit(page: Page, name: string) {
  await page.goto(`${guide}#${name}`);
  await expect(page.locator('h1')).toHaveText(name);
  await expect(page.locator('.example > *').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function openOverlay(page: Page, name: string, trigger: string) {
  await page.getByRole('button', { name: trigger }).press('Enter');
  const overlay = name === 'ActionMenu' || name === 'Dropdown'
    ? page.getByRole('group', { name: trigger })
    : page.getByRole('dialog');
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

for (const file of components) {
  const name = basename(file, '.svelte');
  const trigger = triggers.get(name);
  for (const [size, viewport] of Object.entries(sizes)) {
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
        test(`${colorScheme} @visual`, async ({ page }) => {
          await page.emulateMedia({ colorScheme });
          await visit(page, name);
          const target = trigger ? await openOverlay(page, name, trigger) : page.locator('.play');
          // Keep unrelated page content out of the dialog's rounded corners.
          if (name === 'Dialog') {
            await page.addStyleTag({ content: '.ob-dialog::backdrop { background: var(--ob-bg); }' });
          }
          await expect(target).toHaveScreenshot(`${name}-${size}-${colorScheme}.png`, {
            animations: 'disabled', caret: 'hide', maxDiffPixels: 0
          });
        });
      }
    });
  }
}
