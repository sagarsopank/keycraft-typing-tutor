# KeyCraft — Interactive Touch Typing Tutor

KeyCraft is an interactive touch-typing tutor built with React 19, TypeScript, Vite 8, Tailwind CSS v4, Three.js, and an optional Supabase backend.

## Features

- **Original Landing Page:** Fixed cobalt, snow-white, and lime marketing design with a standalone eight-key demo drawn from the first lesson. The demo records no practice history, XP, or keystroke analytics and does not start a timed drill.
- **Structured Curriculum (`Learn the Keys 1`):** 11 progressive lessons × 10 levels (110 levels total) with 90-second minimum mastery targets.
- **Dual Drill Modes:** An 8-tile progression strip and a falling-letter catch game aligned to the virtual QWERTY keyboard. Wrong answers do not earn catches, and retyping a tile cannot earn duplicate points.
- **Visual & Audio Guidance:** Translucent animated hand/finger guides across 5 skin tones, 3 keyboard finishes (`Glass`, `Marble`, `Classic`), WCAG high-contrast & dyslexia-friendly fonts, and Web Audio synthesized switch profiles.
- **Interface Themes:** Obsidian Gold (default dark), Soft Clay (light), and Porcelain Violet (light). Theme selection stays on this browser and does not reset practice or keyboard preferences. Retired Glass Sky and Dark Neon values fall back to Obsidian Gold before the page paints. The landing page keeps its fixed marketing palette.
- **Optional Cloud Accounts & Sync (Supabase):** Guest mode works immediately with zero login required; signed-in users sync sessions, XP, and preferences across devices.
- **Protected Admin Dashboard (`/admin`):** Server-verified role checks for platform overview, user progress inspection, privacy-safe visitor analytics, and health monitoring.

## Local Development

```bash
npm install --legacy-peer-deps
npm run dev
```

Copy `.env.example` to `.env.local` and set your public Supabase project values (`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`).

## Scripts

- `npm run lint` — TypeScript check (`tsc --noEmit`)
- `npm test` — Complete regression suite; also used by CI
- `npm run build` — Production build to `dist/`

## Homepage and practice routes

`/` and `/index.html` show Home. The landing page's Start Typing actions open `/lessons` so learners can choose a lesson and level before entering practice. Lessons appear one per row within their curriculum sections. `/practice` still opens guest practice directly. Legacy `/#practice` links, lesson/stat/settings routes, and password recovery remain supported. The app logo returns Home. In-app navigation preserves an active drill and pauses its timer while Home is open. Home uses its own header/footer, SEO metadata, and fixed marketing palette without changing the saved app theme.

The homepage previews use HTML/CSS/SVG; they do not mount the Three.js hands or charts. Login and optional signup share the existing authentication modal, including email verification. Hosts must serve the SPA entry for direct routes (Cloudflare Pages' default SPA fallback supports this).

For release, deploy the updated `supabase/functions/track-analytics` allowlist (which accepts `home`) before publishing the rebuilt frontend. This landing-page change requires no database schema update. The separate backend migration requirements below still apply to the earlier fixes. Local implementation and `dist/` generation do not publish the site.

## Persistence and interaction behavior

New profiles start with empty history. Legacy `seed-*` examples are excluded from personal statistics, XP, and completed levels. Exact demo-only guest checkmarks are cleaned up; real passing attempts are preserved.

Practice history and pending uploads are no longer trimmed at 100 or 500 sessions. The visible recent log remains short, while full retained history supplies lifetime XP. Cloud history is fetched in ordered pages. Pending uploads remain queued until acknowledged, and settings uploads acknowledge only their own revision. User edits are saved locally before the network debounce; delayed work cannot move to another account.

Full local history uses browser storage, which has a finite quota. Practice persistence failures produce a visible notice rather than silently reporting success. Results already removed by older versions cannot be reconstructed from local storage; retained cloud rows can be fetched again.

Tab moves keyboard focus normally. The completion dialog handles its own R shortcut. Sign-in dialogs and open practice menus suspend the timer and falling tiles. Three.js is imported only when visible 3D hands are needed.

## Backend update for the November 12 fixes

Apply `supabase/migrations/20261112120000_tracking_budgets_and_mastery.sql` to your Supabase project **before** deploying the updated `track-analytics` and `admin-api` Edge Functions. The tracking function fails closed with HTTP 503 until its budget RPC is available. These local changes do not deploy the backend automatically.

The migration adds atomic global write budgets covering every tracking event and new visitor sessions, independently of client-selected IDs. Defaults are 300 requests and 60 new sessions per minute, plus 20,000 requests and 2,000 new sessions per UTC day. Review those constants as genuine traffic grows. No IP addresses are collected for rate limiting. Exhausted budgets return HTTP 429 and do not interrupt practice.

Admin completion counts use the same 80% accuracy threshold as learner progress and exclude custom drills. Existing migration files are preserved; the new migration replaces the affected aggregate function.

`keyflow/` is a separate prototype with its own entry point and curriculum. It is not part of the root Cloudflare deployment. Its lesson checks can be run with `node --test keyflow/tests/lessons.test.js`.
