<div align="center">

<a href="https://indieperks.dev"><img src="../.github/assets/logo.svg" alt="IndiePerks" width="560"></a>

### 인디 개발자가 실제로 받을 수 있는 클라우드 크레딧, 스타트업 프로그램, 무료 티어. 매일 공식 페이지와 대조해 확인합니다.

[English](../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · **한국어** · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md)

[![Website](https://img.shields.io/badge/website-indieperks.dev-3ef0a0?style=flat-square&labelColor=0a0b0d)](https://indieperks.dev)
[![Daily watch](https://img.shields.io/github/actions/workflow/status/CatKingAC/indieperks/watch.yml?label=daily%20watch&style=flat-square&labelColor=0a0b0d)](https://github.com/CatKingAC/indieperks/actions/workflows/watch.yml)
[![Offers](https://img.shields.io/badge/offers-46-5cc8ff?style=flat-square&labelColor=0a0b0d)](../data/offers)
[![Code: MIT](https://img.shields.io/badge/code-MIT-8a93a1?style=flat-square&labelColor=0a0b0d)](../LICENSE)
[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-8a93a1?style=flat-square&labelColor=0a0b0d)](../data/LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-3ef0a0?style=flat-square&labelColor=0a0b0d)](#contributing)

[**사이트 보기 →**](https://indieperks.dev) &nbsp;·&nbsp; [도구 등록하기](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [최근 변경](https://indieperks.dev/changes/) &nbsp;·&nbsp; [RSS](https://indieperks.dev/changes.xml) &nbsp;·&nbsp; [JSON API](https://indieperks.dev/data.json) &nbsp;·&nbsp; [변경 제보](https://github.com/CatKingAC/indieperks/issues/new/choose)

</div>

> [!NOTE]
> 이 문서는 한국어 번역본입니다. 기준은 [영어 원문](../README.md)입니다.

---

## 🤔 왜 또 다른 목록인가요?

좋은 무료 티어 목록은 이미 많습니다. 문제는 **이런 정보가 몇 주 만에 낡는다**는 것, 그리고 1인 개발자에게 정말 중요한 내용은 거의 알려주지 않는다는 것입니다. IndiePerks는 모든 항목에 대해 네 가지 질문에 답합니다.

| | 질문 | 중요한 이유 |
|:-:|---|---|
| 🙋 | **혼자서 신청할 수 있나요?** | "최대 10만 달러" 프로그램 상당수는 VC나 액셀러레이터 추천이 필요합니다. 부트스트랩 개발자도 받을 수 있는 항목을 표시합니다. |
| 💸 | **한도를 넘으면 어떻게 되나요?** | 요청이 실패하는지, 프로젝트가 정지되는지, 요금이 청구되기 시작하는지. 한도 크기보다 더 중요합니다. |
| 📅 | **마지막으로 확인한 날짜는?** | 모든 항목에 공식 페이지를 확인한 날짜가 표시됩니다. 60일이 지난 항목은 경고로 표시됩니다. |
| 🔄 | **최근에 무엇이 바뀌었나요?** | 항목마다 변경 이력이 있고, 사이트 전체의 정책 변경은 RSS로 구독할 수 있습니다. |

## ✨ 무엇이 들어 있나요

- **스타트업 크레딧**: Cloudflare, Google Cloud, AWS Activate, Microsoft, Vercel, Render, Fly.io, Neon, MongoDB, PostHog, Sentry, GitHub, Stripe Atlas, OpenAI, Anthropic 등.
- **장기 무료 티어**: Workers, R2, D1, Vercel Hobby, Netlify, Neon, Supabase, Turso, Firebase, Gemini API, Groq, OpenRouter 등.
- **주의할 점**: 상업적 이용 제한, 유휴 리소스 회수, 카드 등록 여부, 만료 규칙.
- **종료된 프로그램**: 중단되거나 종료된 프로그램. 신청하느라 오후를 날리지 않도록.

## 📣 인디 개발자를 위한 도구를 만드셨나요? 여기에 소개하세요

[커뮤니티 쇼케이스](https://indieperks.dev/showcase/)는 인디 개발자가 다른 인디 개발자를 위해 만든 도구를 소개합니다. 직접 만든 도구가 있다면 무료로 직접 등록할 수 있습니다.

- **등록 대상:** 인디 개발자의 개발, 출시, 판매, 운영을 돕는 제품을 이미 공개한 제작자. 무료 플랜이나 인디 개발자 할인이 있어야 합니다.
- **등록 방법:** [`data/showcase/`](../data/showcase)에 짧은 YAML 파일 하나를 추가하는 PR을 보내 주세요. 제품이 여러 개라면 제품마다 PR을 하나씩 열어 주세요.
- 모든 항목은 메인테이너가 검토합니다. 유료 노출은 없습니다.

[**도구 등록하기(영어 안내) →**](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [쇼케이스 둘러보기](https://indieperks.dev/showcase/)

## ⚙️ 최신 상태를 유지하는 방법

수십 개의 가격 페이지를 매주 손으로 다시 확인할 수는 없습니다. 지루한 일은 봇이, 판단은 사람이 합니다.

```mermaid
flowchart LR
    A["⏰ 매일 예약 실행<br/>GitHub Actions"] --> B["모든 공식<br/>페이지 가져오기"]
    B --> C{"지난 스냅샷과<br/>달라졌나?"}
    C -- 아니오 --> D["✓ 할 일 없음"]
    C -- 예 --> E["🤖 LLM이 데이터<br/>수정안 작성"]
    E --> F{"근거 인용문이<br/>페이지에 있나?"}
    F -- 아니오 --> G["초안 폐기,<br/>원문 차이만 표시"]
    F -- 예 --> H["수정 적용"]
    G --> I["📬 Pull request"]
    H --> I
    I --> J["👀 사람이 검토<br/>후 병합"]
    J --> K["🚀 사이트 재배포"]
```

| 작업 | 주기 | 하는 일 |
|---|---|---|
| [**일일 감시**](../.github/workflows/watch.yml) | 매일 | 각 공식 페이지의 텍스트를 [`snapshots/`](../snapshots)에 저장합니다. 내용이 바뀌면 LLM이 YAML 수정안을 만들고, **근거로 삼은 문장을 그대로 인용해야 합니다**. 인용문을 페이지에서 찾을 수 없으면 초안은 폐기됩니다. 어느 경우든 PR이 열리며, 사람의 검토 없이는 병합되지 않습니다. |
| [**주간 레이더**](../.github/workflows/radar.yml) | 매주 월요일 | Hacker News와 비슷한 목록의 커밋 기록에서 새 프로그램을 찾고, 60일 동안 확인되지 않은 항목을 모아 이슈를 엽니다. |
| [**CI**](../.github/workflows/ci.yml) | PR마다 | 모든 YAML 파일을 스키마로 검증하고 사이트를 빌드합니다. |

<a id="contributing"></a>
## 🤝 기여하기

오래된 정보, 잘못된 내용, 빠진 항목을 발견하셨나요? 코드를 작성할 필요는 없습니다.

1. **가장 쉬운 방법**: 공식 링크와 관련 문장을 첨부해 [이슈를 열어 주세요](https://github.com/CatKingAC/indieperks/issues/new/choose).
2. **직접 수정**: 각 항목은 [`data/offers/`](../data/offers)에 있는 YAML 파일 하나입니다. 기존 파일을 복사해 수정하고 PR을 보내 주세요. 형식은 CI가 검사합니다.
3. **인디 개발자를 위한 도구를 만드셨나요?** PR로 [커뮤니티 쇼케이스](https://indieperks.dev/showcase/)에 추가해 주세요. 무료 플랜이나 인디 개발자 할인이 있어야 합니다.

> [!IMPORTANT]
> **규칙은 하나: 공식 출처만 인정합니다.** 블로그, Reddit, 기억, AI 답변은 인정되지 않습니다. 제공사 자체 페이지를 링크하고 인용해 주세요.

<details>
<summary><b>데이터 파일 예시</b></summary>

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

전체 스키마는 [`scripts/lib.mjs`](../scripts/lib.mjs)에 있습니다. 데이터는 영어가 기준이며, 중국어 번역은 `zh` 필드에 들어갑니다.
</details>

## 🛠️ 로컬에서 실행하기

```bash
git clone https://github.com/CatKingAC/indieperks && cd indieperks
npm install
npm run validate     # 데이터 검사
npm run build        # dist/에 사이트 생성
npx serve dist       # http://localhost:3000 에서 미리보기
```

프레임워크도, 데이터베이스도 없습니다. 수백 줄짜리 Node 스크립트가 YAML을 정적 HTML로 바꿉니다. 프로젝트 전체가 무료 티어(GitHub Actions + Cloudflare Workers)로 돌아간다는 점도 이 프로젝트답습니다.

<details>
<summary><b>프로젝트 구조</b></summary>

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
<summary><b>메인테이너 설정</b></summary>

**배포 (Cloudflare Workers)**
1. Cloudflare 대시보드 → Workers & Pages → Create → Import a repository → 이 저장소 선택.
2. 빌드 명령 `npm run build`, 배포 명령 `npx wrangler deploy`.
3. Worker → Settings → Domains & Routes → `indieperks.dev` 추가.
4. 선택: 시크릿 `DEVTO_API_KEY`를 추가하면 `devto: true`로 표시된 노트를 dev.to에 게시합니다.

**GitHub**
- Settings → Actions → General → *Allow GitHub Actions to create and approve pull requests* 활성화.
- Settings → Secrets and variables → Actions:
  - 시크릿 `ANTHROPIC_API_KEY`: Claude 사용 (기본 모델 `claude-opus-5-5`, 변수 `LLM_MODEL`로 변경 가능). 또는 대신:
  - 시크릿 `LLM_API_KEY`: OpenAI 호환 API 키 (Gemini와 Groq 모두 무료 티어 제공)
  - 변수 `LLM_MODEL`: 모델 이름
  - 변수 `LLM_BASE_URL`: 선택 사항, 기본값은 Gemini의 OpenAI 호환 엔드포인트
- LLM 키가 없어도 동작합니다. 이 경우 PR에는 원문 차이만 표시되고 사람이 데이터를 수정합니다.
</details>

## ⚠️ 면책 조항

IndiePerks는 공식 페이지의 공개 정보를 정리한 것입니다. 프로그램은 자주 바뀌므로 신청 전에 반드시 공식 페이지에서 확인하세요. 후원이 있다면 명확히 표시하며, 데이터나 정렬 순서에는 영향을 주지 않습니다.

## 📄 라이선스

- **코드**: [MIT](../LICENSE)
- **데이터와 노트** (`data/`, `content/`): [CC BY 4.0](../data/LICENSE). 자유롭게 사용하되 **IndiePerks**와 링크를 표기해 주세요.

<div align="center">

---

[@CatKingAC](https://x.com/CatKingAC)와 [기여자들](https://github.com/CatKingAC/indieperks/graphs/contributors)이 만듭니다.
오후 한나절을 아꼈다면 ⭐ 하나가 다른 인디 개발자에게 이 프로젝트를 알리는 데 도움이 됩니다.

[![Star History Chart](https://api.star-history.com/svg?repos=CatKingAC/indieperks&type=Date&theme=dark)](https://star-history.com/#CatKingAC/indieperks&Date)

</div>
