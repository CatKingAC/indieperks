// CI check for pull requests that touch the community showcase:
// - an entry may only be added, edited or deleted by its maker (or a maintainer);
// - only a maintainer may set editor_pick (which makes the product link a normal followed link), and only a
//   maintainer may edit or delete an entry that has it;
// - only a maintainer may add an entry marked curated: true. A curated entry with a maker handle can be claimed,
//   edited or removed by that maker; one without a handle is claimed by asking a maintainer;
// - a showcase pull request from anyone else changes one entry and nothing outside data/showcase/, so each product
//   is reviewed on its own. A maker may list several products, one pull request each.
// CI runs this file as it is on the base branch (not the pull request's copy), on the PR merge commit, so HEAD^1 is
// the base. It is a first line of defence: a maintainer still reviews every pull request, including any change to
// the workflow or scripts.
import { execFileSync } from 'node:child_process';
import YAML from 'yaml';

const MAINTAINERS = ['CatKingAC'];
const author = process.env.PR_AUTHOR;
if (!author) {
  console.log('No PR author; skipping the showcase maker check');
  process.exit(0);
}
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const isMaintainer = MAINTAINERS.some((m) => m.toLowerCase() === author.toLowerCase());
const same = (a) => String(a ?? '').toLowerCase() === author.toLowerCase();
// A YAML syntax error is reported by validate; here it counts as an entry with no maker.
const parse = (text) => { try { return YAML.parse(text) ?? {}; } catch { return {}; } };
const at = (rev, f) => { try { return parse(git('show', `${rev}:${f}`)); } catch { return null; } };

// Every changed path, with renames split into a delete and an add.
const changed = git('diff', '--name-status', '--no-renames', 'HEAD^1', 'HEAD').split('\n').filter(Boolean)
  .map((l) => { const [status, file] = l.split('\t'); return { status, file }; });
const show = changed.filter((c) => c.file.startsWith('data/showcase/') && c.file.endsWith('.yaml'));
if (!show.length) {
  console.log('✓ showcase maker check (no showcase entries changed)');
  process.exit(0);
}
if (isMaintainer) {
  console.log(`✓ showcase maker check (${show.length} file${show.length === 1 ? '' : 's'}, maintainer)`);
  process.exit(0);
}

const errors = [];
for (const { status, file } of show) {
  const before = status === 'A' ? null : at('HEAD^1', file);
  const after = status === 'D' ? null : at('HEAD', file);
  if (before && !before.maker) errors.push(`${file}: this entry was added by a maintainer and has no maker handle yet. To claim it, open an issue or email support@indieperks.dev, and a maintainer will add your handle.`);
  else if (before && !same(before.maker)) errors.push(`${file}: this entry belongs to @${before.maker}; only its maker or a maintainer can change or remove it.`);
  if (after?.curated === true && before?.curated !== true) errors.push(`${file}: curated is set by maintainers only. Remove it.`);
  if (after && !same(after.maker)) errors.push(`${file}: maker must be @${author}, the account opening this pull request. Makers submit their own products only.`);
  if (before?.editor_pick === true) errors.push(`${file}: this entry is an editor's pick; only a maintainer can change or remove it.`);
  if (after?.editor_pick === true) errors.push(`${file}: editor_pick is set by maintainers only. Remove it.`);
}
if (show.length > 1) errors.push(`one product per pull request: this one changes ${show.length} showcase files (${show.map((c) => c.file).join(', ')}). Open a separate pull request for each product.`);
const other = changed.filter((c) => !c.file.startsWith('data/showcase/'));
if (other.length) errors.push(`a showcase pull request changes only files in data/showcase/; open a separate pull request for: ${other.map((c) => c.file).join(', ')}`);

if (errors.length) {
  for (const e of errors) console.error(`✗ ${e}`);
  process.exit(1);
}
console.log(`✓ showcase maker check (${show.length} file${show.length === 1 ? '' : 's'})`);
