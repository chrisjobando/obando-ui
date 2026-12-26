import assert from 'node:assert/strict';
import test from 'node:test';
import LibrarySummary from './ci-summary.mjs';

test('CI separates missing images and pixel differences from failures before capture', () => {
  const report = new LibrarySummary();
  function record(title, { status = 'failed', attachments = [], annotations = [] } = {}) {
    report.onTestEnd({ titlePath: () => ['desktop', title], tags: ['@visual'], expectedStatus: 'passed' },
      { status, attachments, annotations });
  }
  record('Dialog did not open', { attachments: [{ name: 'trace' }] });
  record('Button', { attachments: [{ name: 'Button-expected.png' }, { name: 'Button-actual.png' }] });
  record('Badge', { annotations: [{ type: 'missing-snapshot', description: 'Badge-desktop-light-win32.png' }] });
  record('Stepper', { status: 'passed' });

  const summary = report.summary();
  assert.match(summary, /other failures \(1\)\s+desktop \/ Dialog did not open/);
  assert.match(summary, /Missing Windows screenshots \(1\)\s+Badge-desktop-light-win32\.png/);
  assert.match(summary, /Changed Windows screenshots \(1\)\s+desktop \/ Button/);
  assert.doesNotMatch(summary, /Stepper/);
});
