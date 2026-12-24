---
title: "New Domain Shows ERR_SSL_PROTOCOL_ERROR? It May Be DNS, Not Your Certificate"
seo_title: "New Domain ERR_SSL_PROTOCOL_ERROR? Check DNS First (2026)"
description: "A new domain can show ERR_SSL_PROTOCOL_ERROR because a DNS filter blocks newly registered domains. How one curl command found it, plus a checklist."
date: 2026-12-24
summary: "Our 13-day-old domain failed for one reviewer with ERR_SSL_PROTOCOL_ERROR while SSL Labs gave A+. A DNS rule blocking newly registered domains was the cause."
tags: [ssl, dns, launch]
devto: true
devto_tags: [webdev, security, cloudflare, indiehackers]
---

If a brand-new domain shows `ERR_SSL_PROTOCOL_ERROR` for one person while everyone else loads it fine, the visitor's DNS may be sending them somewhere other than your server. Some DNS filters block newly registered domains and answer with the address of a block page. That address has no certificate for your domain, so the browser reports a TLS error instead of a readable block page.

That happened to us. Our domain, indieperks.dev, was registered on December 10, 2026. Ten days later, an open-source directory maintainer reviewing our submission told us the site failed with `ERR_SSL_PROTOCOL_ERROR` on their machine, sometimes with `ERR_CONNECTION_RESET`. We checked the certificate, the TLS settings and Cloudflare's protocol options, and turned two of those options off. None of it helped. One command on the reviewer's machine found the cause.

*Facts below were re-checked on December 24, 2026.*

## What happened

On December 20 they reported the error and asked us to check our TLS and security settings. We made sure `http://` and `www.` redirect with `301` and added the security headers listed below. On December 23 they reported the same error again, this time noting it also happened in private mode. They also pointed out, fairly, that visitors who hit an SSL error may assume a site is a scam.

Over the next day the error kept showing up on their home connection, on mobile data, in private mode and while connected to a VPN in the Netherlands. From our side, nothing looked wrong.

## What we checked on our side

| Check | Result |
|---|---|
| Certificate chain | `indieperks.dev` issued by Google Trust Services `WE1`, then `GTS Root R4`, then `GlobalSign Root CA`; `Verify return code: 0 (ok)` on TLS 1.2 and TLS 1.3 |
| Qualys SSL Labs | All 4 endpoints (`104.21.55.135`, `172.67.148.51`, `2606:4700:3035::ac43:9433`, `2606:4700:3036::6815:3787`) graded **A+**, `hasWarnings: false` |
| Security headers | `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`, `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` |
| Redirects | `http://`, `http://www.` and `https://www.` all return `301` to `https://indieperks.dev/` |
| Outside probes | Globalping HTTPS requests from 11 locations, including the US, Germany, Amsterdam, Kazakhstan and Russia, returned `200` over TLS 1.3 |
| Filtering DNS | Public AdGuard DNS and Cloudflare's security resolver (`1.1.1.2`) returned our normal Cloudflare addresses |

We also suspected Cloudflare's newer protocol features. We turned off **Encrypted Client Hello (ECH)**, then **HTTP/3 (QUIC)**, and confirmed both were gone (the DNS `HTTPS` record showed `alpn=h2` with no `ech=`, and responses no longer carried `Alt-Svc: h3`). The reviewer still got the same error. In hindsight, that was the clue: if turning off server-side features changes nothing on one machine, the request from that machine may never be reaching the server.

## The one command that found it

We asked the reviewer to run:

```bash
curl -Iv https://indieperks.dev
```

The output included these lines:

```text
* IPv4: 94.140.14.33
*   Trying 94.140.14.33:443...
* Connected to indieperks.dev (94.140.14.33) port 443
* LibreSSL/3.3.6: error:1404B438:SSL routines:ST_CONNECT:tlsv1 alert internal error
```

`94.140.14.33` is not one of our addresses. A reverse DNS lookup settles who owns it:

```bash
dig -x 94.140.14.33 +short
# dns.adguard-dns.com.
```

It is the address AdGuard DNS uses for its block page. It is separate from AdGuard's public resolvers, `94.140.14.14` and `94.140.15.15`. The reviewer's computer had asked for `indieperks.dev` and been told to connect to the block page instead. A block page can't present a valid certificate for a domain it is blocking, so the TLS handshake failed, and the browser showed `ERR_SSL_PROTOCOL_ERROR`.

To confirm our server was fine from their machine, we suggested connecting straight to our real address and skipping their DNS:

```bash
curl -Iv --resolve indieperks.dev:443:104.21.55.135 https://indieperks.dev/
```

That returned `HTTP/2 200`. The reviewer then told us they had turned on **"Block newly registered domains"** in their private AdGuard DNS settings, as an extra security measure. It was a reasonable choice: scammers register fresh domains all the time. After that we turned ECH and HTTP/3 back on.

## Why a DNS block looks like an SSL error

[AdGuard's documentation](https://adguard-dns.io/kb/private-dns/setting-up-filtering/security-features/) describes the filter this way: it "detects the lifetime of a domain and blocks it if it was created recently", and notes that "sometimes this can cause false positives". The window is 30 days: [AdGuard's announcement of the feature](https://adguard-dns.io/en/blog/adguard-dns-v2-4.html) says it blocks domains registered less than 30 days ago. NextDNS has a similar "Newly Registered Domains" option, [also set to 30 days](https://help.nextdns.io/t/p8ymd3h/customization-of-duration-of-newly-registered-domains).

For plain HTTP, a DNS block can show a warning page. For HTTPS, the browser first has to finish a TLS handshake with whatever address DNS returned. When that address can't prove it is your domain, the handshake fails, and the error says nothing about DNS. That is why it looks like a certificate problem, and why it follows the person across networks, private mode and VPNs: their DNS settings go with them.

Our registration date, from the [.dev registry's RDAP record](https://pubapi.registry.google/rdap/domain/indieperks.dev), is `2026-12-10T07:34:33Z`. On December 23 the domain was 13 days old.

## ERR_SSL_PROTOCOL_ERROR: symptom, likely cause, one-line check

| What you see | Likely cause | One-line check |
|---|---|---|
| One person gets `ERR_SSL_PROTOCOL_ERROR`; others and outside probes get `200` | Their DNS returns a block-page or sinkhole address | Ask them for `curl -Iv https://example.com` and compare the address on the `IPv4:` or `Trying` line with your real addresses |
| That line shows an unfamiliar address, and the domain is under 30 days old | A "newly registered domains" rule in their DNS filter | `dig -x <that IP> +short` to see who runs it, then `curl -Iv --resolve example.com:443:<your IP> https://example.com/` |
| Everyone fails, including outside probes | A real server or CDN problem: no certificate issued for the hostname yet, or plain HTTP served on port 443. (An expired or mismatched certificate usually shows a `NET::ERR_CERT_...` error instead) | `openssl s_client -connect example.com:443 -servername example.com` and check the certificate and `Verify return code` |
| Fails only on `www` or only over `http://` | Missing certificate coverage or a broken redirect | `curl -sI https://www.example.com/` and `curl -sI http://example.com/` |
| Fails only in some browsers or on some networks after a CDN protocol change | A protocol compatibility issue on the path | Compare DNS `HTTPS` records before and after: `curl -s "https://dns.google/resolve?name=example.com&type=HTTPS"` |

## Checklist for a new domain's first 30 days

1. **Check the domain's age.** Look up the registration date in RDAP. If it is under 30 days old, expect some visitors with strict DNS filters to be blocked.
2. **Check TLS on each address.** Test every IPv4 and IPv6 address, plus `www`, on TLS 1.2 and TLS 1.3. Confirm the full chain, `Verify return code: 0 (ok)`, the `301` redirects and your security headers.
3. **Get an outside opinion.** Run SSL Labs on all endpoints and send HTTPS probes from several regions. If these pass, a failure on one machine is probably not your server.
4. **Ask for `curl -Iv` before changing anything.** Compare the IP it connected to with your real IPs. Only change CDN settings if the request reached your real address and still failed.
5. **Plan around the first 30 days.** If you can, register the domain well before a Product Hunt, Hacker News or directory launch. If a reviewer reports an error, send them the `--resolve` command so they can check the site directly, and don't ask them to weaken their security settings.

## Launching on free hosting?

If you're putting a new project online, these free hosting options are on IndiePerks with their limits and last check dates:

- [Cloudflare Workers Free](/o/cloudflare-workers/): 100K requests a day; over the limit, requests fail and you aren't charged.
- [GitHub Pages](/o/github-pages/): free static hosting, but not for online stores.
- [Netlify Free](/o/netlify-free/): 300 credits a month as a hard cap.
- [Render Free](/o/render-free/): free web services that sleep after 15 idle minutes.

See all [free hosting options](/c/hosting/) and [free tiers with no credit card](/no-credit-card/). For the December overview of credits and free tiers, see the [December 2026 roundup](/blog/december-2026-credits-and-free-tiers/). If you run on Cloudflare, [Cloudflare for Startups](/o/cloudflare-startups/) has a $10K tier that bootstrapped teams (under $1M raised) can apply for themselves.

## FAQ

### Why does a brand-new domain show ERR_SSL_PROTOCOL_ERROR?

One possible reason is that the visitor uses a DNS filter that blocks newly registered domains. The filter answers with a block-page address that has no certificate for your domain, so the TLS handshake fails and the browser shows an SSL error. Check which IP the visitor's machine connected to before you change your certificate or CDN settings.

### What is 94.140.14.33?

It is an AdGuard DNS block-page address. Its reverse DNS name is `dns.adguard-dns.com.`, and it belongs to AdGuard Software Limited. If `curl` connects to `94.140.14.33` for your domain, a DNS filter sent the request to a block page instead of your server.

### How long does the newly registered domains block last?

AdGuard DNS and NextDNS both use 30 days from registration. After that, a legitimate domain normally resolves again for those users, unless another rule blocks it. Check the registration date with RDAP to see where your domain is in that window.

### Should I disable Cloudflare ECH or HTTP/3 to fix ERR_SSL_PROTOCOL_ERROR?

Not before you know where the request went. We turned off both, and the error stayed, because the reviewer's requests never reached Cloudflare. Ask for `curl -Iv` first. Change protocol settings only if the output shows your real server address and the handshake still fails.

## How we checked

On December 24, 2026 we re-checked the registration date through the .dev registry's RDAP service, the certificate chain and TLS 1.2/1.3 handshakes with `openssl`, response headers and redirects with `curl`, DNS records through Google and AdGuard DNS-over-HTTPS, the reverse lookup of `94.140.14.33`, the cached [SSL Labs report](https://www.ssllabs.com/ssltest/analyze.html?d=indieperks.dev) from December 23, and Globalping probes from 11 locations. The reviewer's `curl` output is quoted from the report they sent us. DNS filters change their rules, so treat the 30-day window as typical, not guaranteed.
