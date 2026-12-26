import { defineConfig } from '@playwright/test';

const actions = process.env.GITHUB_ACTIONS === 'true';

export default defineConfig({
  testDir: './reference',
  forbidOnly: true,
  workers: 2,
  updateSnapshots: 'none',
  grepInvert: process.platform === 'win32' ? undefined : /@visual/,
  reporter: actions
    ? [['list'], ['html', { open: 'never' }], ['./scripts/ci-summary.mjs']]
    : 'list',
  use: { trace: actions ? 'retain-on-failure' : 'off' }
});
