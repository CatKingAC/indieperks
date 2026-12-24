---
title: "新域名报 ERR_SSL_PROTOCOL_ERROR：问题可能出在 DNS，而不是证书"
seo_title: "新域名报 ERR_SSL_PROTOCOL_ERROR？先查 DNS（2026）"
description: "刚注册的新域名可能因为 DNS 过滤器拦截新注册域名而报 ERR_SSL_PROTOCOL_ERROR。记录我们如何用一条 curl 命令找到原因，并附上排查清单。"
date: 2026-12-24
summary: "注册 13 天的域名在一位审核者那里报 ERR_SSL_PROTOCOL_ERROR，SSL Labs 却给了 A+。原因是对方 DNS 拦截了新注册域名。"
tags: [ssl, dns, 上线]
---

如果一个刚注册的新域名，别人都能正常打开，只有某一个人看到 `ERR_SSL_PROTOCOL_ERROR`，那很可能是访客的 DNS 把请求指向了别处，而不是你的服务器。有些 DNS 过滤器会拦截新注册的域名，返回一个拦截页的地址。这个地址没有你域名的证书，浏览器于是报 TLS 错误，而不是显示一个能看懂的拦截页。

我们就遇到了这种情况。我们的域名 indieperks.dev 注册于 2026 年 12 月 10 日。十天后，一位正在审核我们投稿的开源目录维护者告诉我们，网站在对方的电脑上报 `ERR_SSL_PROTOCOL_ERROR`，有时是 `ERR_CONNECTION_RESET`。我们查了证书、TLS 设置和 Cloudflare 的协议选项，还关掉了其中两项，都没用。最后，在对方电脑上跑的一条命令找到了原因。

*以下事实于 2026 年 12 月 24 日重新核对。*

## 事情经过

12 月 20 日，对方反馈了这个错误，并请我们检查 TLS 和安全设置，我们随后确认 `http://` 和 `www.` 都会 `301` 跳转，并加上了下文列出的安全头。12 月 23 日，对方再次反馈同样的错误，并说明无痕模式下也一样。对方还提醒，访客遇到 SSL 错误时，可能会以为这是个诈骗网站。这个提醒是合理的。

接下来一天里，这个错误在对方的家庭宽带、手机流量、无痕模式，甚至连接荷兰 VPN 时都出现了。而从我们这边看，一切正常。

## 我们在服务端查了什么

| 检查项 | 结果 |
|---|---|
| 证书链 | `indieperks.dev`，由 Google Trust Services `WE1` 签发，上级为 `GTS Root R4`，再到 `GlobalSign Root CA`；TLS 1.2 和 TLS 1.3 均为 `Verify return code: 0 (ok)` |
| Qualys SSL Labs | 4 个节点（`104.21.55.135`、`172.67.148.51`、`2606:4700:3035::ac43:9433`、`2606:4700:3036::6815:3787`）全部 **A+**，`hasWarnings: false` |
| 安全头 | `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`、`Content-Security-Policy`、`X-Frame-Options: DENY`、`X-Content-Type-Options: nosniff`、`Referrer-Policy`、`Permissions-Policy` |
| 跳转 | `http://`、`http://www.`、`https://www.` 都 `301` 跳到 `https://indieperks.dev/` |
| 外部探测 | Globalping 从 11 个地区发起 HTTPS 请求，包括美国、德国、阿姆斯特丹、哈萨克斯坦和俄罗斯，全部通过 TLS 1.3 返回 `200` |
| 过滤型 DNS | 公共 AdGuard DNS 和 Cloudflare 安全解析（`1.1.1.2`）返回的都是我们正常的 Cloudflare 地址 |

我们也怀疑过 Cloudflare 的新协议功能，先后关闭了 **Encrypted Client Hello（ECH）** 和 **HTTP/3（QUIC）**，并确认 DNS 里已经不再通告这两项（`HTTPS` 记录变成 `alpn=h2`，没有 `ech=`；响应里也不再有 `Alt-Svc: h3`）。对方依然报同样的错。事后看，这其实就是线索：关掉服务端功能对某台机器毫无影响，说明那台机器发出的请求可能根本没到服务器。

## 一条命令找到原因

我们请对方运行：

```bash
curl -Iv https://indieperks.dev
```

输出里有这样几行：

```text
* IPv4: 94.140.14.33
*   Trying 94.140.14.33:443...
* Connected to indieperks.dev (94.140.14.33) port 443
* LibreSSL/3.3.6: error:1404B438:SSL routines:ST_CONNECT:tlsv1 alert internal error
```

`94.140.14.33` 不是我们的地址。做一次反向 DNS 查询就能知道它属于谁：

```bash
dig -x 94.140.14.33 +short
# dns.adguard-dns.com.
```

这是 AdGuard DNS 用来放拦截页的地址，和 AdGuard 的公共解析服务器 `94.140.14.14`、`94.140.15.15` 不是一回事。对方电脑查询 `indieperks.dev` 时，拿到的是拦截页的地址。拦截页不可能为它正在拦截的域名提供有效证书，所以 TLS 握手失败，浏览器显示 `ERR_SSL_PROTOCOL_ERROR`。

为了确认从对方电脑能正常访问我们的服务器，我们建议绕开对方的 DNS，直接连我们的真实地址：

```bash
curl -Iv --resolve indieperks.dev:443:104.21.55.135 https://indieperks.dev/
```

结果返回 `HTTP/2 200`。随后这位维护者告诉我们，自己在 AdGuard 私人 DNS 设置里打开了 **“Block newly registered domains”（拦截新注册域名）**，作为额外的安全措施。这个选择完全合理：骗子确实经常用新注册的域名。之后我们把 ECH 和 HTTP/3 重新打开了。

## 为什么 DNS 拦截看起来像 SSL 错误

[AdGuard 的文档](https://adguard-dns.io/kb/private-dns/setting-up-filtering/security-features/)这样描述这个功能：它会“detects the lifetime of a domain and blocks it if it was created recently”（判断域名的注册时长，注册不久就拦截），并说明“sometimes this can cause false positives”（有时会造成误拦）。拦截窗口是 30 天：[AdGuard 发布这个功能的公告](https://adguard-dns.io/en/blog/adguard-dns-v2-4.html)写明，它拦截注册不到 30 天的域名。NextDNS 也有类似的“Newly Registered Domains”选项，[同样是 30 天](https://help.nextdns.io/t/p8ymd3h/customization-of-duration-of-newly-registered-domains)。

如果是普通 HTTP，DNS 拦截可以显示一个警告页。但 HTTPS 不一样：浏览器必须先和 DNS 返回的地址完成 TLS 握手。如果那个地址无法证明自己就是你的域名，握手就会失败，而报错信息里完全不会提到 DNS。所以它看起来像证书问题，也会跟着同一个人出现在不同网络、无痕模式和 VPN 下，因为 DNS 设置是跟着人走的。

我们的注册时间来自 [.dev 注册局的 RDAP 记录](https://pubapi.registry.google/rdap/domain/indieperks.dev)：`2026-12-10T07:34:33Z`。12 月 23 日那天，域名才注册 13 天。

## ERR_SSL_PROTOCOL_ERROR：现象、可能原因、一行检查

| 现象 | 可能原因 | 一行检查 |
|---|---|---|
| 只有一个人报 `ERR_SSL_PROTOCOL_ERROR`，其他人以及外部探测都返回 `200` | 访客的 DNS 返回了拦截页或黑洞地址 | 请对方运行 `curl -Iv https://example.com`，把 `IPv4:` 或 `Trying` 那一行的地址和你的真实地址对比 |
| 那一行显示一个陌生地址，且域名注册不到 30 天 | 访客的 DNS 过滤器开启了“拦截新注册域名”规则 | 用 `dig -x <该 IP> +short` 看这个地址是谁的，再用 `curl -Iv --resolve example.com:443:<你的 IP> https://example.com/` 直连验证 |
| 所有人都打不开，外部探测也失败 | 服务器或 CDN 本身有问题：该域名的证书还没签发，或 443 端口返回的是明文 HTTP（证书过期或域名不匹配时，浏览器一般报的是 `NET::ERR_CERT_...`） | 运行 `openssl s_client -connect example.com:443 -servername example.com`，检查证书和 `Verify return code` |
| 只有 `www` 或只有 `http://` 出错 | 证书没覆盖该域名，或跳转配置有误 | `curl -sI https://www.example.com/` 和 `curl -sI http://example.com/` |
| 改过 CDN 协议设置后，只有部分浏览器或部分网络出错 | 链路上的协议兼容问题 | 对比修改前后的 DNS `HTTPS` 记录：`curl -s "https://dns.google/resolve?name=example.com&type=HTTPS"` |

## 新域名上线前 30 天自检清单

1. **查域名年龄。** 用 RDAP 查注册日期。如果不到 30 天，就要预料到部分使用严格 DNS 过滤的访客会被拦截。
2. **逐个地址检查 TLS。** 对每个 IPv4、IPv6 地址以及 `www`，分别测试 TLS 1.2 和 TLS 1.3，确认证书链完整、`Verify return code: 0 (ok)`、`301` 跳转和安全头都正常。
3. **让外部来测。** 用 SSL Labs 测所有节点，再从多个地区发起 HTTPS 探测。如果这些都通过，某一台机器上的失败大概率不是你服务器的问题。
4. **改任何设置之前，先要 `curl -Iv`。** 把它连接的 IP 和你的真实 IP 对比。只有请求确实到达了你的真实地址却仍然失败，才去改 CDN 设置。
5. **提前规划前 30 天。** 如果可以，尽量在 Product Hunt、Hacker News 或目录站发布之前提前注册域名。如果审核者反馈打不开，把 `--resolve` 命令发给对方，让对方直接验证网站，不要请对方降低自己的安全设置。

## 准备用免费托管上线？

如果你正在把新项目放到线上，下面这些免费托管方案在 IndiePerks 上都写明了额度和上次核实日期：

- [Cloudflare Workers Free](/zh/o/cloudflare-workers/)：每天 10 万次请求，超限后请求失败，不扣费。
- [GitHub Pages](/zh/o/github-pages/)：免费静态托管，但不能用来开网店。
- [Netlify Free](/zh/o/netlify-free/)：每月 300 credits，硬上限。
- [Render Free](/zh/o/render-free/)：免费 Web 服务，闲置 15 分钟后休眠。

更多见[免费托管](/zh/c/hosting/)和[免绑卡的免费档](/zh/no-credit-card/)。想看 12 月的额度和免费档总览，可以读 [2026 年 12 月合集](/zh/blog/december-2026-credits-and-free-tiers/)。如果你用 Cloudflare，[Cloudflare for Startups](/zh/o/cloudflare-startups/) 有 1 万美元的档位，融资不到 100 万美元的团队可以自己申请。

## 常见问题

### 为什么刚注册的新域名会报 ERR_SSL_PROTOCOL_ERROR？

一种可能是访客使用的 DNS 过滤器拦截了新注册域名。过滤器返回的拦截页地址没有你域名的证书，TLS 握手失败，浏览器就显示 SSL 错误。在改证书或 CDN 设置之前，先确认访客的机器实际连接了哪个 IP。

### 94.140.14.33 是什么？

它是 AdGuard DNS 的拦截页地址，反向 DNS 名称是 `dns.adguard-dns.com.`，属于 AdGuard Software Limited。如果 `curl` 访问你的域名时连到了 `94.140.14.33`，说明 DNS 过滤器把请求送到了拦截页，而不是你的服务器。

### 新注册域名拦截会持续多久？

AdGuard DNS 和 NextDNS 都是注册后 30 天。之后，正常的域名一般就能被这些用户解析到，除非被其他规则拦截。可以用 RDAP 查注册日期，看看你的域名处在这个窗口的哪个阶段。

### 要关掉 Cloudflare 的 ECH 或 HTTP/3 来解决 ERR_SSL_PROTOCOL_ERROR 吗？

在弄清楚请求去了哪里之前，不要关。我们两项都关了，错误依然存在，因为对方的请求根本没到 Cloudflare。先要 `curl -Iv`。只有输出显示连接的是你的真实服务器地址、握手仍然失败时，才去调整协议设置。

## 核实说明

2026 年 12 月 24 日，我们通过 .dev 注册局的 RDAP 服务重新核对了注册日期，用 `openssl` 检查了证书链和 TLS 1.2/1.3 握手，用 `curl` 检查了响应头和跳转，通过 Google 和 AdGuard 的 DNS-over-HTTPS 查询了 DNS 记录，并对 `94.140.14.33` 做了反向查询；另外查看了 12 月 23 日的 [SSL Labs 报告](https://www.ssllabs.com/ssltest/analyze.html?d=indieperks.dev)缓存结果，以及 Globalping 从 11 个地区的探测。`curl` 输出引自这位维护者发给我们的反馈。DNS 过滤器的规则可能调整，30 天这个窗口应理解为常见情况，并非保证。
