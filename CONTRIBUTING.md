# Contributing to IndiePerks

Thanks for helping. IndiePerks is only as good as its data, and most of the useful fixes come from people who just
applied for a program or hit a limit. You don't need to write code, and you don't need to know Git.

## Ways to contribute

| You want to… | Do this | Needs |
|---|---|---|
| Suggest a perk we're missing | [Suggest a new perk](https://github.com/CatKingAC/indieperks/issues/new?template=new-offer.yml) | GitHub account |
| Report an outdated, wrong or broken entry | [Report a change or mistake](https://github.com/CatKingAC/indieperks/issues/new?template=report-change.yml), or the button on any entry's page | GitHub account |
| Share what happened when you applied or used it | [Share your experience](https://github.com/CatKingAC/indieperks/issues/new?template=first-hand-note.yml) | GitHub account |
| Fix it yourself | Edit the YAML file and open a pull request (see below) | GitHub account, a fork |
| List a tool you built for indie developers | Add it to the [community showcase](#community-showcase) with a pull request | GitHub account, a fork |
| None of the above | Email [support@indieperks.dev](mailto:support@indieperks.dev) | Nothing |

Everything happens in public: issues and pull requests are visible to anyone, so don't paste account IDs, invoices or
anything private.

## The rules

1. **Data comes from official pages only.** Amounts, eligibility, limits and dates must come from the provider's own
   page. Link it and quote the sentence you relied on. Blog posts, Reddit threads, memory and AI answers don't count
   as a source for these fields.
2. **First-hand notes are your own experience.** The `notes` field is for things you did yourself ("approved in two
   days", "they asked for a company domain email"). Don't copy them from somewhere else, and don't generate them.
3. **Community reports are labeled as such.** The application guides collect common pitfalls from public posts
   (Reddit, Hacker News, forums). Each one links to the post it came from and is never presented as an official rule.
4. **No affiliate or referral links.** Link the official page, not a tracking URL.
5. **English first.** Repository content is in English. Chinese (`zh:`, `note_zh`, `text_zh`) is welcome but optional:
   a maintainer can add it.

## What we list

Only programs you can apply to yourself. Anything that needs a VC, accelerator or partner referral (or a priced
funding round) is left out, and `npm run validate` rejects `self_apply: false`.

- **Startup credits** you have to apply for (`kind: credits`).
- **Long-term free tiers**, not short trials (`kind: free-tier`).
- **Other help** (`kind: support`, "Programs & services"): accelerators, reduced app store fees, free legal templates and mentoring,
  business banking with no monthly fee. These have no usage limit, so leave out `over_limit`.
- **Incorporation** programs such as Stripe Atlas (`category: company`).
- **SaaS tool deals** (`kind: saas`, listed on `/saas/` and not on the home page): startup programs from SaaS vendors
  such as Notion, HubSpot or Intercom. The bar is stricter, and validation checks the last three points:
  - the vendor has an official startup program page (a reseller or perks marketplace doesn't count);
  - the deal lasts at least 6 months (`deal_months`) or has a stated dollar value (`max_usd`);
  - `url` and every source link to the vendor's own page with no query string, so no referral, partner or tracking links;
  - `deal` and `zh.deal` sum it up in a few words for the card ("93% off year 1", "12 months free"), and
    `over_limit` says what happens when the deal ends.

  A SaaS product's ordinary free plan is still out of scope.

We skip small SaaS products whose only perk is a free plan, coupons that expire within weeks, and anything that
requires paying first unless it's the standard way to get the perk (Stripe Atlas, for example).

## Editing a data file

Each entry is one YAML file in [`data/offers/`](data/offers), named after its `id`. The full schema, with every field
and allowed value, is in [`scripts/lib.mjs`](scripts/lib.mjs); the README has an annotated example.

1. Fork the repository and create a branch.
2. Copy a similar file (same `kind` and `category`) and edit it. Set `last_verified` to the day you read the official
   page.
3. If the rules changed, add an entry to `changes` with the date and a one-line note.
4. Only set `region_limit` when the official page says the offer isn't available somewhere. Leaving it out means the
   page states no regional restriction.
5. Check your work:

   ```bash
   npm install
   npm run validate   # schema check, the same one CI runs
   npm run build      # optional: generate the site into dist/
   ```

6. Open a pull request and fill in the template. CI runs `validate` and `build` as the required `check`; a maintainer
   reviews the source and merges.

## Community showcase

The [showcase](https://indieperks.dev/showcase/) lists tools that indie developers built to help other indie developers.
It is separate from the perks data and not verified by IndiePerks.

Some entries are submitted by their makers; others are added by the maintainer from the maker's public pages and
marked #curated (`curated: true`). Makers can claim, edit or remove their listing anytime (see
[Claim, edit or remove a listing](#claim-edit-or-remove-a-listing)).

**What gets in**

- It helps indie developers build, launch, sell or run a product (dev tools, analytics, payments, launch and
  marketing, design, admin). Consumer apps and general productivity tools don't qualify.
- It is live and usable today: no waitlists, no landing-page-only products.
- It has a free plan, or a clear discount for indie developers (`free_plan` or `indie_offer`; at least one is required).
- You are the maker and you open the pull request yourself (`maker` must be your GitHub handle; CI checks it). You can
  list several products, one pull request per product, so each is reviewed on its own (CI checks that too). Only the
  maker or a maintainer can change or remove an entry, and a showcase pull request changes nothing outside
  `data/showcase/`.
- The description is plain and accurate: what it does, no superlatives. No referral, affiliate or `utm_` links (CI
  rejects the common ones).

A maintainer reviews every entry and can decline anything that doesn't fit. Entries whose site goes down, or whose free
plan or discount disappears, are removed.

The daily watch opens every product page and repo, and compares the product page and the entry's `check` pages with the
day before. When a site stays down, a repo is archived or a page no longer matches the entry, a maintainer looks at it.

**Links**

- Links to showcase products, makers and repos carry `rel="ugc"` (user-generated content), as Google recommends for
  links that users submit. Don't submit an entry for the backlink.
- `editor_pick: true` is set by maintainers only, for tools a maintainer has used and vouches for. Those entries show
  `#editor-pick`, are listed first, and their product link is a normal followed link. CI flags a pull request from anyone else that sets
  the flag or changes or removes a picked entry, and a maintainer reviews every pull request.
- The showcase is free and there are no paid placements. If paid or sponsored placements are ever added, their links
  must use `rel="sponsored"`.

**How to submit**

Add one file, `data/showcase/<id>.yaml`, and open a pull request. For another product, open another pull request:

```yaml
id: my-tool                      # lowercase, digits and hyphens; must match the file name
name: My Tool                    # 40 characters at most
url: https://mytool.dev          # https only, no referral or tracking parameters
maker: your-github-handle        # must be the account opening the pull request
category: analytics              # build | launch | analytics | payments | design | ops
summary: Privacy-friendly analytics for small sites, one script tag   # one sentence, 140 characters at most
free_plan: Free up to 10K pageviews a month                          # what you get without paying
# indie_offer: 50% off for bootstrapped teams with under $10K MRR    # or a discount for indie developers
# open_source: true              # needs repo
# repo: https://github.com/you/my-tool
# editor_pick: maintainers only, don't set it
# curated: maintainers only, don't set it
# check: [https://mytool.dev/pricing]  # optional, 3 at most: pages with your free plan, compared daily, not shown
# summary_zh / free_plan_zh / indie_offer_zh: optional Simplified Chinese for /zh/
added: 2026-12-14                # the day you open the pull request
```

Run `npm run validate` before opening the pull request.

### Claim, edit or remove a listing

- **Your product is marked #curated and shows no maker handle**: open an issue or email
  [support@indieperks.dev](mailto:support@indieperks.dev). A maintainer adds your GitHub handle as `maker` (after
  checking you're behind the product), and from then on you can edit the file yourself, or we take the entry down if
  you'd rather not be listed.
- **The entry already shows your handle** (`maker`): edit or delete `data/showcase/<id>.yaml` in a pull request. When
  you edit a curated entry you can drop `curated: true`; it then shows as a normal community entry.
- To share a product, use its own page, `https://indieperks.dev/showcase/<id>/` (`/zh/showcase/<id>/` in Chinese):
  the link preview shows an image with the product's name, made at build time from the YAML file. `/showcase/#<id>`
  still lands on its card in the list. The showcase page has a "Listed on IndiePerks" badge
  (`/badge/listed-on-indieperks.svg`) with Markdown and HTML snippets that link to the product's page.

**Curated entries (maintainers)**: `curated: true`, written only from the maker's public pages (pricing, docs, FAQ),
with no `editor_pick` (their links stay `rel="ugc"`). Set `maker` only when the handle is certain (the repo lives
under that account, or the GitHub profile names the product); otherwise leave it out. CI rejects `curated: true` on an entry added by anyone
else.

## Application guides

`content/apply/<offer-id>.md` (English) and `<offer-id>.zh.md` (Chinese) are step-by-step guides for the big credit
programs. Both files are required and the offer must exist. Keep the two parts apart: **official requirements** come
from the provider's pages; **pitfalls** are community reports from public posts (forums, Hacker News, Reddit), each
with a link and a date, written without names. Don't add a pitfall you can't link to.

## Community reports (reported pitfalls)

`data/reports/<offer-id>.yaml` holds pitfalls people described in public posts (official forums, GitHub issues,
Hacker News, Reddit, X, V2EX), shown on the entry under "Reported pitfalls". A maintainer collects them once a month.
Each report is our own retelling in English and Chinese with a link to every post it is based on, and never names the
poster. It must be first-hand, specific, about this offer, and from the last 24 months; no promotion, no referral
links, no personal data. At most 3 new reports per offer and 20 in total a month; see [docs/monthly-pitfalls.md](docs/monthly-pitfalls.md). If you wrote one of the linked posts and want it
removed, email support@indieperks.dev and we will remove it. Your own experience goes in a first-hand note instead.

## Code and site changes

The site is a single Node script ([`scripts/build.mjs`](scripts/build.mjs)) with no framework. Keep pages bilingual:
every page exists in English at `/` and Simplified Chinese at `/zh/`. Open an issue first for anything bigger than a
small fix, so we can agree on the approach.

## License

By contributing you agree that code is released under the MIT License and data under
[CC BY 4.0](data/LICENSE).
