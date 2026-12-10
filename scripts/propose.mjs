// Reads .watch/report.json and hands every changed page to an LLM, which returns
// an updated YAML plus verbatim evidence from the official page. Proposals whose evidence
// is not in the new snapshot, or whose YAML fails the schema, are discarded.
// Accepted proposals rewrite data/offers/*.yaml; .watch/pr-body.md becomes the PR description.
//
// Environment (any OpenAI-compatible API works, e.g. the Gemini or Groq free tiers):
//   LLM_API_KEY   required; without it only the PR body is written and data is untouched
//   LLM_BASE_URL  default https://generativelanguage.googleapis.com/v1beta/openai
//   LLM_MODEL     required; a model name your account can use
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import YAML from 'yaml';
import { ROOT, OFFERS_DIR, OfferSchema } from './lib.mjs';

const REPORT = join(ROOT, '.watch', 'report.json');
const BASE = (process.env.LLM_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\/$/, '');
const KEY = process.env.LLM_API_KEY;
const MODEL = process.env.LLM_MODEL;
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
- evidence holds the official sentences you relied on. Each must appear verbatim in the added lines.
Return JSON only: {"relevant": boolean, "summary": "one English sentence", "evidence": ["verbatim text", ...], "yaml": "the full new YAML, or an empty string"}`;

async function ask(offerYaml, change) {
  const user = `Current YAML:\n\`\`\`yaml\n${offerYaml}\n\`\`\`\n\nPage: ${change.url}\n\nRemoved lines:\n${change.removed.slice(0, 120).join('\n') || '(none)'}\n\nAdded lines:\n${change.added.slice(0, 120).join('\n') || '(none)'}`;
  const res = await fetch(`${BASE}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }],
    }),
    signal: AbortSignal.timeout(120000),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const content = (await res.json()).choices[0].message.content;
  return JSON.parse(content.replace(/^```(json)?\s*|\s*```$/g, ''));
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

  for (const change of report.changed) {
    const file = join(OFFERS_DIR, `${change.id}.yaml`);
    const current = readFileSync(file, 'utf8');
    let verdict = 'LLM not called (LLM_API_KEY / LLM_MODEL not set). Please compare the page changes below by hand.';
    if (KEY && MODEL) {
      try {
        const r = await ask(current, change);
        const snapshot = norm(readFileSync(join(ROOT, change.snapshot), 'utf8'));
        const badEvidence = (r.evidence || []).filter((q) => !snapshot.includes(norm(q)));
        if (!r.relevant) {
          verdict = `LLM verdict: **no material change**. ${r.summary || ''}`;
        } else if (!r.evidence?.length || badEvidence.length) {
          verdict = `The LLM reported a change, but its evidence is not on the page, so **its edit was discarded**. Please check by hand.\n\nIts summary: ${r.summary}`;
        } else {
          const parsed = OfferSchema.safeParse(YAML.parse(r.yaml));
          if (!parsed.success || parsed.data.id !== change.id) {
            verdict = `The LLM's YAML failed validation and **was discarded**. Please edit by hand.\n\nIts summary: ${r.summary}`;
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
    sections.push(`### ${change.id}\n\nPage: ${change.url}\n\n${verdict}\n\n<details><summary>Added lines (${change.added.length})</summary>\n\n${quoteBlock(change.added)}\n\n</details>\n\n<details><summary>Removed lines (${change.removed.length})</summary>\n\n${quoteBlock(change.removed)}\n\n</details>`);
  }

  const failed = report.failed.length
    ? `\n\n## Fetch failures (need a human look)\n\n${report.failed.map((f) => `- \`${f.id}\` ${f.url}: ${f.error}`).join('\n')}`
    : '';
  const body = `The daily watch found ${report.changed.length} changed official pages; ${applied} entries were updated from the official text.

**Review each entry before merging**: open the official link and confirm the data is right. If only copy changed, just merge (it only updates snapshots).

${sections.join('\n\n---\n\n')}${failed}

---
_Generated by the IndiePerks daily watch_`;
  writeFileSync(join(ROOT, '.watch', 'pr-body.md'), body);
  console.log(`✓ wrote PR body, ${applied} entries updated`);
}

main();
