# Cloudflare Security Hardening Guide — RoyalArm Ecosystem

> **Note:** Do not modify production Cloudflare settings without explicit approval. Apply these rules via Cloudflare Dashboard after reviewing them.

## 1. SSL/TLS & Transport
- Set **SSL/TLS encryption mode** to **Full (strict)**.
- Enable **Always Use HTTPS** and **Minimum TLS Version: 1.2**.
- Enable **Automatic HTTPS Rewrites**.
- Enable **HSTS** in Cloudflare Edge only after confirming every subdomain serves valid HTTPS (`max-age=31536000; includeSubDomains`).

## 2. WAF Managed Rules & DDoS
- Enable **Cloudflare Managed Ruleset** and **OWASP Core Ruleset** under *Security → WAF → Managed rules*.
- Keep **DDoS Protection** enabled (HTTP DDoS Attack Protection: default High sensitivity).
- Turn on **Bot Fight Mode** (or Super Bot Fight Mode on Pro+) — allow verified search engines except on `gen.royalarm.uk` (which already returns `Disallow: /` and `X-Robots-Tag: noindex, nofollow`).

## 3. Rate Limiting Rules (*Security → WAF → Rate limiting rules*)
| Path / Endpoint | Limit | Window | Action |
|---|---|---|---|
| `/api/admin/login` | 10 requests / IP | 10 min | Block (15 min) |
| `/api/gen/auth/*` | 20 requests / IP | 10 min | Managed Challenge / Block |
| `/api/armeng/auth/*` | 20 requests / IP | 10 min | Block (10 min) |
| `/api/requests` & `/api/specialist-applications` | 10 requests / IP | 1 hour | Block |
| `/api/search/ai` | 15 requests / IP | 1 min | Block |
| `/api/search` | 120 requests / IP | 1 min | Managed Challenge |

## 4. Zero Trust Protection for Admin Routes
- Create a **Cloudflare Access** self-hosted application for:
  - `sysadmin.royalarm.uk`
  - `www.royalarm.uk/admin`
  - `kinoarm.royalarm.uk/admin`
  - `film.royalarm.uk/admin`
- Restrict access to your verified email address(es) via One-Time PIN / Google SSO, adding an outer layer on top of app password + optional TOTP 2FA (`ROYALARM_IT_ADMIN_TOTP_SECRET`).

## 5. Tunnel Routing (*Zero Trust → Networks → Tunnels*)
Point every public hostname to `HTTP → 127.0.0.1:3000` with **HTTP Host Header override left empty**:
- `royalarm.uk`, `www.royalarm.uk`
- `ai.royalarm.uk`, `shop.royalarm.uk`, `it.royalarm.uk`
- `kinoarm.royalarm.uk`, `film.royalarm.uk`, `armeng.royalarm.uk`, `gen.royalarm.uk`

Keep `db.royalarm.uk/bridge.php` protected with a strong 64-char `MAIN_DB_API_TOKEN` secret and restrict `royalarm-db-config.php` outside the web root.
