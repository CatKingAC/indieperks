// 读取 .watch/report.json，把每个有变化的页面交给大模型，
// 让它给出更新后的 YAML 和官方原文证据。证据在新快照里找不到、或者 YAML 不合格式的提议一律丢弃。
// 结果直接改写 data/offers/*.yaml，并生成 .watch/pr-body.md 作为 PR 描述。
//
// 环境变量（任何 OpenAI 兼容接口都可以，比如 Gemini 或 Groq 的免费档）：
//   LLM_API_KEY   必填，不填就只生成 PR 描述，不改数据
//   LLM_BASE_URL  默认 https://generativelanguage.googleapis.com/v1beta/openai
//   LLM_MODEL     必填，填你账号可用的模型名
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

const SYSTEM = `你是 IndiePerks 的数据维护助手。IndiePerks 记录各家云平台给独立开发者的额度、创业项目和免费档。
你会拿到一条数据的当前 YAML，以及它的一个官方页面上新增和删除的文字行。
任务：判断这些变化是否影响这条数据的内容（额度金额、条件、有效期、免费档限额、是否暂停等）。
规则：
- 只根据给你的官方原文修改，不要用你自己的知识补充。
- 纯文案、导航、营销语、日期戳之类的变化不算，relevant 设为 false。
- 如果有实质变化：返回完整的新 YAML（保持原有字段和中文写法，只改需要改的地方），把 last_verified 改为 ${today}，并在 changes 里追加一条 {date: ${today}, note: 一句中文说明}。
- evidence 里放你依据的官方原文句子，必须是「新增的行」里逐字出现的原文。
只返回 JSON：{"relevant": boolean, "summary": "一句中文说明", "evidence": ["原文", ...], "yaml": "完整的新 YAML 或空字符串"}`;

async function ask(offerYaml, change) {
  const user = `当前 YAML：\n\`\`\`yaml\n${offerYaml}\n\`\`\`\n\n页面：${change.url}\n\n删除的行：\n${change.removed.slice(0, 120).join('\n') || '（无）'}\n\n新增的行：\n${change.added.slice(0, 120).join('\n') || '（无）'}`;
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
  if (!lines.length) return '（无）';
  const shown = lines.slice(0, max).map((l) => `> ${l}`).join('\n');
  return lines.length > max ? `${shown}\n\n…另外 ${lines.length - max} 行` : shown;
}

async function main() {
  if (!existsSync(REPORT)) { console.log('没有 report.json，先运行 watch'); return; }
  const report = JSON.parse(readFileSync(REPORT, 'utf8'));
  const sections = [];
  let applied = 0;

  for (const change of report.changed) {
    const file = join(OFFERS_DIR, `${change.id}.yaml`);
    const current = readFileSync(file, 'utf8');
    let verdict = '未调用大模型（没有配置 LLM_API_KEY / LLM_MODEL），请人工对照下面的原文变化。';
    if (KEY && MODEL) {
      try {
        const r = await ask(current, change);
        const snapshot = norm(readFileSync(join(ROOT, change.snapshot), 'utf8'));
        const badEvidence = (r.evidence || []).filter((q) => !snapshot.includes(norm(q)));
        if (!r.relevant) {
          verdict = `大模型判断：**没有实质变化**。${r.summary || ''}`;
        } else if (!r.evidence?.length || badEvidence.length) {
          verdict = `大模型认为有变化，但证据在页面里找不到，**已丢弃它的修改**，请人工核对。\n\n它的说法：${r.summary}`;
        } else {
          const parsed = OfferSchema.safeParse(YAML.parse(r.yaml));
          if (!parsed.success || parsed.data.id !== change.id) {
            verdict = `大模型给的 YAML 不符合格式，**已丢弃**，请人工修改。\n\n它的说法：${r.summary}`;
          } else {
            writeFileSync(file, r.yaml.endsWith('\n') ? r.yaml : `${r.yaml}\n`);
            applied += 1;
            verdict = `**已按官方原文修改数据**：${r.summary}\n\n依据：\n${r.evidence.map((q) => `> ${q}`).join('\n')}`;
          }
        }
      } catch (e) {
        verdict = `调用大模型失败：${e.message}`;
      }
    }
    sections.push(`### ${change.id}\n\n页面：${change.url}\n\n${verdict}\n\n<details><summary>页面新增的行（${change.added.length}）</summary>\n\n${quoteBlock(change.added)}\n\n</details>\n\n<details><summary>页面删除的行（${change.removed.length}）</summary>\n\n${quoteBlock(change.removed)}\n\n</details>`);
  }

  const failed = report.failed.length
    ? `\n\n## 抓取失败（需要人工看一下）\n\n${report.failed.map((f) => `- \`${f.id}\` ${f.url}：${f.error}`).join('\n')}`
    : '';
  const body = `自动检测到 ${report.changed.length} 个官方页面有变化，其中 ${applied} 条数据已按原文修改。

**合并前请逐条核对**：点开官方链接，确认数据改得对。纯文案变化的话，直接合并即可（只会更新快照）。

${sections.join('\n\n---\n\n')}${failed}

---
_由 IndiePerks 每日检测自动生成_`;
  writeFileSync(join(ROOT, '.watch', 'pr-body.md'), body);
  console.log(`✓ 生成 PR 描述，${applied} 条数据已修改`);
}

main();
