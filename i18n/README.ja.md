<div align="center">

<a href="https://indieperks.dev"><img src="../.github/assets/logo.svg" alt="IndiePerks" width="560"></a>

### インディー開発者が実際に受け取れるクラウドクレジット、スタートアップ支援、無料枠。公式ページと毎日照合しています。

[English](../README.md) · [简体中文](README.zh-CN.md) · **日本語** · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md)

[![Website](https://img.shields.io/badge/website-indieperks.dev-3ef0a0?style=flat-square&labelColor=0a0b0d)](https://indieperks.dev)
[![Daily watch](https://img.shields.io/github/actions/workflow/status/CatKingAC/indieperks/watch.yml?label=daily%20watch&style=flat-square&labelColor=0a0b0d)](https://github.com/CatKingAC/indieperks/actions/workflows/watch.yml)
[![Offers](https://img.shields.io/badge/offers-46-5cc8ff?style=flat-square&labelColor=0a0b0d)](../data/offers)
[![Code: MIT](https://img.shields.io/badge/code-MIT-8a93a1?style=flat-square&labelColor=0a0b0d)](../LICENSE)
[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-8a93a1?style=flat-square&labelColor=0a0b0d)](../data/LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-3ef0a0?style=flat-square&labelColor=0a0b0d)](#contributing)

[**サイトを見る →**](https://indieperks.dev) &nbsp;·&nbsp; [ツールを追加](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [最近の変更](https://indieperks.dev/changes/) &nbsp;·&nbsp; [RSS](https://indieperks.dev/changes.xml) &nbsp;·&nbsp; [JSON API](https://indieperks.dev/data.json) &nbsp;·&nbsp; [変更を報告](https://github.com/CatKingAC/indieperks/issues/new/choose)

</div>

> [!NOTE]
> これは日本語訳です。内容は [英語版](../README.md) が正となります。

---

## 🤔 なぜまた新しいリストを？

無料枠のリストはすでに良いものがたくさんあります。問題は、**この種の情報は数週間で古くなる**こと、そして個人開発者が本当に知りたいことをほとんど教えてくれないことです。IndiePerks はすべての項目について 4 つの問いに答えます。

| | 問い | なぜ重要か |
|:-:|---|---|
| 🙋 | **自分で申し込める？** | 「最大 10 万ドル」の多くは VC やアクセラレーターの紹介が必要です。ブートストラップの開発者でも申し込めるものにタグを付けています。 |
| 💸 | **上限を超えたらどうなる？** | リクエストが失敗するのか、プロジェクトが停止されるのか、課金が始まるのか。枠の大きさよりも重要です。 |
| 📅 | **最後に確認したのはいつ？** | 各項目に、公式ページを確認した日付を表示しています。60 日以上前のものは警告表示になります。 |
| 🔄 | **最近何が変わった？** | 各項目に変更履歴があり、サイト全体のポリシー変更は RSS で購読できます。 |

## ✨ 収録内容

- **スタートアップクレジット**：Cloudflare、Google Cloud、AWS Activate、Microsoft、Vercel、Render、Fly.io、Neon、MongoDB、PostHog、Sentry、GitHub、Stripe Atlas、OpenAI、Anthropic など。
- **長期無料枠**：Workers、R2、D1、Vercel Hobby、Netlify、Neon、Supabase、Turso、Firebase、Gemini API、Groq、OpenRouter など。
- **落とし穴**：商用利用の制限、アイドル時の回収、カード登録の要否、有効期限。
- **終了したもの**：停止・終了したプログラム。申し込みで午後を無駄にしないために。

## 📣 個人開発者向けのツールを作りましたか？ここで紹介できます

[コミュニティショーケース](https://indieperks.dev/showcase/)では、個人開発者が個人開発者のために作ったツールを紹介しています。あなたのツールも無料で、自分で追加できます。

- **対象：** 個人開発者の開発、リリース、販売、運営に役立つ公開済みプロダクトの作者。無料プランまたは個人開発者向けの割引が必要です。
- **方法：** [`data/showcase/`](../data/showcase) に短い YAML ファイルを 1 つ追加する PR を送ってください。複数のプロダクトがある場合は、1 つにつき 1 つの PR にしてください。
- すべての掲載内容をメンテナーが審査します。有料の掲載枠はありません。

[**ツールを追加する（英語の手順） →**](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [ショーケースを見る](https://indieperks.dev/showcase/)

## ⚙️ 鮮度を保つ仕組み

何十もの料金ページを毎週手作業で確認するのは無理です。退屈な作業はボットに、判断は人間に任せます。

```mermaid
flowchart LR
    A["⏰ 毎日の定期実行<br/>GitHub Actions"] --> B["すべての公式<br/>ページを取得"]
    B --> C{"前回のスナップショット<br/>から変化あり？"}
    C -- いいえ --> D["✓ 何もしない"]
    C -- はい --> E["🤖 LLM がデータ更新<br/>の下書きを作成"]
    E --> F{"根拠の引用が<br/>ページにある？"}
    F -- いいえ --> G["下書きを破棄し<br/>差分のみ表示"]
    F -- はい --> H["更新を適用"]
    G --> I["📬 Pull request"]
    H --> I
    I --> J["👀 人がレビュー<br/>してマージ"]
    J --> K["🚀 サイトを再デプロイ"]
```

| ジョブ | 頻度 | 内容 |
|---|---|---|
| [**毎日の監視**](../.github/workflows/watch.yml) | 毎日 | 各公式ページのテキストを [`snapshots/`](../snapshots) に保存します。変化があれば LLM が YAML の更新案を作り、**根拠とした文を原文のまま引用しなければなりません**。引用がページに見つからなければ下書きは破棄されます。どちらの場合もプルリクエストが作られ、人のレビューなしにマージされることはありません。 |
| [**週次レーダー**](../.github/workflows/radar.yml) | 毎週月曜 | Hacker News と類似リストのコミット履歴から新しいプログラムを探し、60 日間確認されていない項目を一覧にして Issue を作成します。 |
| [**CI**](../.github/workflows/ci.yml) | PR ごと | すべての YAML をスキーマで検証し、サイトをビルドします。 |

<a id="contributing"></a>
## 🤝 コントリビュート

古い情報、間違い、抜けを見つけましたか？コードを書く必要はありません。

1. **いちばん簡単**：公式リンクと該当箇所の引用を添えて [Issue を作成](https://github.com/CatKingAC/indieperks/issues/new/choose) してください。
2. **直接編集**：各項目は [`data/offers/`](../data/offers) にある YAML ファイル 1 つです。既存のファイルをコピーして編集し、PR を送ってください。形式は CI がチェックします。
3. **個人開発者向けのツールを作りましたか？** PR で[コミュニティショーケース](https://indieperks.dev/showcase/)に追加してください。無料プランまたは個人開発者向けの割引が必要です。

> [!IMPORTANT]
> **ルールはひとつだけ：公式の情報源のみ。** ブログ、Reddit、記憶、AI の回答は不可です。提供元自身のページにリンクし、引用してください。

<details>
<summary><b>データファイルの例</b></summary>

```yaml
id: cloudflare-startups
name: Cloudflare for Startups
provider: Cloudflare
hq: US                        # ISO country code of the provider's headquarters
# region_limit:               # only when the official page restricts by region
#   kind: no-cn               # no-cn | cn-id | partial
#   note: ...                 # English, plus note_zh in Chinese
kind: credits                 # credits | free-tier
category: hosting             # hosting | database | ai | devtools | email | company
summary: Three tiers ($10K / $100K / $350K); bootstrapped teams can apply for $10K
max_usd: 350000
self_apply: true              # no VC or accelerator referral needed
over_limit: unknown           # stop-no-charge | suspend | stop-no-card | bill-after | paid-upgrade | unknown
details:
  - "$10K tier: bootstrapped, raised under $1M, no minimum funding required"
gotchas:
  - Company email must match the company domain
url: https://www.cloudflare.com/startups/
sources:
  - url: https://www.cloudflare.com/startups/   # the daily watch checks this page
last_verified: 2026-12-08
changes:
  - date: 2026-12-08
    note: Entry tier raised from $5K to $10K; top tier raised to $350K
    note_zh: 入门档从 $5K 提到 $10K，最高档提到 $350K   # optional Chinese for /zh/
# notes:                        # optional first-hand notes from someone who used it; never copied or generated
#   - date: 2026-12-08
#     text: Approved in two days; they asked for a live website
#     by: your-github-handle
zh:                             # optional Simplified Chinese for the /zh/ site
  summary: 三档（$10K / $100K / $350K），没融资也能申请 $10K
```

完全なスキーマは [`scripts/lib.mjs`](../scripts/lib.mjs) にあります。データは英語が正で、中国語訳は `zh` フィールドに入ります。
</details>

## 🛠️ ローカルで動かす

```bash
git clone https://github.com/CatKingAC/indieperks && cd indieperks
npm install
npm run validate     # データを検証
npm run build        # dist/ にサイトを生成
npx serve dist       # http://localhost:3000 でプレビュー
```

フレームワークもデータベースもありません。数百行の Node スクリプトが YAML を静的 HTML に変換します。全体が無料枠（GitHub Actions + Cloudflare Workers）で動いているのも、このプロジェクトらしいところです。

<details>
<summary><b>ディレクトリ構成</b></summary>

```
data/offers/        one YAML file per offer
content/blog/       blog posts (Markdown)
snapshots/          text snapshots of official pages, written by the bot
scripts/
  build.mjs         YAML + Markdown → static site
  validate.mjs      schema check (runs in CI)
  watch.mjs         daily page diffing
  propose.mjs       LLM drafts updates, with evidence checks
  radar.mjs         weekly discovery
src/public/         CSS, JS, favicon
src/worker.js       Cloudflare Worker (serves the site, IndexNow pings, cross-posts blog posts to dev.to)
```
</details>

<details>
<summary><b>メンテナー向け設定</b></summary>

**デプロイ（Cloudflare Workers）**
1. Cloudflare ダッシュボード → Workers & Pages → Create → Import a repository → このリポジトリを選択。
2. ビルドコマンド `npm run build`、デプロイコマンド `npx wrangler deploy`。
3. Worker → Settings → Domains & Routes → `indieperks.dev` を追加。
4. 任意：シークレット `DEVTO_API_KEY` を追加すると、`devto: true` のノートを dev.to に転載します。

**GitHub**
- Settings → Actions → General → *Allow GitHub Actions to create and approve pull requests* を有効化。
- Settings → Secrets and variables → Actions：
  - シークレット `ANTHROPIC_API_KEY`：Claude を使う（既定モデル `claude-opus-5-5`、変数 `LLM_MODEL` で変更可）。または代わりに：
  - シークレット `LLM_API_KEY`：OpenAI 互換 API のキー（Gemini と Groq には無料枠あり）
  - 変数 `LLM_MODEL`：モデル名
  - 変数 `LLM_BASE_URL`：任意。既定は Gemini の OpenAI 互換エンドポイント
- LLM キーがなくても動作します。その場合 PR には差分だけが表示され、人がデータを更新します。
</details>

## ⚠️ 免責事項

IndiePerks は公式ページの公開情報をまとめたものです。プログラムは頻繁に変わるため、申し込む前に必ず公式ページで確認してください。スポンサーがある場合は明記し、データや並び順には一切影響させません。

## 📄 ライセンス

- **コード**：[MIT](../LICENSE)
- **データとノート**（`data/`、`content/`）：[CC BY 4.0](../data/LICENSE)。自由に使えます。**IndiePerks** とリンクを明記してください。

<div align="center">

---

[@CatKingAC](https://x.com/CatKingAC) と [コントリビューター](https://github.com/CatKingAC/indieperks/graphs/contributors) が運営しています。
役に立ったら ⭐ をお願いします。ほかのインディー開発者に届きやすくなります。

[![Star History Chart](https://api.star-history.com/svg?repos=CatKingAC/indieperks&type=Date&theme=dark)](https://star-history.com/#CatKingAC/indieperks&Date)

</div>
