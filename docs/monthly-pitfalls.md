# Monthly pitfall collection

Once a month (the 1st, 9 AM New York time) a maintainer, or Claude on a schedule, collects pitfalls people reported in public about the offers on IndiePerks, opens one pull request with them, and writes a short roundup post. The pull request is merged by a person, never automatically.

The rules for a report are in [CONTRIBUTING.md](../CONTRIBUTING.md#community-reports-reported-pitfalls); the schema is `ReportSchema` in `scripts/lib.mjs`.

## Limits (enforced by `npm run validate`)

- At most **20 new reports a month** in total.
- At most **3 new reports per offer a month**.
- Counted by the `collected` date. The December 2026 pilot is exempt.

## Steps

1. Branch `bot/monthly-reports-YYYY-MM` from `main`.
2. `node scripts/reports.mjs status`: what is left of this month's limits, and which offers have no reports yet. Start with startup credits, then the free tiers people use most.
3. `node scripts/reports.mjs urls`: posts already used. Skip them.
4. Read sources, in this order (what worked in the pilot):
   - official community forums: Cloudflare Community (Discourse `search.json` in a browser), Vercel Community, AWS re:Post, Google and Microsoft developer forums;
   - GitHub issues of the provider's own repos;
   - Hacker News (Algolia search);
   - X search, read in the maintainer's own browser. Mostly listicles; keep only first-person accounts;
   - V2EX for Chinese providers. Reddit is not reachable from our browser setup; skip it.
5. For each candidate: open the post, check it against the current official terms, and write `text` and `text_zh` in our own words (no quotes, no usernames). Set `confidence: multiple` only when two independent posts say the same thing, `official` only when the provider confirmed it. If the post has only a relative date, use `YYYY-MM`.
6. Re-open every source already in `data/reports/`. If a post was deleted, set `gone: <today>`; remove reports gone for more than 31 days.
7. `npm run validate && npm run build`.
8. `node scripts/reports.mjs roundup YYYY-MM` writes the bilingual roundup post into `content/blog/`. Read it, trim anything weak, and commit it in the same pull request. It is published when the pull request is merged.
9. Open the pull request with a table of the new reports (offer, type, confidence, sources) and anything that was skipped and why.

If the browser is not available on the 1st, do steps 1 to 3 and the forum and GitHub sources, then say which sources are still to do.
