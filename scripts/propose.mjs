// Reads .watch/report.json and hands every changed page to an LLM, which returns
// an updated YAML plus verbatim evidence from the official page. Proposals whose evidence
// is not in the new snapshot, or whose YAML fails the schema, are discarded.
// Accepted proposals rewrite data/offers/*.yaml or data/showcase/*.yaml; .watch/pr-body.md becomes the PR description.
//
// Two providers:
//   Anthropic (Claude):  secret ANTHROPIC_API_KEY, optional var LLM_MODEL (default claude-opus-5-5)
//   OpenAI-compatible:   secret LLM_API_KEY + var LLM_MODEL, optional var LLM_BASE_URL
//                        (default: Gemini's OpenAI-compatible endpoint; Groq etc. also work)
// LLM_PROVIDER=anthropic|openai picks one explicitly; otherwise Anthropic is used when
// ANTHROPIC_API_KEY is set. With no key at all, only the PR body is written and data is untouched.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import YAML from 'yaml';
import { z } from 'zod';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { ROOT, OFFERS_DIR, SHOWCASE_DIR, OfferSchema, ShowcaseSchema } from './lib.mjs';

const REPORT = join(ROOT, '.watch', 'report.json');
const BASE = (process.env.LLM_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\/$/, '');
const PROVIDER = process.env.LLM_PROVIDER || (process.env.ANTHROPIC_API_KEY ? 'anthropic' : 'openai');
const KEY = PROVIDER === 'anthropic' ? process.env.ANTHROPIC_API_KEY : process.env.LLM_API_KEY;
const MODEL = process.env.LLM_MODEL || (PROVIDER === 'anthropic' ? 'claude-opus-5-5' : '');
const Verdict = z.object({
  relevant: z.boolean(),
  summary: z.string(),
  evidence: z.array(z.string()),
  yaml: z.string(),
});
const today = new Date().toISOString().slice(0, 10);
const norm = (s) => s.replace(/\s+/g, ' ').trim().toLowerCase();

const SYSTEM = `You maintain data for IndiePerks, a site that tracks cloud credits, startup programs and free tiers for indie developers.
You get the current YAML of one entry, plus the lines that were added to and removed from one of its official pages.
Task: decide whether these changes affect the entry (credit amount, eligibility, duration, free-tier limits, paused or ended, etc.).
Rules:
- Only use the official text you are given. Do not add facts from your own knowledge.
- Copy, navigation, marketing and date-stamp changes do not count: set relevant to false.
- If something material changed: return the complete new YAML. Keep every existing field and only change what must change. Set last_verified to ${today} and append {date: ${today}, note: "<one English sentence>", note_zh: "<the same in Simplified Chinese>"} to changes.
- English fields are the source of truth. Keep the zh block (name, summary, details, gotchas) in sync as faithful Simplified Chinese translations of whatever English text you change.
- Every sources[].note needs a matching note_zh. Keep each source's url, fetch, watch and watch_note exactly as they are.
- notes are first-hand reports written by people. Keep the notes field exactly as it is: never add, edit or remove a note.
- evidence holds the official sentences you relied on. Each must appear verbatim in the added lines.
Return JSON only: {"relevant": boolean, "summary": "one English sentence", "evidence": ["verbatim text", ...], "yaml": "the full new YAML, or an empty string"}`;

const SHOWCASE_SYSTEM = `You maintain the community showcase of IndiePerks: tools made by indie developers for indie developers.
You get the current YAML of one entry, plus the lines that were added to and removed from one of the product's own pages.
Task: decide whether the entry is still true. It is not when the product shuts down, is sold, stops taking sign-ups, no longer does what summary says, or its free plan or indie discount changed or is gone.
Rules:
- Only use the text you are given. Do not add facts from your own knowledge.
- Marketing copy, navigation, testimonials, blog posts, counters, date stamps, paid plans and features the entry doesn't mention do not count: set relevant to false.
- If the entry is no longer true: return the complete new YAML. Change only summary, free_plan and indie_offer (140 characters each at most) and their _zh versions (80 characters at most, faithful Simplified Chinese). Keep every other field exactly as it is. Plain wording, no superlatives.
- If the product is shutting down or no longer has a free plan or indie discount, a maintainer has to remove the entry: set relevant to true, say so in summary, give the evidence and return an empty yaml.
- evidence holds the sentences you relied on. Each must appear verbatim in the added lines, or in the removed lines when text was taken away.
Return JSON only: {"relevant": boolean, "summary": "one English sentence", "evidence": ["verbatim text", ...], "yaml": "the full new YAML, or an empty string"}`;

function userPrompt(offerYaml, change) {
  return `Current YAML:\n\`\`\`yaml\n${offerYaml}\n\`\`\`\n\nPage: ${change.url}\n\nRemoved lines:\n${change.removed.slice(0, 120).join('\n') || '(none)'}\n\nAdded lines:\n${change.added.slice(0, 120).join('\n') || '(none)'}`;
}

const systemFor = (change) => (change.kind === 'showcase' ? SHOWCASE_SYSTEM : SYSTEM);

let anthropic;
async function askAnthropic(offerYaml, change) {
  anthropic ??= new Anthropic({ apiKey: KEY });
  const res = await anthropic.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    // Opus / Sonnet / Fable: if the model declines, the API retries on a fallback model in the same call.
    // Haiku has no server-side fallback, so the field is left out there.
    ...(/haiku/.test(MODEL) ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }),
    output_config: { effort: 'medium', format: betaZodOutputFormat(Verdict) },
    system: systemFor(change),
    messages: [{ role: 'user', content: userPrompt(offerYaml, change) }],
  });
  const u = res.usage;
  console.log(`  ${change.id}: ${u.input_tokens} in / ${u.output_tokens} out tokens (${res.model})`);
  if (res.stop_reason === 'refusal') throw new Error('model declined the request');
  if (!res.parsed_output) throw new Error(`no structured output (stop_reason ${res.stop_reason})`);
  return res.parsed_output;
}

async function askOpenAI(offerYaml, change) {
  const res = await fetch(`${BASE}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: systemFor(change) }, { role: 'user', content: userPrompt(offerYaml, change) }],
    }),
    signal: AbortSignal.timeout(120000),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const content = (await res.json()).choices[0].message.content;
  return Verdict.parse(JSON.parse(content.replace(/^```(json)?\s*|\s*```$/g, '')));
}

const ask = PROVIDER === 'anthropic' ? askAnthropic : askOpenAI;

// Decide what to do with an answer about a showcase entry: { verdict } and, when the edit is good, { yaml }
export function reviewShowcase(current, change, snapshot, r) {
  if (!r.relevant) return { verdict: `LLM verdict: **no material change**. ${r.summary || ''}` };
  const seen = `${norm(snapshot)}\n${norm(change.removed.join('\n'))}`;
  if (!r.evidence?.length || r.evidence.some((q) => !norm(q) || !seen.includes(norm(q)))) {
    return { verdict: `The LLM reported a change, but its evidence is not on the page, so **its edit was discarded**. Please check by hand.\n\nIts summary: ${r.summary}` };
  }
  const evidence = `Evidence:\n${r.evidence.map((q) => `> ${q}`).join('\n')}`;
  if (!r.yaml.trim()) return { verdict: `**This entry may have to be removed**: ${r.summary}\n\n${evidence}` };
  let parsed;
  try { parsed = ShowcaseSchema.safeParse(YAML.parse(r.yaml)); } catch { /* not YAML: handled below */ }
  if (!parsed?.success) return { verdict: `The LLM's YAML failed validation and **was discarded**. Please edit by hand.\n\nIts summary: ${r.summary}\n\n${evidence}` };
  // Only the copy may change; links, maker and the maintainer-only flags are set by people
  const locked = ({ summary, summary_zh, free_plan, free_plan_zh, indie_offer, indie_offer_zh, ...rest }) => JSON.stringify(rest);
  if (locked(parsed.data) !== locked(ShowcaseSchema.parse(YAML.parse(current)))) {
    return { verdict: `The LLM changed fields it may not touch, so **its edit was discarded**. Please edit by hand.\n\nIts summary: ${r.summary}\n\n${evidence}` };
  }
  return { verdict: `**Data updated from the product's own page**: ${r.summary}\n\n${evidence}`, yaml: r.yaml.endsWith('\n') ? r.yaml : `${r.yaml}\n` };
}

function quoteBlock(lines, max = 15) {
  if (!lines.length) return '(none)';
  const shown = lines.slice(0, max).map((l) => `> ${l}`).join('\n');
  return lines.length > max ? `${shown}\n\n…and ${lines.length - max} more lines` : shown;
}

async function main() {
  if (!existsSync(REPORT)) { console.log('No report.json; run watch first'); return; }
  const report = JSON.parse(readFileSync(REPORT, 'utf8'));
  const sections = [];
  let applied = 0;
  let review = 0; // changed pages a human still has to look at
  const immaterial = new Map(); // offer id -> every changed page of it judged immaterial so far

  for (const change of report.changed) {
    const isShowcase = change.kind === 'showcase';
    const file = join(isShowcase ? SHOWCASE_DIR : OFFERS_DIR, `${change.id}.yaml`);
    const current = readFileSync(file, 'utf8');
    let verdict = 'LLM not called (no ANTHROPIC_API_KEY, or no LLM_API_KEY + LLM_MODEL). Please compare the page changes below by hand.';
    if (KEY && MODEL) {
      try {
        const r = await ask(current, change);
        const page = readFileSync(join(ROOT, change.snapshot), 'utf8');
        const snapshot = norm(page);
        const badEvidence = (r.evidence || []).filter((q) => !snapshot.includes(norm(q)));
        if (isShowcase) {
          const out = reviewShowcase(current, change, page, r);
          verdict = out.verdict;
          if (out.yaml) {
            writeFileSync(file, out.yaml);
            applied += 1;
          }
        } else if (!r.relevant) {
          verdict = `LLM verdict: **no material change**. ${r.summary || ''}`;
        } else if (!r.evidence?.length || badEvidence.length) {
          verdict = `The LLM reported a change, but its evidence is not on the page, so **its edit was discarded**. Please check by hand.\n\nIts summary: ${r.summary}`;
        } else {
          const parsed = OfferSchema.safeParse(YAML.parse(r.yaml));
          if (!parsed.success || parsed.data.id !== change.id) {
            verdict = `The LLM's YAML failed validation and **was discarded**. Please edit by hand.\n\nIts summary: ${r.summary}`;
          } else if (JSON.stringify(parsed.data.sources.map((s) => [s.url, s.fetch, s.watch, s.watch_note])) !== JSON.stringify(OfferSchema.parse(YAML.parse(current)).sources.map((s) => [s.url, s.fetch, s.watch, s.watch_note]))) {
            // which pages are watched, and the maintainer notes on them, are set by hand
            verdict = `The LLM changed the source list or its watch settings, so **its edit was discarded**. Please edit by hand.\n\nIts summary: ${r.summary}`;
          } else if (JSON.stringify(parsed.data.notes) !== JSON.stringify(OfferSchema.parse(YAML.parse(current)).notes)) {
            // notes are first-hand reports written by people; the bot may never touch them
            verdict = `The LLM changed the hand-written notes, so **its edit was discarded**. Please edit by hand.\n\nIts summary: ${r.summary}`;
          } else {
            writeFileSync(file, r.yaml.endsWith('\n') ? r.yaml : `${r.yaml}\n`);
            applied += 1;
            verdict = `**Data updated from the official text**: ${r.summary}\n\nEvidence:\n${r.evidence.map((q) => `> ${q}`).join('\n')}`;
          }
        }
      } catch (e) {
        verdict = `LLM call failed: ${e.message}`;
      }
    }
    if (!verdict.startsWith('LLM verdict: **no material change**') && !verdict.startsWith('**Data updated')) review += 1;
    if (!isShowcase) immaterial.set(change.id, (immaterial.get(change.id) ?? true) && verdict.startsWith('LLM verdict: **no material change**'));
    sections.push(`### ${isShowcase ? 'showcase: ' : ''}${change.id}\n\nPage: ${change.url}\n\n${verdict}\n\n<details><summary>Added lines (${change.added.length})</summary>\n\n${quoteBlock(change.added)}\n\n</details>\n\n<details><summary>Removed lines (${change.removed.length})</summary>\n\n${quoteBlock(change.removed)}\n\n</details>`);
  }

  const failed = report.failed.length
    ? `\n\n## Fetch failures (need a human look)\n\n${report.failed.map((f) => `- \`${f.kind === 'showcase' ? 'showcase/' : ''}${f.id}\` ${f.url}: ${f.error}`).join('\n')}`
    : '';
  const body = `The daily watch found ${report.changed.length} changed pages (official offer pages and showcase products); ${applied} entries were updated from the official text, ${review} need a human look.

**Review each entry**: open the official link and confirm the data is right before merging or editing.

${sections.join('\n\n---\n\n')}${failed}

---
_Generated by the IndiePerks daily watch_`;
  writeFileSync(join(ROOT, '.watch', 'pr-body.md'), body);
  // A page change judged immaterial doesn't need a maintainer: the entry counts as checked today
  // (snapshots/checked.json, written by watch.mjs; see there)
  const checkedFile = join(ROOT, 'snapshots', 'checked.json');
  if (existsSync(checkedFile)) {
    const checked = JSON.parse(readFileSync(checkedFile, 'utf8'));
    const failedIds = new Set(report.failed.filter((f) => f.kind !== 'showcase').map((f) => f.id));
    for (const [id, ok] of immaterial) {
      if (!ok || failedIds.has(id) || !checked[id]) continue;
      delete checked[id].pending;
      checked[id].checked = report.date.slice(0, 10);
    }
    writeFileSync(checkedFile, `${JSON.stringify(checked, null, 2)}\n`);
  }
  // Read by the workflow: open a review issue when pages changed or failed but no data edit was made.
  writeFileSync(join(ROOT, '.watch', 'counts.env'), `applied=${applied}\nreview=${review}\nfailed=${report.failed.length}\n`);
  console.log(`✓ wrote PR body, ${applied} entries updated, ${review} need review`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
