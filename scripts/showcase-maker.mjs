// CI check for pull requests: a showcase entry may only be added or edited by its maker (or a maintainer).
// Runs on the PR merge commit, so HEAD^1 is the base branch.
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import YAML from 'yaml';

const MAINTAINERS = ['CatKingAC'];
const author = process.env.PR_AUTHOR;
if (!author) {
  console.log('No PR author; skipping the showcase maker check');
  process.exit(0);
}
const changed = execFileSync('git', ['diff', '--name-only', '--diff-filter=AM', 'HEAD^1', 'HEAD', '--', 'data/showcase/'], { encoding: 'utf8' })
  .split('\n').filter((f) => f.endsWith('.yaml') && existsSync(f));
const isMaintainer = MAINTAINERS.some((m) => m.toLowerCase() === author.toLowerCase());
const wrong = changed.filter((f) => String(YAML.parse(readFileSync(f, 'utf8'))?.maker ?? '').toLowerCase() !== author.toLowerCase());
if (wrong.length && !isMaintainer) {
  for (const f of wrong) console.error(`✗ ${f}: maker must be @${author}, the account opening this pull request. Makers submit their own products only.`);
  process.exit(1);
}
console.log(`✓ showcase maker check (${changed.length} file${changed.length === 1 ? '' : 's'})`);
