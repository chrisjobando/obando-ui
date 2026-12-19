import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

function repository(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'obando-release-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const options = { cwd, encoding: 'utf8', stdio: 'pipe' };
  const git = (...args) => execFileSync('git', [
    '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgSign=false',
    '-c', 'tag.gpgSign=false', ...args
  ], options);
  git('init', '-b', 'main');
  function commit(version, subject, isPrivate = true) {
    writeFileSync(join(cwd, 'package.json'), JSON.stringify({ name: 'ui', version, private: isPrivate }));
    git('add', 'package.json');
    git('commit', '--allow-empty', '-m', subject);
  }
  const notes = tag => execFileSync(process.execPath, [join(import.meta.dirname, 'release-notes.mjs'), tag], options);
  return { git, commit, notes };
}

test('first release includes direct commits and ignores unrelated and mismatched tags', t => {
  const { git, commit, notes } = repository(t);
  commit('0.1.0', 'Create [Button](example)');
  git('tag', 'v0.1.0-beta.1');
  git('tag', 'v0.9.0');
  commit('1.0.0', 'Support keyboard input');
  git('tag', '-a', 'v1.0.0', '-m', 'First release');
  const output = notes('v1.0.0');
  assert.match(output, /Initial release/);
  assert.ok(output.includes('Create \\[Button\\](example)'));
  assert.match(output, /- `[0-9a-f]+` Support keyboard input/);
});

test('ranges start at the nearest matching mainline tag, not merged branch tags', t => {
  const { git, commit, notes } = repository(t);
  commit('0.1.0', 'Initial work');
  git('tag', 'v0.1.0');
  commit('0.2.0', 'Already released');
  git('tag', '-a', 'v0.2.0', '-m', 'Previous release');
  git('switch', '-c', 'topic');
  commit('0.3.0', 'Add Dialog');
  git('tag', 'v0.3.0');
  git('switch', 'main');
  git('merge', '--no-ff', 'topic', '-m', 'Merge topic');
  commit('1.0.0', 'Improve Dialog');
  git('tag', 'v1.0.0');
  const output = notes('v1.0.0');
  assert.match(output, /Changes since v0\.2\.0/);
  assert.doesNotMatch(output, /Initial work|Already released|Merge topic/);
  assert.match(output, /Add Dialog.*Improve Dialog/s);
  assert.equal(notes('v1.0.0'), output);
});

test('rejects mismatched, nonstable, moved and nonprivate releases', t => {
  const { git, commit, notes } = repository(t);
  commit('1.0.0', 'Initial work');
  git('tag', 'v1.0.0');
  assert.throws(() => notes('v1.0.1'), /matching stable tag/);
  commit('1.0.0', 'Untagged changes');
  assert.throws(() => notes('v1.0.0'), /does not point to HEAD/);
  for (const version of ['1.0.1-rc.1', '01.0.0', '1.2']) {
    commit(version, 'Invalid version');
    assert.throws(() => notes(`v${version}`), /matching stable tag/);
  }
  commit('2.0.0', 'Public package', false);
  assert.throws(() => notes('v2.0.0'), /private package/);
});
