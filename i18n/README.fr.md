<div align="center">

<a href="https://indieperks.dev"><img src="../.github/assets/logo.svg" alt="IndiePerks" width="560"></a>

### Tous les crédits cloud, programmes startup et offres gratuites qu'un développeur indépendant peut vraiment obtenir, vérifiés chaque jour sur la page officielle.

[English](../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · **Français** · [Deutsch](README.de.md)

[![Website](https://img.shields.io/badge/website-indieperks.dev-3ef0a0?style=flat-square&labelColor=0a0b0d)](https://indieperks.dev)
[![Daily watch](https://img.shields.io/github/actions/workflow/status/CatKingAC/indieperks/watch.yml?label=daily%20watch&style=flat-square&labelColor=0a0b0d)](https://github.com/CatKingAC/indieperks/actions/workflows/watch.yml)
[![Offers](https://img.shields.io/badge/offers-46-5cc8ff?style=flat-square&labelColor=0a0b0d)](../data/offers)
[![Code: MIT](https://img.shields.io/badge/code-MIT-8a93a1?style=flat-square&labelColor=0a0b0d)](../LICENSE)
[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-8a93a1?style=flat-square&labelColor=0a0b0d)](../data/LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-3ef0a0?style=flat-square&labelColor=0a0b0d)](#contributing)

[**Voir le site →**](https://indieperks.dev) &nbsp;·&nbsp; [Ajouter votre outil](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [Changements récents](https://indieperks.dev/changes/) &nbsp;·&nbsp; [RSS](https://indieperks.dev/changes.xml) &nbsp;·&nbsp; [JSON API](https://indieperks.dev/data.json) &nbsp;·&nbsp; [Signaler un changement](https://github.com/CatKingAC/indieperks/issues/new/choose)

</div>

> [!NOTE]
> Ceci est une traduction. La version de référence est la [version anglaise](../README.md).

---

## 🤔 Pourquoi encore une liste ?

Il existe déjà d'excellentes listes d'offres gratuites. Le problème, c'est que **ce genre d'information est périmé en quelques semaines**, et que ces listes disent rarement ce qui compte vraiment pour un développeur solo. IndiePerks répond à quatre questions pour chaque entrée :

| | Question | Pourquoi c'est important |
|:-:|---|---|
| 🙋 | **Puis-je postuler seul ?** | Beaucoup de programmes « jusqu'à 100 000 $ » exigent une recommandation d'un fonds ou d'un accélérateur. Nous indiquons ceux qu'un projet autofinancé peut obtenir. |
| 💸 | **Que se passe-t-il si je dépasse ?** | Les requêtes échouent, le projet est suspendu ou la facture commence à tourner. C'est plus important que la taille du quota. |
| 📅 | **Quand a-t-elle été vérifiée ?** | Chaque entrée affiche la date à laquelle quelqu'un a lu la page officielle. Au-delà de 60 jours, elle est signalée. |
| 🔄 | **Qu'est-ce qui a changé récemment ?** | Chaque entrée a son historique, et tout le site dispose d'un flux RSS des changements de politique. |

## ✨ Ce qu'on y trouve

- **Crédits startup** : Cloudflare, Google Cloud, AWS Activate, Microsoft, Vercel, Render, Fly.io, Neon, MongoDB, PostHog, Sentry, GitHub, Stripe Atlas, OpenAI, Anthropic, etc.
- **Offres gratuites durables** : Workers, R2, D1, Vercel Hobby, Netlify, Neon, Supabase, Turso, Firebase, Gemini API, Groq, OpenRouter, etc.
- **Pièges** : restrictions d'usage commercial, récupération des ressources inactives, carte bancaire obligatoire, règles d'expiration.
- **Fermetures** : programmes suspendus ou arrêtés, pour ne pas perdre un après-midi à postuler.

## 📣 Vous avez créé un outil pour les développeurs indépendants ? Présentez-le ici

La [vitrine de la communauté](https://indieperks.dev/showcase/) présente des outils créés par des développeurs indépendants pour d'autres développeurs indépendants. Si vous en avez créé un, vous pouvez l'ajouter vous-même, gratuitement.

- **Qui peut participer :** les créateurs d'un produit déjà en ligne qui aide les développeurs indépendants à créer, lancer, vendre ou gérer le leur. Il doit avoir une offre gratuite ou une réduction pour les développeurs indépendants.
- **Comment :** ouvrez une PR qui ajoute un court fichier YAML dans [`data/showcase/`](../data/showcase). Pour plusieurs produits, ouvrez une PR par produit.
- Un mainteneur examine chaque entrée. Il n'y a pas d'emplacements payants.

[**Ajouter votre outil (guide en anglais) →**](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [Voir la vitrine](https://indieperks.dev/showcase/)

## ⚙️ Comment les données restent à jour

Personne ne peut revérifier à la main des dizaines de pages de tarifs chaque semaine. Un bot fait donc la partie ennuyeuse, et des humains tranchent.

```mermaid
flowchart LR
    A["⏰ Cron quotidien<br/>GitHub Actions"] --> B["Récupérer chaque<br/>page officielle"]
    B --> C{"Texte modifié depuis<br/>le dernier instantané ?"}
    C -- non --> D["✓ Rien à faire"]
    C -- oui --> E["🤖 Un LLM rédige<br/>la mise à jour"]
    E --> F{"Citation trouvée<br/>sur la page ?"}
    F -- non --> G["Brouillon rejeté,<br/>diff brut affiché"]
    F -- oui --> H["Appliquer la mise à jour"]
    G --> I["📬 Pull request"]
    H --> I
    I --> J["👀 Relecture humaine<br/>et merge"]
    J --> K["🚀 Le site se redéploie"]
```

| Tâche | Quand | Ce qu'elle fait |
|---|---|---|
| [**Veille quotidienne**](../.github/workflows/watch.yml) | chaque jour | Enregistre le texte de chaque page officielle dans [`snapshots/`](../snapshots). Quand il change, un LLM rédige la mise à jour du YAML **et doit citer mot pour mot la phrase sur laquelle il s'appuie**. Si la citation est introuvable sur la page, le brouillon est rejeté. Dans tous les cas une pull request est ouverte, et rien n'est fusionné sans relecture humaine. |
| [**Radar hebdomadaire**](../.github/workflows/radar.yml) | le lundi | Cherche de nouveaux programmes sur Hacker News et dans l'historique des commits de listes similaires, liste les entrées non vérifiées depuis 60 jours et ouvre une issue. |
| [**CI**](../.github/workflows/ci.yml) | chaque PR | Valide chaque fichier YAML avec le schéma et construit le site. |

<a id="contributing"></a>
## 🤝 Contribuer

Vous avez trouvé une info périmée, fausse ou manquante ? Pas besoin de coder.

1. **Le plus simple** : [ouvrez une issue](https://github.com/CatKingAC/indieperks/issues/new/choose) avec le lien officiel et la citation pertinente.
2. **Modifier directement** : chaque offre est un fichier YAML dans [`data/offers/`](../data/offers). Copiez-en un, modifiez-le et ouvrez une PR. La CI vérifie le format pour vous.
3. **Vous avez créé un outil pour les développeurs indépendants ?** Ajoutez-le à la [vitrine de la communauté](https://indieperks.dev/showcase/) avec une PR. Il doit avoir une offre gratuite ou une réduction pour les développeurs indépendants.

> [!IMPORTANT]
> **Une seule règle : uniquement des sources officielles.** Articles de blog, fils Reddit, souvenirs et réponses d'IA ne comptent pas. Liez la page du fournisseur et citez-la.

<details>
<summary><b>À quoi ressemble un fichier de données</b></summary>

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

Le schéma complet se trouve dans [`scripts/lib.mjs`](../scripts/lib.mjs). Les données de référence sont en anglais ; la traduction chinoise va dans le champ `zh`.
</details>

## 🛠️ Lancer en local

```bash
git clone https://github.com/CatKingAC/indieperks && cd indieperks
npm install
npm run validate     # vérifier les données
npm run build        # générer le site dans dist/
npx serve dist       # aperçu sur http://localhost:3000
```

Ni framework ni base de données : un script Node de quelques centaines de lignes transforme le YAML en HTML statique. L'ensemble tourne sur des offres gratuites (GitHub Actions + Cloudflare Workers), ce qui semble approprié.

<details>
<summary><b>Organisation du projet</b></summary>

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
<summary><b>Configuration pour les mainteneurs</b></summary>

**Déploiement (Cloudflare Workers)**
1. Tableau de bord Cloudflare → Workers & Pages → Create → Import a repository → choisissez ce dépôt.
2. Commande de build `npm run build`, commande de déploiement `npx wrangler deploy`.
3. Worker → Settings → Domains & Routes → ajoutez `indieperks.dev`.
4. Facultatif : ajoutez le secret `DEVTO_API_KEY` pour publier sur dev.to les notes marquées `devto: true`.

**GitHub**
- Settings → Actions → General → activez *Allow GitHub Actions to create and approve pull requests*.
- Settings → Secrets and variables → Actions :
  - secret `ANTHROPIC_API_KEY` : utilise Claude (modèle par défaut `claude-opus-5-5`, modifiable via la variable `LLM_MODEL`). Ou à la place :
  - secret `LLM_API_KEY` : n'importe quelle API compatible OpenAI (Gemini et Groq ont une offre gratuite)
  - variable `LLM_MODEL` : le nom du modèle
  - variable `LLM_BASE_URL` : facultative, par défaut l'endpoint compatible OpenAI de Gemini
- Sans clé LLM, tout fonctionne quand même ; la PR affiche simplement le diff et un humain applique le changement.
</details>

## ⚠️ Avertissement

IndiePerks résume des informations publiques issues de pages officielles. Les programmes changent souvent : vérifiez toujours sur la page officielle avant de postuler. Les éventuels sponsors seront clairement indiqués et n'influencent jamais les données ni l'ordre.

## 📄 Licence

- **Code** : [MIT](../LICENSE)
- **Données et notes** (`data/`, `content/`) : [CC BY 4.0](../data/LICENSE). Utilisez-les librement en créditant **IndiePerks** avec un lien.

<div align="center">

---

Créé par [@CatKingAC](https://x.com/CatKingAC) et [les contributeurs](https://github.com/CatKingAC/indieperks/graphs/contributors).
Si ça vous a fait gagner un après-midi, une ⭐ aide d'autres développeurs indépendants à le trouver.

[![Star History Chart](https://api.star-history.com/svg?repos=CatKingAC/indieperks&type=Date&theme=dark)](https://star-history.com/#CatKingAC/indieperks&Date)

</div>
