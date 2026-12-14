// CI check for pull requests: a showcase entry may only be added or edited by its maker (or a maintainer), and only a
// maintainer may set editor_pick (which turns the product link into a normal followed link).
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
const changed = execFileSync('git', ['diff', '--name-only', '--no-renames', '--diff-filter=AM', 'HEAD^1', 'HEAD', '--', 'data/showcase/'], { encoding: 'utf8' })
  .split('\n').filter((f) => f.endsWith('.yaml') && existsSync(f));
const isMaintainer = MAINTAINERS.some((m) => m.toLowerCase() === author.toLowerCase());
// A syntax error is reported by validate; here it just counts as an entry with no maker.
const read = (f) => { try { return YAML.parse(readFileSync(f, 'utf8')) ?? {}; } catch { return {}; } };
const wrong = changed.filter((f) => String(read(f).maker ?? '').toLowerCase() !== author.toLowerCase());
// Any edit to an editor-picked entry needs a maintainer to look again, so a non-maintainer PR may not touch one.
const picked = changed.filter((f) => read(f).editor_pick === true);
if (!isMaintainer && (wrong.length || picked.length)) {
  for (const f of wrong) console.error(`✗ ${f}: maker must be @${author}, the account opening this pull request. Makers submit their own products only.`);
  for (const f of picked) console.error(`✗ ${f}: editor_pick is set by maintainers only. Remove it, or ask a maintainer to make this change.`);
  process.exit(1);
}
console.log(`✓ showcase maker check (${changed.length} file${changed.length === 1 ? '' : 's'})`);
