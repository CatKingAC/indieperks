<div align="center">

<a href="https://indieperks.dev"><img src="../.github/assets/logo.svg" alt="IndiePerks" width="560"></a>

### Todos los créditos cloud, programas para startups y planes gratuitos que un desarrollador indie puede conseguir de verdad, verificados cada día contra la página oficial.

[English](../README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Español** · [Français](README.fr.md) · [Deutsch](README.de.md)

[![Website](https://img.shields.io/badge/website-indieperks.dev-3ef0a0?style=flat-square&labelColor=0a0b0d)](https://indieperks.dev)
[![Daily watch](https://img.shields.io/github/actions/workflow/status/CatKingAC/indieperks/watch.yml?label=daily%20watch&style=flat-square&labelColor=0a0b0d)](https://github.com/CatKingAC/indieperks/actions/workflows/watch.yml)
[![Offers](https://img.shields.io/badge/offers-46-5cc8ff?style=flat-square&labelColor=0a0b0d)](../data/offers)
[![Code: MIT](https://img.shields.io/badge/code-MIT-8a93a1?style=flat-square&labelColor=0a0b0d)](../LICENSE)
[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-8a93a1?style=flat-square&labelColor=0a0b0d)](../data/LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-3ef0a0?style=flat-square&labelColor=0a0b0d)](#contributing)

[**Ver el sitio →**](https://indieperks.dev) &nbsp;·&nbsp; [Añade tu herramienta](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [Cambios recientes](https://indieperks.dev/changes/) &nbsp;·&nbsp; [RSS](https://indieperks.dev/changes.xml) &nbsp;·&nbsp; [JSON API](https://indieperks.dev/data.json) &nbsp;·&nbsp; [Reportar un cambio](https://github.com/CatKingAC/indieperks/issues/new/choose)

</div>

> [!NOTE]
> Esta es una traducción. La versión de referencia es la [versión en inglés](../README.md).

---

## 🤔 ¿Por qué otra lista más?

Ya existen buenas listas de planes gratuitos. El problema es que **esta información queda desactualizada en semanas**, y casi nunca te dicen lo que de verdad le importa a un desarrollador en solitario. IndiePerks responde cuatro preguntas para cada entrada:

| | Pregunta | Por qué importa |
|:-:|---|---|
| 🙋 | **¿Puedo solicitarlo por mi cuenta?** | Muchos programas de "hasta 100 000 $" exigen la recomendación de un fondo o aceleradora. Marcamos los que puede conseguir alguien que se autofinancia. |
| 💸 | **¿Qué pasa si me paso del límite?** | Las peticiones fallan, el proyecto se pausa o empieza a correr la factura. Eso importa más que el tamaño de la cuota. |
| 📅 | **¿Cuándo se verificó por última vez?** | Cada entrada muestra la fecha en que alguien leyó la página oficial. Lo que tenga más de 60 días se marca. |
| 🔄 | **¿Qué ha cambiado hace poco?** | Cada entrada tiene su historial de cambios, y todo el sitio tiene un feed RSS de cambios de política. |

## ✨ Qué incluye

- **Créditos para startups**: Cloudflare, Google Cloud, AWS Activate, Microsoft, Vercel, Render, Fly.io, Neon, MongoDB, PostHog, Sentry, GitHub, Stripe Atlas, OpenAI, Anthropic y más.
- **Planes gratuitos a largo plazo**: Workers, R2, D1, Vercel Hobby, Netlify, Neon, Supabase, Turso, Firebase, Gemini API, Groq, OpenRouter y más.
- **Letra pequeña**: restricciones de uso comercial, recuperación por inactividad, si piden tarjeta, reglas de caducidad.
- **Cierres**: programas pausados o cancelados, para que no pierdas una tarde solicitándolos.

## 📣 ¿Has creado algo para desarrolladores indie? Publícalo aquí

El [showcase de la comunidad](https://indieperks.dev/showcase/) reúne herramientas que desarrolladores indie han creado para otros desarrolladores indie. Si has hecho una, puedes añadirla tú mismo, gratis.

- **Quién puede participar:** creadores de un producto ya disponible que ayude a desarrolladores indie a crear, lanzar, vender o gestionar el suyo. Debe tener un plan gratuito o un descuento para desarrolladores indie.
- **Cómo:** abre un PR que añada un breve archivo YAML en [`data/showcase/`](../data/showcase). Si tienes varios productos, abre un PR para cada uno.
- Un mantenedor revisa cada entrada. No hay espacios de pago.

[**Añade tu herramienta (guía en inglés) →**](../CONTRIBUTING.md#community-showcase) &nbsp;·&nbsp; [Ver el showcase](https://indieperks.dev/showcase/)

## ⚙️ Cómo se mantiene al día

Nadie puede revisar a mano docenas de páginas de precios cada semana. Así que un bot hace la parte aburrida y las personas deciden.

```mermaid
flowchart LR
    A["⏰ Cron diario<br/>GitHub Actions"] --> B["Descargar cada<br/>página oficial"]
    B --> C{"¿Cambió el texto<br/>desde la última captura?"}
    C -- no --> D["✓ Nada que hacer"]
    C -- sí --> E["🤖 Un LLM redacta<br/>la actualización"]
    E --> F{"¿La cita de prueba<br/>está en la página?"}
    F -- no --> G["Descartar borrador,<br/>mostrar el diff"]
    F -- sí --> H["Aplicar cambio"]
    G --> I["📬 Pull request"]
    H --> I
    I --> J["👀 Revisión humana<br/>y merge"]
    J --> K["🚀 El sitio se redespliega"]
```

| Tarea | Cuándo | Qué hace |
|---|---|---|
| [**Vigilancia diaria**](../.github/workflows/watch.yml) | cada día | Guarda el texto de cada página oficial en [`snapshots/`](../snapshots). Si cambia, un LLM redacta la actualización del YAML **y debe citar literalmente la frase en la que se basa**. Si la cita no aparece en la página, el borrador se descarta. En ambos casos se abre un pull request, y nada se fusiona sin revisión humana. |
| [**Radar semanal**](../.github/workflows/radar.yml) | los lunes | Busca programas nuevos en Hacker News y en el historial de commits de listas similares, enumera las entradas sin verificar en 60 días y abre un issue. |
| [**CI**](../.github/workflows/ci.yml) | cada PR | Valida cada archivo YAML con el esquema y construye el sitio. |

<a id="contributing"></a>
## 🤝 Contribuir

¿Has encontrado algo desactualizado, incorrecto o que falta? No hace falta programar.

1. **Lo más fácil**: [abre un issue](https://github.com/CatKingAC/indieperks/issues/new/choose) con el enlace oficial y la cita correspondiente.
2. **Editar directamente**: cada oferta es un archivo YAML en [`data/offers/`](../data/offers). Copia uno existente, edítalo y abre un PR. El CI comprueba el formato por ti.
3. **¿Has creado una herramienta para desarrolladores indie?** Añádela al [showcase de la comunidad](https://indieperks.dev/showcase/) con un PR. Debe tener un plan gratuito o un descuento para desarrolladores indie.

> [!IMPORTANT]
> **Una sola regla: solo fuentes oficiales.** Blogs, hilos de Reddit, la memoria o respuestas de IA no cuentan. Enlaza la página del propio proveedor y cítala.

<details>
<summary><b>Cómo es un archivo de datos</b></summary>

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

El esquema completo está en [`scripts/lib.mjs`](../scripts/lib.mjs). Los datos de referencia están en inglés; la traducción al chino va en el campo `zh`.
</details>

## 🛠️ Ejecutarlo en local

```bash
git clone https://github.com/CatKingAC/indieperks && cd indieperks
npm install
npm run validate     # comprobar los datos
npm run build        # generar el sitio en dist/
npx serve dist       # vista previa en http://localhost:3000
```

Sin framework ni base de datos: un script de Node de unos cientos de líneas convierte YAML en HTML estático. Todo funciona sobre planes gratuitos (GitHub Actions + Cloudflare Workers), cosa que parece apropiada.

<details>
<summary><b>Estructura del proyecto</b></summary>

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
<summary><b>Configuración para mantenedores</b></summary>

**Despliegue (Cloudflare Workers)**
1. Panel de Cloudflare → Workers & Pages → Create → Import a repository → elige este repositorio.
2. Comando de build `npm run build`, comando de despliegue `npx wrangler deploy`.
3. Worker → Settings → Domains & Routes → añade `indieperks.dev`.
4. Opcional: añade el secreto `DEVTO_API_KEY` para publicar en dev.to las notas marcadas con `devto: true`.

**GitHub**
- Settings → Actions → General → activa *Allow GitHub Actions to create and approve pull requests*.
- Settings → Secrets and variables → Actions:
  - secreto `ANTHROPIC_API_KEY`: usa Claude (modelo por defecto `claude-opus-5-5`; cámbialo con la variable `LLM_MODEL`). O en su lugar:
  - secreto `LLM_API_KEY`: cualquier API compatible con OpenAI (Gemini y Groq tienen plan gratuito)
  - variable `LLM_MODEL`: nombre del modelo
  - variable `LLM_BASE_URL`: opcional; por defecto, el endpoint compatible con OpenAI de Gemini
- Sin clave de LLM todo sigue funcionando; el PR solo muestra el diff para que una persona aplique el cambio.
</details>

## ⚠️ Aviso

IndiePerks resume información pública de páginas oficiales. Los programas cambian a menudo, así que confirma siempre en la página oficial antes de solicitar. Los patrocinios, si los hay, se indicarán claramente y nunca afectarán a los datos ni al orden.

## 📄 Licencia

- **Código**: [MIT](../LICENSE)
- **Datos y notas** (`data/`, `content/`): [CC BY 4.0](../data/LICENSE). Úsalos donde quieras; solo cita a **IndiePerks** con un enlace.

<div align="center">

---

Hecho por [@CatKingAC](https://x.com/CatKingAC) y [colaboradores](https://github.com/CatKingAC/indieperks/graphs/contributors).
Si te ha ahorrado una tarde, una ⭐ ayuda a que otros desarrolladores indie lo encuentren.

[![Star History Chart](https://api.star-history.com/svg?repos=CatKingAC/indieperks&type=Date&theme=dark)](https://star-history.com/#CatKingAC/indieperks&Date)

</div>
