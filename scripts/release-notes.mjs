import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const stable = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd();

function previousVersion(name) {
  // Only mainline tags for this package can start a new changelog range.
  const history = git('log', '--first-parent', '--decorate=full', '--decorate-refs=refs/tags/v*',
    '--format=%H%x09%D', 'HEAD');
  for (const line of history.split('\n').slice(1)) {
    const [commit, refs = ''] = line.split('\t');
    for (const ref of refs.split(', ')) {
      const tag = ref.replace(/^tag: refs\/tags\//, '');
      if (!stable.test(tag) || !git('ls-tree', commit, '--', 'package.json')) continue;
      const pkg = JSON.parse(git('show', `${commit}:package.json`));
      if (pkg.name === name && tag === `v${pkg.version}`) return tag;
    }
  }
}

const tag = process.argv[2];
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
if (!stable.test(tag) || tag !== `v${pkg.version}` || pkg.private !== true) {
  throw new Error(`Expected a private package with a matching stable tag (v${pkg.version}).`);
}
if (git('rev-parse', `refs/tags/${tag}^{commit}`) !== git('rev-parse', 'HEAD')) {
  throw new Error(`${tag} does not point to HEAD.`);
}

const previous = previousVersion(pkg.name);
const range = previous ? `refs/tags/${previous}..HEAD` : 'HEAD';
const commits = git('log', '--reverse', '--no-merges', '--format=%h %s', range);
console.log(`## Obando UI ${tag}\n`);
console.log(previous ? `Changes since ${previous}:\n` : 'Initial release:\n');
for (const line of commits.split('\n')) {
  const [hash, ...subject] = line.split(' ');
  const text = subject.join(' ').replace(/[\\`*_[\]<>~|@]/g, '\\$&');
  console.log(`- \`${hash}\` ${text}`);
}
