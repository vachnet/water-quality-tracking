# Clearwater Watch — Community Water Quality Reporting

Static site (Astro, GitHub Pages) + one Firebase Cloud Function for submissions. No accounts, no photos, no pre-moderation.
Name is a placeholder: change `SITE_NAME` in `src/lib/types.ts`.

**Live site:** https://vachnet.github.io/water-quality-tracking/ (Thai) · https://vachnet.github.io/water-quality-tracking/en/ (English)

## What it does
| Page | For visitors | Data |
|---|---|---|
| `/` | Map of official scores, news and community reports | Firestore |
| `/toxic/` | River toxin lab results and alerts, with an Atom feed | Pollution Control Department results, as reported in news |
| `/my-area/` | River level, heavy rain, toxin test points and tap water near you; the location stays in the browser | ThaiWater and the sources below |
| `/safety/` | What water with arsenic can be used for, what removes it, who to call | Department of Health, Ministry of Public Health, Siriraj Poison Control Center |
| `/tap-water/` | Certified supplies and pass rates by province; village lab results (8 provinces) | Department of Health open data |
| `/province/` | All of this for one province | All of the above |
| `/report/` | Report a problem without an account | Visitors |

Limits: a tap water certificate is not a test from today, river levels say nothing about toxins, and the health page is general information, not medical advice.

```
Visitor ─► GitHub Pages (static, rebuilt hourly) ──► MapLibre map + feed (baked-in data)
Visitor ─► Turnstile ─► submitReport (Cloud Function) ─► Firestore
GitHub Action (hourly) ─► reads Firestore + ThaiWater ─► astro build ─► deploy-pages
GitHub Action (12 h)   ─► news scout + Department of Health open data ─► commits data/
Admin ─► Google sign-in (custom claim) ─► adminApi (Cloud Function)
```

## Run locally (demo mode, no backend needed)
```bash
npm install
npm run dev          # http://localhost:4321 — demo data; the report form works but sends nothing
npm run build        # build + sitemap
```

## Open data
- `npm run update-open-data` refreshes `data/open/` from the Department of Health: certified tap water, village tap water results, pass rates. The 12-hourly scout workflow also runs it. Personal names and house numbers are stripped (`publicPlace` in `scripts/open-data.mjs`).
- `npm run fetch-data` also writes `src/data/water-now.json` (river levels and heavy rain from ThaiWater). If ThaiWater is down, the site still builds and says so.
- Phone numbers and news-only village results live in `src/lib/safety.ts`; health guidance is in `SafetyPage.astro`. Check the linked source before changing either.
- `npm test` checks the arsenic levels and the data cleaning.

## Connect the backend
1. `firebase use --add` (or copy `.firebaserc.example`), upgrade project to **Blaze**, create Firestore in `asia-southeast1`.
2. Secrets: `firebase functions:secrets:set IP_HASH_KEY` (random 32+ bytes) and `TURNSTILE_SECRET`.
3. Param `ALLOWED_ORIGINS` = your site origin(s), comma separated (prompted on deploy).
4. `firebase deploy --only firestore,functions` (then `firebase functions:artifacts:setpolicy --location asia-southeast1` once, to avoid image build-up)
5. TTL (automatic retention) is declared in `firestore.indexes.json` (`fieldOverrides`) and deployed with `firebase deploy --only firestore`.
6. GitHub repo → Settings → Pages → Source: GitHub Actions. Add **variables**: `SITE_URL`, `BASE_PATH` (`/repo-name/` for a project page), `PUBLIC_REPORT_API_URL`, `PUBLIC_ADMIN_API_URL`, `PUBLIC_TURNSTILE_SITE_KEY`, `PUBLIC_MAP_STYLE_URL`, `PUBLIC_FIREBASE_CONFIG`; and secret `FIREBASE_SERVICE_ACCOUNT` (read-only Firestore role).
7. Make yourself admin: `GOOGLE_APPLICATION_CREDENTIALS=key.json node scripts/set-admin.mjs you@example.com`

## Privacy design
- Public site only ever receives: type, lat/lng, province, time, optional description, status.
- Raw IP lives in `ip_raw` (TTL 30 d); HMAC-SHA256 hash + UA + risk in `submission_meta` (TTL 180 d). Rules deny all client access.
- IP is read from the last `X-Forwarded-For` entry (the one Google's frontend appends; earlier entries are spoofable).

## Spam policy (tune in `functions/src/constants.ts`)
1–3 reports/10 min ok · 4–5 add risk · >5 throttled (429) · ≥15 auto-block 24 h · duplicates, links in text, odd coordinates add risk · risk ≥ 70 ⇒ `flagged` (still public, reviewed later). Blocks are always temporary.

## Before going live
- Replace the default OSM raster basemap (`PUBLIC_MAP_STYLE_URL`) — OSM's tile policy forbids heavy use.

- Fill the privacy notice contact and have it reviewed for PDPA.
- Set a Google Cloud budget alert (Blaze has no hard cap).

## License
Code: [MIT](LICENSE). The data keeps its owners' terms: Pollution Control Department and Department of Health data via data.go.th, ThaiWater river and rain data (no published reuse terms found; confirm with the Hydro-Informatics Institute), linked news articles, and map © OpenStreetMap contributors.
