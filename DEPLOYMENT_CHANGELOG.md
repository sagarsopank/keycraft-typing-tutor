# KeyCraft Deployment Changelog

All deployment engineering, security hardening, and verification activities recorded chronologically.

---

## 2026-11-11 — Minimal Settings UI & Centered Dark Neon Practice

### Changes Applied
- Removed both side panels (`DarkNeonMascotCard` "You Can Do It!" bot and `DarkNeonTipsCard` typing tips panel) from Dark Neon Practice in [`src/App.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/App.tsx), deleted [`src/components/PracticeSidePanels.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/PracticeSidePanels.tsx), removed the unused `.neon-tip-card` block in [`src/index.css`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/index.css), and restored a centered `max-w-[1000px]` Practice workspace.
- Redesigned [`src/pages/SettingsPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/SettingsPage.tsx) into a compact 2x2 icon-driven control panel (`Hand Guides`, `Sound`, `Appearance`, `Behavior`) using `role="switch"` toggles, pill option selectors, color swatches, sliders, Lucide SVG icons, concise 1–4 word labels, bottom-right non-overlapping feedback toasts, and consistent theme styling across `Dark Neon`, `Glass`, and `Soft Clay` while preserving all settings handlers, defaults, analytics opt-out, sound preview, and accessibility states.

### Verification (`https://keycraft-typing-tutor.pages.dev` / `https://3f395a83.keycraft-typing-tutor.pages.dev`)
- `npm run lint`: `0` TypeScript errors.
- `npx tsx --test ...`: **29 / 29** unit tests passing (`fail 0`).
- Local Chrome CDP E2E (`qa_settings_and_dark.cjs`, `1440×900` & `390×844`): **14 / 14** assertions passed (`hasMascot: false`, `hasTips: false`, `centerDiff: 0`, `switchCount: 8`, `0px` horizontal overflow, bottom-right toast clearance across desktop & mobile).
- Live Production (`https://keycraft-typing-tutor.pages.dev/`): Verified centered Dark Neon Practice without side panels, minimal Settings switches & live `Dark Neon` / `Glass Sky` / `Soft Clay` switching, `G-WM89M9EPTL` GA4 tag active, `0px` overflow on desktop & mobile, and zero runtime/console errors.

---

## 2026-11-11 — Theme #3 (`Soft Clay` / Claymorphism UI)

### Changes Applied
- Extended [`src/types.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/types.ts), [`src/utils/themeStorage.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/utils/themeStorage.ts), [`src/context/ThemeContext.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/context/ThemeContext.tsx), and [`index.html`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/index.html) to register Theme 3 (`claymorphism` / `Soft Clay`), load the `Nunito` Google Font, and prevent reload FOUC.
- Implemented scoped Claymorphism CSS variables (`--clay-peach: #FDBCB4`, `--clay-blue: #ADD8E6`, `--clay-mint: #98FF98`, `--clay-lavender: #E6E6FA`, `--clay-pink: #FFD1DC`, `--clay-sage: #B5EAD7`, `--clay-pink-deep: #EC4899`, `--clay-bg: #F0E6FA`, `--clay-text: #374151`), `4px solid rgba(255, 255, 255, 0.5)` rim borders, inner+outer shadows, `200ms ease-out` tactile press states, `#6D28D9` `:focus-visible` outlines, and `@media (prefers-reduced-motion: reduce)` guards in [`src/index.css`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/index.css) and `FINGER_ZONE_COLORS_CLAY` in [`src/data/keyboard.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/data/keyboard.ts).
- Updated [`ThemeSwitcher.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/ThemeSwitcher.tsx), [`Header.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/Header.tsx), [`AccountMenu.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/auth/AccountMenu.tsx), [`PracticeToolbar.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/PracticeToolbar.tsx), [`TypingDisplay.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/TypingDisplay.tsx), [`KeyboardChassis.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/KeyboardChassis.tsx), [`HandsOverlay.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/HandsOverlay.tsx), [`CompletionModal.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/CompletionModal.tsx), [`AuthModal.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/auth/AuthModal.tsx), [`LessonsPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/LessonsPage.tsx), [`StatsPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/StatsPage.tsx), [`SettingsPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/SettingsPage.tsx), [`ResetPasswordPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/ResetPasswordPage.tsx), [`AdminSidebar.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/admin/AdminSidebar.tsx), and [`App.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/App.tsx) with WCAG AA text contrast and explicit `aria-label` attributes on icon-only buttons.
- Updated [`src/utils/themeStorage.test.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/utils/themeStorage.test.ts) to validate all 3 themes.

### Verification (`https://keycraft-typing-tutor.pages.dev` / `https://d6bfdfed.keycraft-typing-tutor.pages.dev`)
- `npm run lint`: `0` TypeScript errors.
- `npx tsx --test ...`: **29 / 29** unit tests passing (`fail 0`).
- Local Chrome CDP E2E (`qa_clay.cjs`, `1440×900`, `1280×800`, `390×844`): **12 / 12** assertions passed (`0px` overflow, `Nunito` font, `4px` rims, `16px` `#FFD1DC -> #EC4899` progress bar, live typing XP increment, reload persistence, Settings 3-card sync, `AuthModal` & Lessons/Stats checks).
- Live Production (`https://keycraft-typing-tutor.pages.dev/`): Verified live theme switching across Dark Neon, Glass Sky, and Soft Clay, `G-WM89M9EPTL` GA4 tag active, `0px` horizontal overflow on desktop and mobile, and zero runtime/console errors.

---

## 2026-11-11 — Header Themes Switcher & Dark Neon Gaming Interface

### Changes Applied
- Implemented dynamic multi-theme state & CSS token system (`dark-neon` default, `glass-light` classic preserved) in [`src/types.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/types.ts), [`src/utils/themeStorage.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/utils/themeStorage.ts), [`src/context/ThemeContext.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/context/ThemeContext.tsx), [`index.html`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/index.html) (pre-hydration FOUC guard + `Inter`/`Outfit` fonts), [`src/index.css`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/index.css), and [`src/main.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/main.tsx).
- Added [`src/components/ThemeSwitcher.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/ThemeSwitcher.tsx) (`Themes` button & dropdown menu) directly to the right of `Settings` in [`src/components/Header.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/Header.tsx) and synced theme selection in [`src/pages/SettingsPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/SettingsPage.tsx).
- Redesigned Dark Neon surfaces across [`src/components/PracticeToolbar.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/PracticeToolbar.tsx), [`src/components/TypingDisplay.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/TypingDisplay.tsx), [`src/data/keyboard.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/data/keyboard.ts), [`src/components/KeyboardChassis.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/KeyboardChassis.tsx), [`src/components/HandsOverlay.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/HandsOverlay.tsx), [`src/components/PracticeSidePanels.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/PracticeSidePanels.tsx) (desktop Cyber Bot companion & Typing Tips panel), [`src/App.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/App.tsx), secondary pages (`LessonsPage`, `StatsPage`, `AboutPage`, `PrivacyPolicyPage`, `TermsPage`, `ContactPage`, `ResetPasswordPage`, `NotFoundPage`), `AuthModal`, `CompletionModal`, and `AdminPage` + `src/components/admin/*`.
- Added [`src/utils/themeStorage.test.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/utils/themeStorage.test.ts) and updated [`.github/workflows/deploy.yml`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/.github/workflows/deploy.yml) to include theme tests in CI.

### Verification (`https://keycraft-typing-tutor.pages.dev` / `https://683cc98a.keycraft-typing-tutor.pages.dev`)
- `npm run lint`: `0` TypeScript errors.
- `npx tsx --test ...`: **29 / 29** unit tests passing (`fail 0`).
- Local Chrome CDP E2E (`1440×900`, `1280×800`, `390×844`): **25 / 25** assertions passed (`0px` overflow across desktop/laptop/mobile, `Themes` right of `Settings`, `Escape` & outside-click dismissal, active session XP preservation on theme swap, `localStorage` persistence across reload, Settings sync, `AuthModal` & mobile menu viewport fit).
- Live Production (`https://keycraft-typing-tutor.pages.dev/`): Verified Dark Neon default, theme switching, `G-WM89M9EPTL` GA4 script injection, `0px` horizontal overflow on desktop and mobile, and zero runtime/console errors.

---

## 2026-11-10 — Remove Visible Footer & Below-Keyboard Guide Section

### Changes Applied
- Removed `<PracticeSeoGuide />`, `<AdSlot />`, and `<Footer />` from visible rendering in [`src/App.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/App.tsx) and deleted the unused `src/components/Footer.tsx` and `src/components/PracticeSeoGuide.tsx` files per user request for a pure, distraction-free typing screen.
- Retained an accessible `<h1 className="sr-only">KeyCraft — Free Interactive Touch Typing Tutor</h1>` landmark and kept `/about`, `/privacy`, `/terms`, and `/contact` accessible directly by URL and [`public/sitemap.xml`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/sitemap.xml).

### Verification (`https://keycraft-typing-tutor.pages.dev` / `https://2dd21fc1.keycraft-typing-tutor.pages.dev`)
- Verified visually and via Chrome CDP DOM audit: `<footer>` and FAQ guide text are absent on `/`, `/about`, `/privacy`, `/terms`, and `/contact`, all direct routes continue loading cleanly, `errors: []`, TypeScript `0` errors, **26 / 26** unit tests passing.

---

## 2026-11-10 — PNG Social Share Card, PWA Manifest, UX Hardening & Full E2E Audit

### Changes Applied
- Generated crisp raster social & icon assets from KeyCraft vector SVGs: [`public/og-image.png`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/og-image.png) (`1200×630`), [`public/icon-192.png`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/icon-192.png), [`public/icon-512.png`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/icon-512.png), and [`public/site.webmanifest`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/site.webmanifest).
- Updated [`index.html`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/index.html) (`og:image` / `twitter:image` PNG tags with dimensions, `apple-touch-icon`, `manifest`, `theme-color`, Schema.org `image`) and [`public/_headers`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/_headers) caching rules.
- Updated [`vite.config.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/vite.config.ts) to use `import.meta.dirname` (eliminating Vite 8 native configLoader warning).
- Fixed literal JSX backticks to `<code>` elements in [`src/pages/PrivacyPolicyPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/PrivacyPolicyPage.tsx), improved honest inquiry formatting with a **Copy Formatted Inquiry** button in [`src/pages/ContactPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/ContactPage.tsx), and added optional-chaining `.closest?.()` guards on global `keydown` targets in [`src/App.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/App.tsx).

### Live End-to-End Verification (`https://keycraft-typing-tutor.pages.dev` / `https://a88ea952.keycraft-typing-tutor.pages.dev`)
- Verified HTTP `200` and content types for `/og-image.png`, `/icon-192.png`, `/icon-512.png`, `/site.webmanifest`, `/googlea67e8e17861e6bb8.html`, `/robots.txt`, and `/sitemap.xml`.
- Executed live Chrome DevTools E2E audit across all 9 routes on mobile (`390×844`) and desktop (`1280×800`): `0px` horizontal overflow, `0` page errors (`PAGE_ERRORS: []`), `0` failed same-origin requests, active `G-WM89M9EPTL` GA4 tag, live typing keystroke progression, and `/contact` formatted copy flow verified.

---

## 2026-11-10 — Google Search Console Verification File & GA4 Measurement ID Configured

### Changes Applied
- Created [`public/googlea67e8e17861e6bb8.html`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/googlea67e8e17861e6bb8.html) for Google Search Console HTML file ownership verification.
- Updated [`public/_headers`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/_headers) with `must-revalidate` cache headers on `/googlea67e8e17861e6bb8.html`.
- Configured `VITE_GA4_MEASUREMENT_ID` (`G-WM89M9EPTL`) in local `.env.local` (ignored by Git) and GitHub Actions Repository Variables (`vars.VITE_GA4_MEASUREMENT_ID`).

### Live Verification (`https://keycraft-typing-tutor.pages.dev` / `https://25ccf91a.keycraft-typing-tutor.pages.dev`)
- Verified `GET /googlea67e8e17861e6bb8.html` returns HTTP `200` with `text/html; charset=utf-8` and exact body `google-site-verification: googlea67e8e17861e6bb8.html`.
- Verified live production DOM via headless Chrome injects `<script id="keycraft-ga4-script" async src="https://www.googletagmanager.com/gtag/js?id=G-WM89M9EPTL">`.

---

## 2026-11-10 — Complete Google SEO, GA4 Telemetry, AdSense Readiness & Clean Routing

### Files Created
- [`public/robots.txt`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/robots.txt) — Crawler directives (`Allow: /`, `Disallow: /admin`, `Disallow: /reset-password`, `Sitemap` pointer).
- [`public/sitemap.xml`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/sitemap.xml) — XML sitemap listing all 8 public indexable routes (`/`, `/lessons`, `/stats`, `/settings`, `/about`, `/privacy`, `/terms`, `/contact`).
- [`public/ads.txt`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/ads.txt) — Authorized Digital Sellers placeholder template (comment-only; no fake publisher ID).
- [`public/og-image.svg`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/og-image.svg) — 1200×630 social sharing graphic for Open Graph / Twitter Cards.
- [`src/utils/seo.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/utils/seo.ts) — Clean path resolver (`/`–`/contact`, legacy `#` & auth callback preservation, `/404` mapping) and dynamic `<title>`, meta description, robots, canonical, OG/Twitter, and Search Console verification tag updater.
- [`src/utils/seo.test.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/utils/seo.test.ts) — 6 automated unit tests covering routing, SEO metadata uniqueness, `noindex` rules, and safe unconfigured GA4/AdSense defaults.
- [`src/services/ga4Service.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/services/ga4Service.ts) & [`src/services/adsService.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/services/adsService.ts) — Env-driven Google Analytics 4 (respecting user opt-out/DNT, non-PII events) and AdSense script loaders.
- [`src/components/ads/AdSlot.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/ads/AdSlot.tsx) — Non-intrusive ad slot placed outside typing drills; collapses to `null` until real AdSense IDs exist.
- [`src/components/Footer.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/Footer.tsx) & [`src/components/PracticeSeoGuide.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/PracticeSeoGuide.tsx) — Crawlable `<a href>` navigation footer and below-the-fold educational typing guide (`<h1>`/`<h2>`/`<h3>`).
- [`src/pages/AboutPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/AboutPage.tsx), [`src/pages/PrivacyPolicyPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/PrivacyPolicyPage.tsx), [`src/pages/TermsPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/TermsPage.tsx), [`src/pages/ContactPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/ContactPage.tsx), [`src/pages/NotFoundPage.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/pages/NotFoundPage.tsx).

### Files & Infrastructure Modified
- [`index.html`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/index.html) — Updated accurate 11-lesson / 110-level metadata, `<meta name="robots">`, `<link rel="canonical">`, Open Graph / Twitter tags, and Schema.org JSON-LD (`WebSite` + `WebApplication` `$0` offer).
- [`vite.config.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/vite.config.ts) — Added Rollup/Rolldown manual chunk splitting (`vendor-react`, `vendor-supabase`, `vendor-motion`, `vendor-icons`).
- [`public/_headers`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/_headers) — Added 1-hour public cache headers for `/robots.txt`, `/sitemap.xml`, and `/ads.txt`.
- [`src/App.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/App.tsx) & [`src/components/Header.tsx`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/components/Header.tsx) — Enabled clean path routing with History API, lazy-loaded secondary & legal pages via `React.lazy`, crawlable `<a href>` nav links, GA4 lifecycle events (`page_view`, `lesson_start`, `lesson_complete`, `typing_test_start`, `typing_test_complete`), and `<PracticeSeoGuide>` + `<Footer>`.
- [`src/lib/supabase/client.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/src/lib/supabase/client.ts) — Normalized `getAuthRedirectUrl` to root `${origin}/` so auth emails resolve cleanly from any route.
- [`supabase/functions/track-analytics/index.ts`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/supabase/functions/track-analytics/index.ts) — Expanded `ALLOWED_PAGES` for `about`, `privacy`, `terms`, `contact`, and `not-found`; redeployed live (`version 3`, `ACTIVE`).
- [`.github/workflows/deploy.yml`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/.github/workflows/deploy.yml), [`.env.example`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/.env.example), [`DEPLOYMENT_GUIDE.md`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/DEPLOYMENT_GUIDE.md) — Added `seo.test.ts` and optional public SEO/Google build variables.
- **Asset Cleanup:** Archived unused starter assets out of `public/assets/aistudio/` into ignored `.aistudio/archived-public-assets/` so production `dist/` ships zero unused starter images.

### Verification Results
- **Pre-deploy Checks:** `tsc --noEmit` (`0` errors), **26 / 26** unit tests passing (`npx tsx --test ...`), clean Vite code-split build (entry JS `146.70 kB`, gzip `40.62 kB`), zero secrets/fake Google IDs in `dist/`.
- **Live Production Verification (`https://keycraft-typing-tutor.pages.dev` / `https://e860fe7e.keycraft-typing-tutor.pages.dev`):**
  - `/robots.txt`, `/sitemap.xml`, `/ads.txt`, and `/og-image.svg` all returned HTTP `200` with expected MIME types and cache headers.
  - Headless Chrome live DOM inspection confirmed distinct dynamic `<title>`, canonical links, JSON-LD `WebApplication`, semantic `<h1>`, crawlable `<footer>` links on `/`, `/lessons`, `/about`, `/privacy`, `/terms`, `/contact`, and `noindex, follow` + 404 heading on `/missing-page-test`.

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
