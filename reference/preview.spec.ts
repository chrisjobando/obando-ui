import { expect, test } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, createServer, type ViteDevServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

let server: ViteDevServer;
let fixture: string;
let url: string;

test.beforeAll(async () => {
  await mkdir('test-results', { recursive: true });
  fixture = await mkdtemp(resolve('test-results', 'preview-consumer-'));
  await cp('reference/preview-fixture', fixture, { recursive: true });
  const archive = resolve(process.env.OBANDO_PREVIEW_ARCHIVE ?? 'obando-ui.tgz');
  // Avoid package self-resolution to the checkout and let Svelte discover the SSR dependency.
  await writeFile(resolve(fixture, 'package.json'), JSON.stringify({
    name: 'obando-preview-fixture', private: true, type: 'module',
    dependencies: { '@chrisjobando/obando-ui': pathToFileURL(archive).href }
  }));
  const installed = resolve(fixture, 'node_modules', '@chrisjobando', 'obando-ui');
  await mkdir(installed, { recursive: true });
  execFileSync('tar', ['-xzf', archive, '-C', installed, '--strip-components=1']);
  server = await createServer({
    configFile: false,
    root: fixture,
    plugins: [svelte(), {
      name: 'preview-ssr-fixture',
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          if (request.url !== '/hydrate') return next();
          try {
            const { html } = await server.ssrLoadModule('/ssr.ts');
            response.setHeader('Content-Type', 'text/html');
            response.end(`<!doctype html><html lang="en"><head><meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>Hydration fixture</title>
              <link rel="stylesheet" href="/node_modules/@chrisjobando/obando-ui/dist/style.css">
              <link rel="stylesheet" href="/node_modules/@chrisjobando/obando-ui/dist/preview/preview.css">
              <style>body { margin: 0 }</style></head><body><div id="app">${html()}</div></body></html>`);
          } catch (error) {
            next(error);
          }
        });
      }
    }],
    server: { host: '127.0.0.1', port: 0 }
  });
  await server.listen();
  url = server.resolvedUrls!.local[0];
});

test.afterAll(async () => {
  await server?.close();
  if (fixture) await rm(fixture, { recursive: true, force: true });
});

test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });

test('the packaged preview bar moves its highlight by default and respects the host opt-out', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(`${url}?plain`);
  const views = page.getByRole('group', { name: 'View mode' });
  const ink = views.locator('.ob-segment-ink');
  await expect(ink).toBeVisible();
  await views.evaluate(el => el.style.setProperty('--ob-tab-time', '5s'));
  const start = await ink.evaluate(el => getComputedStyle(el).clipPath);
  await views.getByRole('button', { name: 'Desktop' }).press('ArrowRight');
  await expect(views.getByRole('button', { pressed: true })).toHaveAccessibleName('Mobile');
  const [during, end] = await ink.evaluate(el => {
    const moves = el.getAnimations();
    for (const move of moves) {
      move.pause();
      move.currentTime = Number(move.effect!.getTiming().duration) / 2;
    }
    const halfway = getComputedStyle(el).clipPath;
    for (const move of moves) move.finish();
    return [halfway, getComputedStyle(el).clipPath];
  });
  expect(during).not.toBe(start);
  expect(during).not.toBe(end);
  expect(end).not.toBe(start);

  await page.locator('html').evaluate(el => el.dataset.obMotion = 'off');
  await views.getByRole('button', { name: 'Mobile' }).press('ArrowRight');
  await expect(views.getByRole('button', { pressed: true })).toHaveAccessibleName('Tablet');
  expect(await views.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test('native app, tools, fixture identity and unsent inputs survive every viewport change', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(url);
  const app = page.locator('main');
  await expect(app).toBeVisible();
  const node = await app.elementHandle();
  const fixtureId = await app.getAttribute('data-fixture');
  const note = page.getByRole('textbox', { name: 'Unsent note' });
  await note.fill('Do not lose this');
  await page.getByRole('textbox', { name: 'Draft', exact: true }).fill('Unsent draft');
  await page.getByLabel('Profile', { exact: true }).selectOption('Trainer');
  const productHeader = page.getByRole('banner');
  await expect(productHeader).toHaveCount(1);
  await productHeader.getByRole('link', { name: 'Notes' }).click();
  const tools = page.getByRole('group', { name: 'Demo tools' });
  const toolsBefore = await tools.boundingBox();
  for (const [mode, width] of [['Mobile', 390], ['Tablet', 768], ['Desktop', 1440]] as const) {
    await page.getByRole('button', { name: mode, exact: true }).click();
    await expect(page.locator('output[aria-label="Preview size"]')).toContainText(String(width));
    await expect(page.getByRole('textbox', { name: 'Draft', exact: true })).toHaveValue('Unsent draft');
    await expect(note).toHaveValue('Do not lose this');
    await expect(app).toHaveAttribute('data-fixture', fixtureId!);
    expect(await node!.evaluate(element => element.isConnected)).toBe(true);
    expect(await tools.boundingBox()).toEqual(toolsBefore);
    expect(new URL(page.url()).hash).toBe('#notes');
    await expect(app).toContainText('Profile: Trainer');
  }
  await page.getByRole('button', { name: 'Tablet', exact: true }).press('ArrowLeft');
  await expect(page.getByRole('button', { name: 'Mobile', exact: true })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Mobile', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Mobile', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('persistent iframe resizes its real viewport without replacing its document or route', async ({ page }) => {
  await page.goto(`${url}?iframe`);
  const frame = page.frameLocator('iframe[data-preview-frame]');
  await frame.getByRole('textbox', { name: 'Draft' }).fill('Frame draft');
  await frame.getByRole('link', { name: 'Notes' }).click();
  const document = await page.locator('iframe').evaluateHandle((element: HTMLIFrameElement) => element.contentDocument);
  const id = await frame.locator('main').getAttribute('data-fixture');
  for (const [mode, width] of [['Mobile', 390], ['Tablet', 768], ['Desktop', 1440]] as const) {
    await page.getByRole('button', { name: mode, exact: true }).click();
    await expect.poll(() => frame.locator('body').evaluate(() => innerWidth)).toBe(width);
    await expect(frame.getByRole('textbox', { name: 'Draft' })).toHaveValue('Frame draft');
    await expect(frame.locator('main')).toHaveAttribute('data-fixture', id!);
    expect(await document.evaluate(doc => doc === document.querySelector('iframe')?.contentDocument)).toBe(true);
    expect(await frame.locator('body').evaluate(() => location.hash)).toBe('#notes');
    const responsive = await frame.locator('.responsive').evaluate(element => getComputedStyle(element, '::before').content);
    expect(responsive).toBe(mode === 'Mobile' ? '"Phone app"' : '"Wide app"');
  }
});

test('SSR iframe survives hydration and subsequent viewport changes with one app document', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' || message.text().includes('hydration_')) errors.push(message.text());
  });
  const response = await page.goto(`${url}hydrate`);
  expect(response?.status()).toBe(200);
  const iframe = page.locator('iframe[data-preview-frame]');
  const node = await iframe.elementHandle();
  const frame = page.frameLocator('iframe[data-preview-frame]');
  await frame.getByRole('textbox', { name: 'Draft' }).evaluate((input: HTMLInputElement) => input.value = 'SSR frame draft');
  const id = await frame.locator('main').getAttribute('data-fixture');
  await page.evaluate(async () => {
    // The fixture deliberately waits so the pre-hydration iframe identity can be captured.
    const { start } = await import('/hydrate.ts');
    start();
  });
  await page.getByRole('textbox', { name: 'SSR note' }).fill('Hydrated note');
  for (const [mode, width] of [['Mobile', 390], ['Desktop', 1440]] as const) {
    await page.getByRole('button', { name: mode, exact: true }).click();
    await expect.poll(() => frame.locator('body').evaluate(() => innerWidth)).toBe(width);
    expect(await node!.evaluate(element => element.isConnected)).toBe(true);
    await expect(frame.locator('main')).toHaveAttribute('data-fixture', id!);
    await expect(frame.getByRole('textbox', { name: 'Draft' })).toHaveValue('SSR frame draft');
    await expect(page.getByRole('textbox', { name: 'SSR note' })).toHaveValue('Hydrated note');
  }
  expect(errors).toEqual([]);
});

test('320px chrome wraps independently while all simulated widths and height caps remain exact', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto(`${url}?iframe`);
  await expect(page.getByRole('group', { name: 'View mode' })).toBeVisible();
  await expect(page.locator('.ob-preview-bar')).toHaveCSS('min-height', '52px');
  await page.getByRole('textbox', { name: 'Unsent note' }).fill('Narrow note');
  for (const mode of ['Desktop', 'Tablet', 'Mobile']) {
    await page.getByRole('button', { name: mode, exact: true }).click();
    await expect(page.getByRole('button', { name: mode, exact: true })).toHaveAttribute('aria-pressed', 'true');
    const size = await page.locator('[data-preview-viewport]').evaluate(element => ({
      width: (element as HTMLElement).offsetWidth,
      height: (element as HTMLElement).offsetHeight,
      screenWidth: element.getBoundingClientRect().width,
      screenHeight: element.getBoundingClientRect().height,
      available: element.closest('[data-preview-stage]')!.clientHeight,
      toolbar: parseFloat(getComputedStyle(element).getPropertyValue('--toolbar-height'))
    }));
    const width = mode === 'Mobile' ? 390 : mode === 'Tablet' ? 768 : 1280;
    const cap = mode === 'Mobile' ? 844 : mode === 'Tablet' ? 1024 : Infinity;
    expect(size.width).toBe(width);
    expect(size.screenWidth).toBeCloseTo(320, 3);
    expect(size.height).toBe(Math.min(cap, Math.floor(size.available / (320 / width))));
    expect(size.screenHeight).toBeLessThanOrEqual(size.available + 0.01);
    expect(size.toolbar).toBe(480 - size.available);
    expect(await page.locator('[data-preview-tools]').evaluate(element => element.getBoundingClientRect().width)).toBe(320);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expect(page.getByRole('textbox', { name: 'Unsent note' })).toHaveValue('Narrow note');
  }
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((element, value) => element.dataset.theme = value, theme);
    const { violations } = await new AxeBuilder({ page }).include('[data-preview-chrome]').include('[data-preview-tools]').analyze();
    expect(violations).toEqual([]);
  }
  for (const [width, selectorWidth] of [[320, 154], [384, 298], [640, 298]] as const) {
    await page.setViewportSize({ width, height: 600 });
    const selector = page.getByRole('group', { name: 'View mode' });
    await expect.poll(async () => (await selector.boundingBox())!.width).toBe(selectorWidth);
    expect(await page.locator('.ob-preview-bar').evaluate(element => element.getBoundingClientRect().height)).toBe(52);
    const clip = await page.locator('.ob-preview-bar strong').evaluate(element => getComputedStyle(element).clipPath);
    expect(clip).toBe(width < 640 ? 'inset(50%)' : 'none');
  }
  expect(errors).toEqual([]);
});

test('external tools mount resizes the stage without replacing the app, and absent tools have no target', async ({ page }) => {
  await page.goto(`${url}?bridge`);
  await expect(page.locator('main')).toBeVisible();
  const node = await page.locator('main').elementHandle();
  const stageBefore = await page.locator('[data-preview-stage]').evaluate(element => element.clientHeight);
  expect(stageBefore).toBe(948);
  expect(await page.locator('header [data-preview-tools]').count()).toBe(1);
  await page.locator('[data-preview-tools]').evaluate(element => {
    const button = document.createElement('button');
    button.textContent = 'App-owned fixture action';
    button.style.height = '44px';
    element.append(button);
  });
  await expect(page.getByRole('button', { name: 'App-owned fixture action' })).toBeVisible();
  await expect.poll(() => page.locator('[data-preview-stage]').evaluate(element => element.clientHeight)).toBeLessThan(stageBefore);
  expect(await node!.evaluate(element => element.isConnected)).toBe(true);
  await page.locator('[data-preview-tools]').evaluate(element => element.replaceChildren());
  await expect.poll(() => page.locator('[data-preview-stage]').evaluate(element => element.clientHeight)).toBe(stageBefore);
  expect(await node!.evaluate(element => element.isConnected)).toBe(true);
  await page.goto(`${url}?plain`);
  await expect(page.locator('main')).toBeVisible();
  await expect(page.locator('[data-preview-tools]')).toHaveCount(0);
});

test('development-only import keeps the shell and tools out of production output', async () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const result = await build({
      configFile: false,
      root: fixture,
      plugins: [svelte()],
      build: { write: false }
    });
    const bundles = Array.isArray(result) ? result : [result];
    const output = bundles.flatMap(bundle => 'output' in bundle ? bundle.output : []);
    expect(output.length).toBeGreaterThan(0);
    for (const entry of output) {
      const source = entry.type === 'chunk' ? entry.code : String(entry.source);
      expect(/data-ob-preview-shell|data-preview-tools|data-preview-stage|Demo tools/.test(source), entry.fileName).toBe(false);
    }
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});
