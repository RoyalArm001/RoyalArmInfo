# Chrome Web Store Submission Package — RoyalArm Search New Tab

## Package Artifact
- **Upload ZIP:** `extensions/dist/RoyalArm-Search-ChromeWebStore.zip`
- **Contains strictly:** `manifest.json`, `newtab.html`, `newtab.css`, `newtab.js`, `icons/icon-{16,32,48,128}.png`, `README.txt`
- **Manifest Version:** `3` (`chrome_url_overrides.newtab` → bundled `newtab.html`)
- **Permissions requested:** `[]` (zero sensitive permissions, zero remote script execution, strict CSP)

## Store Listing Fields
- **Name:** `RoyalArm Search — New Tab`
- **Short Name:** `RoyalArm Search`
- **Version:** `2.0.0`
- **Category:** `Productivity` / `Tools`
- **Homepage / Support URL:** `https://ai.royalarm.uk/`
- **Languages:** Armenian (`hy`), English (`en`), Russian (`ru`)

## Single-Purpose Statement
Replaces the browser New Tab page with a fast, locally bundled RoyalArm Search interface supporting Armenian, English, and Russian search queries submitted directly to `https://ai.royalarm.uk/`.

## Privacy Summary (Data Safety Disclosure)
- **No user data sold or transferred to third parties.**
- **No browsing history, tabs, bookmarks, or cookies read.**
- **Recent search suggestions** (up to 8 entries) and **language choice** stay strictly inside local browser `localStorage` on the user's device.
- **No remote code** (`script-src 'self'`) and zero background network requests until the user explicitly submits a search query.

## Required Store Graphics Checklist (to prepare before publishing)
- [x] Extension Icon `128×128` PNG (`icons/icon-128.png`)
- [ ] Screenshot `1280×800` or `640×400` PNG (New Tab dark sky + search bar)
- [ ] Small promo tile `440×280` PNG (optional)
- [ ] Hosted privacy policy URL (e.g., `https://ai.royalarm.uk/privacy`)
