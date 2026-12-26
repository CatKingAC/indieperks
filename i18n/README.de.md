<div align="center">

<a href="https://indieperks.dev"><img src="../.github/assets/logo.svg" alt="IndiePerks" width="560"></a>

### Alle Cloud-Credits, Startup-Programme und Free Tiers, die Indie-Entwickler wirklich bekommen können – täglich mit der offiziellen Seite abgeglichen.

[English](../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · **Deutsch**

[![Website](https://img.shields.io/badge/website-indieperks.dev-3ef0a0?style=flat-square&labelColor=0a0b0d)](https://indieperks.dev)
[![Daily watch](https://img.shields.io/github/actions/workflow/status/CatKingAC/indieperks/watch.yml?label=daily%20watch&style=flat-square&labelColor=0a0b0d)](https://github.com/CatKingAC/indieperks/actions/workflows/watch.yml)
[![Offers](https://img.shields.io/badge/offers-46-5cc8ff?style=flat-square&labelColor=0a0b0d)](../data/offers)
[![Code: MIT](https://img.shields.io/badge/code-MIT-8a93a1?style=flat-square&labelColor=0a0b0d)](../LICENSE)
[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-8a93a1?style=flat-square&labelColor=0a0b0d)](../data/LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-3ef0a0?style=flat-square&labelColor=0a0b0d)](#contributing)

[**Zur Website →**](https://indieperks.dev) &nbsp;·&nbsp; [Tool eintragen](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [Letzte Änderungen](https://indieperks.dev/changes/) &nbsp;·&nbsp; [RSS](https://indieperks.dev/changes.xml) &nbsp;·&nbsp; [JSON API](https://indieperks.dev/data.json) &nbsp;·&nbsp; [Änderung melden](https://github.com/CatKingAC/indieperks/issues/new/choose)

</div>

> [!NOTE]
> Dies ist eine Übersetzung. Maßgeblich ist die [englische Version](../README.md).

---

## 🤔 Warum noch eine Liste?

Es gibt bereits gute Listen mit Free Tiers. Das Problem: **Solche Informationen veralten innerhalb weniger Wochen**, und die Listen verraten selten, was für Solo-Entwickler wirklich zählt. IndiePerks beantwortet für jeden Eintrag vier Fragen:

| | Frage | Warum das wichtig ist |
|:-:|---|---|
| 🙋 | **Kann ich mich selbst bewerben?** | Viele „bis zu 100.000 $“-Programme verlangen eine Empfehlung durch einen VC oder Accelerator. Wir markieren, was auch Bootstrapper bekommen. |
| 💸 | **Was passiert, wenn ich das Limit überschreite?** | Anfragen schlagen fehl, das Projekt wird pausiert oder die Rechnung beginnt zu laufen. Das zählt mehr als die Größe des Kontingents. |
| 📅 | **Wann wurde das zuletzt geprüft?** | Jeder Eintrag zeigt das Datum, an dem jemand die offizielle Seite gelesen hat. Alles, was älter als 60 Tage ist, wird markiert. |
| 🔄 | **Was hat sich zuletzt geändert?** | Jeder Eintrag hat ein Änderungsprotokoll, und die ganze Website hat einen RSS-Feed für Richtlinienänderungen. |

## ✨ Was drin ist

- **Startup-Credits**: Cloudflare, Google Cloud, AWS Activate, Microsoft, Vercel, Render, Fly.io, Neon, MongoDB, PostHog, Sentry, GitHub, Stripe Atlas, OpenAI, Anthropic und mehr.
- **Dauerhafte Free Tiers**: Workers, R2, D1, Vercel Hobby, Netlify, Neon, Supabase, Turso, Firebase, Gemini API, Groq, OpenRouter und mehr.
- **Fallstricke**: Einschränkungen für kommerzielle Nutzung, Rückforderung bei Inaktivität, Kreditkartenpflicht, Ablaufregeln.
- **Eingestellt**: pausierte oder beendete Programme, damit du keinen Nachmittag mit einer Bewerbung verschwendest.

## 📣 Du hast etwas für Indie-Entwickler gebaut? Stell es hier vor

Der [Community-Showcase](https://indieperks.dev/showcase/) zeigt Tools, die Indie-Entwickler für andere Indie-Entwickler gebaut haben. Wenn du eins gebaut hast, kannst du es selbst und kostenlos eintragen.

- **Wer mitmachen kann:** alle, die ein bereits nutzbares Produkt gebaut haben, das Indie-Entwicklern beim Entwickeln, Launchen, Verkaufen oder Betreiben hilft. Es braucht einen kostenlosen Tarif oder einen Rabatt für Indie-Entwickler.
- **So geht's:** Öffne einen PR, der eine kurze YAML-Datei in [`data/showcase/`](../data/showcase) hinzufügt. Bei mehreren Produkten bitte einen PR pro Produkt.
- Ein Maintainer prüft jeden Eintrag. Bezahlte Platzierungen gibt es nicht.

[**Tool eintragen (Anleitung auf Englisch) →**](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [Showcase ansehen](https://indieperks.dev/showcase/)

## ⚙️ Wie die Daten aktuell bleiben

Niemand kann jede Woche Dutzende Preisseiten von Hand prüfen. Also erledigt ein Bot die langweilige Arbeit, und Menschen entscheiden.

```mermaid
flowchart LR
    A["⏰ Täglicher Cron<br/>GitHub Actions"] --> B["Jede offizielle<br/>Seite abrufen"]
    B --> C{"Text seit letztem<br/>Snapshot geändert?"}
    C -- nein --> D["✓ Nichts zu tun"]
    C -- ja --> E["🤖 LLM entwirft<br/>das Update"]
    E --> F{"Beleg-Zitat auf<br/>der Seite gefunden?"}
    F -- nein --> G["Entwurf verwerfen,<br/>Roh-Diff zeigen"]
    F -- ja --> H["Update anwenden"]
    G --> I["📬 Pull request"]
    H --> I
    I --> J["👀 Menschliche Prüfung<br/>und Merge"]
    J --> K["🚀 Website wird neu deployt"]
```

| Job | Wann | Was er tut |
|---|---|---|
| [**Tägliche Überwachung**](../.github/workflows/watch.yml) | täglich | Speichert den Text jeder offiziellen Seite in [`snapshots/`](../snapshots). Ändert er sich, entwirft ein LLM das YAML-Update **und muss den Satz, auf den es sich stützt, wörtlich zitieren**. Findet sich das Zitat nicht auf der Seite, wird der Entwurf verworfen. In beiden Fällen wird ein Pull Request geöffnet, und nichts wird ohne menschliche Prüfung gemergt. |
| [**Wöchentliches Radar**](../.github/workflows/radar.yml) | montags | Sucht auf Hacker News und in der Commit-Historie ähnlicher Listen nach neuen Programmen, listet Einträge auf, die seit 60 Tagen nicht geprüft wurden, und öffnet ein Issue. |
| [**CI**](../.github/workflows/ci.yml) | jeder PR | Prüft jede YAML-Datei gegen das Schema und baut die Website. |

<a id="contributing"></a>
## 🤝 Mitmachen

Etwas Veraltetes, Falsches oder Fehlendes gefunden? Du musst keinen Code schreiben.

1. **Am einfachsten**: [Öffne ein Issue](https://github.com/CatKingAC/indieperks/issues/new/choose) mit dem offiziellen Link und dem passenden Zitat.
2. **Direkt bearbeiten**: Jedes Angebot ist eine YAML-Datei in [`data/offers/`](../data/offers). Kopiere eine bestehende, bearbeite sie und öffne einen PR. Die CI prüft das Format für dich.
3. **Du hast ein Tool für Indie-Entwickler gebaut?** Trag es per PR in den [Community-Showcase](https://indieperks.dev/showcase/) ein. Es braucht einen kostenlosen Tarif oder einen Rabatt für Indie-Entwickler.

> [!IMPORTANT]
> **Eine Regel: nur offizielle Quellen.** Blogartikel, Reddit-Threads, Erinnerungen und KI-Antworten zählen nicht. Verlinke die Seite des Anbieters selbst und zitiere sie.

<details>
<summary><b>So sieht eine Datendatei aus</b></summary>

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

Das vollständige Schema steht in [`scripts/lib.mjs`](../scripts/lib.mjs). Maßgeblich sind die englischen Daten; die chinesische Übersetzung steht im Feld `zh`.
</details>

## 🛠️ Lokal ausführen

```bash
git clone https://github.com/CatKingAC/indieperks && cd indieperks
npm install
npm run validate     # Daten prüfen
npm run build        # Website nach dist/ generieren
npx serve dist       # Vorschau unter http://localhost:3000
```

Kein Framework, keine Datenbank: Ein Node-Skript mit ein paar hundert Zeilen macht aus YAML statisches HTML. Das Ganze läuft auf Free Tiers (GitHub Actions + Cloudflare Workers), was irgendwie passt.

<details>
<summary><b>Projektstruktur</b></summary>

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
<summary><b>Einrichtung für Maintainer</b></summary>

**Deployment (Cloudflare Workers)**
1. Cloudflare-Dashboard → Workers & Pages → Create → Import a repository → dieses Repository wählen.
2. Build-Befehl `npm run build`, Deploy-Befehl `npx wrangler deploy`.
3. Worker → Settings → Domains & Routes → `indieperks.dev` hinzufügen.
4. Optional: Secret `DEVTO_API_KEY` hinzufügen, um mit `devto: true` markierte Notizen auf dev.to zu veröffentlichen.

**GitHub**
- Settings → Actions → General → *Allow GitHub Actions to create and approve pull requests* aktivieren.
- Settings → Secrets and variables → Actions:
  - Secret `ANTHROPIC_API_KEY`: nutzt Claude (Standardmodell `claude-opus-5-5`, änderbar über die Variable `LLM_MODEL`). Oder stattdessen:
  - Secret `LLM_API_KEY`: beliebige OpenAI-kompatible API (Gemini und Groq haben Free Tiers)
  - Variable `LLM_MODEL`: Modellname
  - Variable `LLM_BASE_URL`: optional, Standard ist Geminis OpenAI-kompatibler Endpunkt
- Ohne LLM-Schlüssel läuft trotzdem alles; der PR zeigt dann nur den Roh-Diff, und ein Mensch übernimmt die Änderung.
</details>

## ⚠️ Haftungsausschluss

IndiePerks fasst öffentliche Informationen von offiziellen Seiten zusammen. Programme ändern sich oft, also prüfe vor einer Bewerbung immer die offizielle Seite. Sponsoring wird, falls vorhanden, klar gekennzeichnet und beeinflusst nie die Daten oder die Reihenfolge.

## 📄 Lizenz

- **Code**: [MIT](../LICENSE)
- **Daten und Notizen** (`data/`, `content/`): [CC BY 4.0](../data/LICENSE). Überall nutzbar, nenne einfach **IndiePerks** mit Link.

<div align="center">

---

Gemacht von [@CatKingAC](https://x.com/CatKingAC) und [Mitwirkenden](https://github.com/CatKingAC/indieperks/graphs/contributors).
Wenn dir das einen Nachmittag gespart hat, hilft ein ⭐ anderen Indie-Entwicklern, es zu finden.

[![Star History Chart](https://api.star-history.com/svg?repos=CatKingAC/indieperks&type=Date&theme=dark)](https://star-history.com/#CatKingAC/indieperks&Date)

</div>
