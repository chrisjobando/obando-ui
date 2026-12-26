import { chromium } from '@playwright/test';

const preview = new URL('../style-lab.html?preview', import.meta.url).href;

export async function openTouchPreview(page) {
  const session = await page.context().newCDPSession(page);
  async function setTouch(enabled) {
    // Device Mode changes both the advertised capabilities and the input stream.
    await session.send('Emulation.setTouchEmulationEnabled', { enabled, maxTouchPoints: 1 });
    await session.send('Emulation.setEmitTouchEventsForMouse', { enabled, configuration: 'mobile' });
  }

  await setTouch(true);
  await page.exposeBinding('setObandoLabTouch', ({ frame }, enabled) => {
    if (frame !== page.mainFrame() || frame.url() !== preview || typeof enabled !== 'boolean') {
      throw new Error('Only the local preview toolbar can change touch input.');
    }
    return setTouch(enabled);
  });
  await page.goto(preview);
}

if (import.meta.main) {
  const browser = await chromium.launch({ headless: false });
  try {
    const page = await browser.newPage({ viewport: null, offline: true });
    await openTouchPreview(page);
    await page.waitForEvent('close', { timeout: 0 });
  } finally {
    await browser.close();
  }
}
