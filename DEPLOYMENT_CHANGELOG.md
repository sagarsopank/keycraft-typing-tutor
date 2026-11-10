# KeyCraft Deployment Changelog

All deployment engineering, security hardening, and verification activities recorded chronologically.

---

## 2026-11-10 — Initial Production Deployment to Cloudflare Pages & Private GitHub CI/CD

### Files Created
- [`.node-version`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/.node-version) — Pinned Node.js `22.14.0` for Vite 8 compatibility.
- [`.npmrc`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/.npmrc) — Enabled `legacy-peer-deps=true` for clean CI installs (`esbuild` optional peer mismatch in starter template).
- [`public/_headers`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/_headers) — Added Cloudflare Pages security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) and cache policy (`/assets/*` immutable 1-year; `/index.html` must-revalidate).
- [`public/favicon.svg`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/favicon.svg) — Added vector favicon to prevent `/favicon.ico` console 404 errors.
- [`.github/workflows/deploy.yml`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/.github/workflows/deploy.yml) — Automated test, lint, build, and Cloudflare Pages deploy workflow using `cloudflare/wrangler-action@v4`.
- [`DEPLOYMENT_GUIDE.md`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/DEPLOYMENT_GUIDE.md) — Beginner-friendly hosting, rollback, custom domain, and setup guide.
- [`DEPLOYMENT_CHANGELOG.md`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/DEPLOYMENT_CHANGELOG.md) — This deployment changelog.

### Files Modified
- [`.gitignore`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/.gitignore) — Added `.aistudio/`, `public/assets/aistudio/`, stale `bun.lock`, and `.wrangler/` while preserving `.env*` exclusions and `!.env.example`.
- [`index.html`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/index.html) — Linked `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />`.
- [`README.md`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/README.md) — Replaced starter AI Studio placeholder text with KeyCraft project documentation.

### Issues Discovered & Resolved During Audit
1. **Stale `bun.lock` Conflict:** Found outdated template `bun.lock` lacking `@supabase/supabase-js` next to up-to-date `package-lock.json`. Excluded `bun.lock` from Git so CI deterministically installs from `package-lock.json`.
2. **Vite 8 Node Version Requirement:** Detected Vite `8.3.7` requires Node `^20.19.0 || >=22.12.0`. Pinned `22.14.0` in `.node-version`.
3. **Wrangler 4 Pages Delegation:** Observed Wrangler `4.160.0` defaults `wrangler pages project create` toward Workers Static Assets unless `--force` is passed on initial project creation. Created classic Cloudflare Pages project (`keycraft-typing-tutor`) cleanly with `--force` so `https://keycraft-typing-tutor.pages.dev` and `.pages.dev` preview URLs work as intended.

### Remote Infrastructure Provisioned
- **Private GitHub Repo:** `https://github.com/sagarsopank/keycraft-typing-tutor` (`main` + local backup branch `backup/pre-cloud-deploy`).
- **GitHub Variables / Secrets Set via CLI:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `CLOUDFLARE_ACCOUNT_ID`.
- **Cloudflare Pages Project:** `keycraft-typing-tutor` (`https://keycraft-typing-tutor.pages.dev`, initial deployment `https://9dce0976.keycraft-typing-tutor.pages.dev`).
- **Supabase Backend:** Left completely intact (`kknecjzzmxjypkrzascx`) with no schema or RLS modifications.

### Verification Results
- **Pre-push Checks:** `tsc --noEmit` (`0` errors), **20 / 20** tests passing (`npx tsx --test ...`), clean Vite production build, zero leaked secrets across staged files.
- **Live Production Verification (`https://keycraft-typing-tutor.pages.dev`):**
  - `GET /` returned HTTP `200` with expected security and cache headers.
  - Built JS asset returned HTTP `200`, verified containing `VITE_SUPABASE_URL` & `VITE_SUPABASE_PUBLISHABLE_KEY`, `localhost` absent, and zero service secrets.
  - `GET /favicon.svg` returned HTTP `200`; SPA deep path `GET /lessons` returned HTTP `200` with `#root`.
  - Cross-origin requests from `https://keycraft-typing-tutor.pages.dev` to Supabase `track-analytics` (`OPTIONS` HTTP `200`) and GoTrue `/auth/v1/settings` (HTTP `200`, `access-control-allow-origin: https://keycraft-typing-tutor.pages.dev`) verified passing.
