import { appendFileSync } from 'node:fs';

export default class LibrarySummary {
  other = [];
  missing = [];
  changed = [];

  onTestEnd(test, result) {
    if (result.status === test.expectedStatus || result.status === 'skipped') return;

    // A visual test can fail while opening an overlay, before comparing any pixels.
    const title = test.titlePath().filter(Boolean).join(' / ');
    const missing = result.annotations.filter(note => note.type === 'missing-snapshot');
    if (missing.length) {
      this.missing.push(...missing.map(note => note.description ?? title));
    } else if (test.tags.includes('@visual') && result.attachments.some(file => file.name.endsWith('-expected.png'))) {
      this.changed.push(title);
    } else {
      this.other.push(title);
    }
  }

  summary() {
    const lines = [
      '## Library CI browser checks', '',
      'Open the **playwright-report** artifact for traces and screenshot comparisons. Review changes before replacing baselines.', ''
    ];
    for (const [group, tests] of [
      ['Interaction, accessibility and other failures', this.other],
      ['Missing Windows screenshots', this.missing],
      ['Changed Windows screenshots', this.changed]
    ]) {
      if (!tests.length) continue;
      lines.push(`### ${group} (${tests.length})`, '', ...tests.sort().map(name => `    ${name.replace(/[\r\n]/g, ' ')}`), '');
    }
    return lines.join('\n');
  }

  onEnd(result) {
    if (result.status !== 'passed') appendFileSync(process.env.GITHUB_STEP_SUMMARY, this.summary());
  }
}
