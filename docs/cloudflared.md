# Cloudflare Tunnel

Run these commands from the repository root (the portfolio, IT, shop, and AI
routes are served together):

```powershell
npm.cmd run build
npm.cmd run start -- --port 3000
```

In Cloudflare's tunnel dashboard, point each public hostname to
`http://127.0.0.1:3000`: `royalarm.uk`, `www.royalarm.uk`, `it.royalarm.uk`,
`shop.royalarm.uk`, `ai.royalarm.uk`, `kinoarm.royalarm.uk`, `film.royalarm.uk`, `armeng.royalarm.uk`, `gen.royalarm.uk`, and `sysadmin.royalarm.uk`. The connector must run on this PC.
Keep the HTTP Host Header override empty so the app receives the public
hostname. If an override is needed, set it to that route's public hostname,
not `localhost`: the app uses the hostname to select the correct site.

Keep both the production server and the existing named tunnel running.
Rebuild and restart the server after pulling changes. Follow [the Armenia-only rollout](armenia-access.md) for `gen.royalarm.uk` and `sysadmin.royalarm.uk`. The production origin expects Cloudflare visitor country headers for those two restricted subdomains; all other public hostnames stay global.

For a temporary preview, with cloudflared installed, run in another terminal:

```powershell
cloudflared tunnel --url http://127.0.0.1:3000
```

The temporary URL serves the portfolio. Use `/shop`, `/it`, and `/ai` to
preview those pages. Links to official subdomains and IT app installation
still use the official domains.

If using `npm.cmd run dev`, add the exact temporary hostname (without
`https://` or a path) to `DEV_TUNNEL_HOSTS` in `.env.local` and restart dev.
Multiple hostnames can be comma-separated. Production does not need this.

With the local production server running, verify routing and shared assets:

```powershell
node scripts/check-tunnel.mjs
```

This simulates Host/forwarded headers locally; it does not verify tunnel
connectivity, DNS, or the Cloudflare account configuration.

Reference: [Cloudflare origin settings](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/origin-parameters/).
