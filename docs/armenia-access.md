# RoyalArm deployment and privacy checklist

The Next.js gateway restricts access to Armenia strictly for `gen.royalarm.uk`, `sysadmin.royalarm.uk`, and their APIs/alternative paths (`/gen/**`, `/admin/**`, `/api/gen/**`, `/api/admin/**`, `/api/v1/**`, `/assets/sysadmin/**`). All other public RoyalArm websites and APIs remain accessible worldwide. Cloudflare must independently restrict cached files, redirects, and custom domains for those two hostnames. Static exports alone have no server-side country gate.

## Before publishing

1. Confirm the controller's legal name and address. Set `ROYALARM_OPERATOR_NAME`, `ROYALARM_OPERATOR_ADDRESS` and `ROYALARM_PRIVACY_EMAIL` in the server environment. Verify that the administrator can receive privacy requests. Check the Armenian text at `/privacy` on each host. The public website contact is a fallback, not confirmation of legal identity.
2. Inventory real hosting, backup locations, mail, analytics, advertising, AI, embedded media and support providers for each product. Record purpose, lawful basis, recipients, retention and deletion deadlines, contracts, countries and any required authorizations. Have Armenian counsel confirm the notices and lawful bases before collecting personal data. A country gate does not establish local storage.
3. Review the Armenian [personal data law](https://www.arlis.am/hy/acts/229131/latest), especially articles 9–13, 19–21, 23 and 27. Keep evidence of each required authorization. The registration checkbox records terms acceptance only. For relatives, children and deceased people assess the separate basis for each use. Obtain any required prior notifications or approvals for special categories, biometric information and cross-border transfers. Exclude unsupported categories from imports. Review historical data and prior sharing links separately.
4. Restrict the database bridge to authenticated server traffic. Confirm that the application server's outbound connection is allowed by the country policy. Encrypt storage and backups, limit administrative access, keep credentials outside the repository and test restore using synthetic data. Avoid logging personal content or bearer links.
5. Back up the database. For existing MySQL installations run `database/mysql/gen-policy-migration.sql` once before switching the PHP bridge. New installations use `database/mysql/schema.sql`. Deploy the updated bridge and Next app together during a registration maintenance window. Confirm new accounts record policy version and time. Older accounts must remain unmarked. Test login, reset and admin password generation on the Node runtime. Roll back the app and bridge together if necessary, retaining the nullable columns.

## Network perimeter

Use a private [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/) pointing to `http://127.0.0.1:3000` with no public listener, port forwarding or alternative direct route. Keep the origin firewalled. Only the trusted edge may set country and IP headers. Enable [CF-IPCountry](https://developers.cloudflare.com/fundamentals/reference/http-headers/) and verify it reaches the application. Missing or unknown geography is denied, also for administrators.

For the `royalarm.uk` zone, apply the WAF Custom Rule strictly to `gen.royalarm.uk` and `sysadmin.royalarm.uk` with action **Block** before any skip rules. Do NOT apply a zone-wide country block.

```
(http.host in {"gen.royalarm.uk" "sysadmin.royalarm.uk"} and ip.src.country ne "AM")
```

Cloudflare blocks non-AM and unknown (`XX`, `T1`, empty) geography before requests reach the Worker. Bypass edge caching completely for `gen.royalarm.uk` and `sysadmin.royalarm.uk` (including authentication, private pages, APIs, links, and 403 responses). Test from approved Armenian and non-Armenian networks, and verify that all other public subdomains remain globally accessible. Confirm any external MCP clients for GEN are in Armenia. Keep Cloudflare Access/MFA recovery configured for administrators before enforcing strict Access rules. Never use a public development server. A VPN can change the country attributed to an IP address.

## Operations

Maintain a restricted request log for access, correction, objection, withdrawal and erasure. Verify identity proportionately. Process requests within the applicable legal periods and propagate required changes to recipients and backups. Record expiry and deletion of local exports and backups. Revoke edit links and MCP keys when no longer needed.

For an electronic personal data leak, contain the incident and preserve necessary evidence. Immediately publish a notice and simultaneously notify the Armenian police and the competent data protection authority under article 21(4). Limit the public details to avoid further disclosure, document the response, notify affected people as required and verify remediation.
