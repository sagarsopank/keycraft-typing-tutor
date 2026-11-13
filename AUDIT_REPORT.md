# KeyCraft Typing Tutor — Complete Project Audit & Improvement Review

**Project Directory:** `C:\Users\Administrator\Desktop\Keycraft Typing Bakcups`  
**Audit Scope:** Full Read-Only Static Codebase Audit, Architecture/Security/Accessibility/Performance Review, Test Suite Execution, and Live Headless Chrome CDP Browser Inspection (`npm run dev` & `vite preview`).  
**Audit Date:** 2026-11-11  
**Workspace Constraint:** Zero existing source, config, database, or asset files were modified, deleted, or rewritten during this audit.

---

## 1. Executive Summary

KeyCraft Typing Tutor is a well-structured React 19 + TypeScript + Vite 8 + Tailwind CSS v4 Single Page Application paired with an optional Supabase cloud sync, analytics, and admin backend. All **29 / 29** existing unit tests pass, `tsc --noEmit` exits cleanly, `npm audit` reports **0** known vulnerabilities across 306 dependencies, and live multi-viewport Chrome DevTools inspection shows **0** horizontal overflow, **0** uncaught exceptions, and **0** console/network errors from `360px` to `1920px`.

At the same time, deep inspection uncovered **12 confirmed functional, data-integrity, accessibility, and UX bugs** plus significant bundle/architectural improvement opportunities:

1. **Silent Data Loss on Final-Character Drill Completion (`src/App.tsx:757-764`):** Completing a drill by typing the final character omits arguments 7 and 8 (`correctChars` and `totalKeystrokes`) when calling `recordCompletedSession(...)`, writing `0` and `0` to `PracticeSession` and Postgres `practice_sessions` (unlike timer expiration or Speed Rush error completion).
2. **Backwards Seed Chart Trend (`src/utils/historyStorage.ts:5-45`, `src/pages/StatsPage.tsx:114-118`):** `SEED_SESSIONS` stores `[34, 38, 41]` oldest-first while `saveSessionToStorage` prepends newest-first. `StatsPage` unconditionally calls `.reverse()` without sorting by timestamp, drawing a declining `41 -> 38 -> 34` graph labeled *"Earlier Sessions → Latest Session"* for new users.
3. **Timer Keeps Ticking on Window Blur (`src/App.tsx:378-385`, `988-997`):** Verified live in Chrome (`00:01` → `00:02` after `window.blur`). Switching windows/apps leaves the WPM timer running while Practice is unfocused.
4. **Misleading Stats Overview Cards & Lost Weak-Keys State (`src/App.tsx:223-224`, `src/pages/StatsPage.tsx:240-318`):** `/stats` KPI cards (`Net Speed`, `Accuracy`, `Max Streak`, `Time Typed`) bind to the unstarted live Practice buffer (`0 WPM`, `100%`, `0`, `0s`) alongside historical `Best Speed` (`41`) and `Tests Taken` (`3`). `troubledKeys` is only React state and resets to `{}` on reload.
5. **100-Session Cap Drops Level Checkmarks in a 110-Level Curriculum (`src/utils/historyStorage.ts:104`, `src/pages/LessonsPage.tsx:36-41`):** `saveSessionToStorage` retains only 100 local records for a 110-level (`11 × 10`) course and marks any recorded attempt (regardless of accuracy) as completed.
6. **WCAG AA Color Contrast Failures on Soft Clay & Glass Sky (`src/pages/StatsPage.tsx:164, 176, 459, 606, 613, 683, 691`):** Hardcoded `text-amber-400` (`1.40:1`) and `text-emerald-600` (`2.97:1`) on Soft Clay `#E6E6FA` cards, plus `text-rose-600` on `bg-rose-50` (`4.12:1`) and Glass Sky muted text (`4.28:1`), fail WCAG 2.1 AA (`4.5:1`).
7. **Speed Rush Completion Skips `+50` XP Bonus (`src/App.tsx:816-843`):** Finishing a drill buffer via an error key in `speed` mode records the session without awarding the `+50` completion XP.
8. **Missing Focus Trap, Focus Restoration, and Broken `R` Shortcut in Modals (`src/App.tsx:883-909`, `CompletionModal.tsx:62-72`, `AuthModal.tsx:180-191`):** Keyboard `Tab` escapes behind open modals, `CompletionModal` ignores `Escape`, and `App.tsx:892` blocks the `Redo (R)` shortcut when focus is inside `[role="dialog"]`.
9. **Virtual Keyboard Shift Auto-Bypass (`src/components/KeyboardChassis.tsx:81`):** Clicking an unshifted virtual key automatically converts to shifted characters whenever `activeKeyInfo.shiftId` is truthy.
10. **Orphaned Navigation for `/about`, `/privacy`, `/terms`, `/contact` & Instant Unconfirmed History Wipe (`src/pages/StatsPage.tsx:627-635`, `Header.tsx`):** Legal/support pages exist in `App.tsx:1299-1302` and `public/sitemap.xml` with zero clickable links inside the UI; `"Reset History"` wipes guest history with zero confirmation.
11. **87px SVG Hands Overhang & Tiny Mobile Keycap Targets (`src/components/HandsOverlay.tsx:135-141`, `KeyboardChassis.tsx:321-352`):** At `1366×768` laptops, the `744×435` hands SVG overflows the `350px` keyboard wrapper by `87px`, causing a vertical scrollbar (`scrollHeight: 803px`); at `360×740`, the 4-row wrapped header is `190px` tall and virtual keys shrink to `19px` height.
12. **Dead Code, Unused Heavy Dependencies & Eager Vendor Chunks (`package.json`, `vite.config.ts`, `src/App.tsx`):** `@google/genai`, `express`, `dotenv`, `StatsBar.tsx`, `AdSlot.tsx`, `showFingerGuideLine`, `.keyboard-scaler`, and Google Font `Lora` are unused, while `vendor-supabase` (`205.75 KB`) and `vendor-motion` (`122.31 KB`) load eagerly on initial Practice load.

---

## 2. Technology Stack & Architecture Overview (Phase 1)

### Stack & Versions (`package.json`, `vite.config.ts`, `tsconfig.json`)
- **UI Framework:** React `^19.0.1`, React DOM `^19.0.1` (`src/main.tsx:6-9` mounts `<ThemeProvider><App /></ThemeProvider>`)
- **Language & Build:** TypeScript `^7.0.2` (`npm run lint` runs `tsc --noEmit`), Vite `^8.3.0`, `@vitejs/plugin-react` `^6.1.1`, `@tailwindcss/vite` `^4.3.3` + `tailwindcss` `^4.3.3`
- **Animations & Icons:** `motion` `^12.23.24` (Motion React), `lucide-react` `^0.546.0`, `canvas-confetti` `^1.9.4`
- **Backend / Auth / Sync / Analytics:** `@supabase/supabase-js` `2.119.0` (PKCE client in `src/lib/supabase/client.ts`), Supabase Edge Functions (`supabase/functions/track-analytics/index.ts`, `supabase/functions/admin-api/index.ts`), PostgreSQL schema (`supabase/migrations/20261110091500_initial_keycraft_schema.sql`, `...092000...`, `...110500...`), optional Google Analytics 4 (`src/services/ga4Service.ts`), optional Google AdSense (`src/services/adsService.ts`)
- **Test Runner & CI/Hosting:** `node:test` via `tsx` `^4.21.0`; Cloudflare Pages (`public/_headers`, `wrangler pages deploy`); GitHub Actions (`.github/workflows/deploy.yml`)
- **Unused / Template Leftover Packages:** `@google/genai` (`^2.4.0`), `express` (`^4.21.2`), `dotenv` (`^17.2.3`), `@types/express` (`^4.17.21`); both `package-lock.json` and `bun.lock` exist in root.

### How Core Components Communicate
1. **Routing & SEO (`src/App.tsx:115-191`, `src/utils/seo.ts`):** Client-side `History.pushState` / `popstate` router maps `/`, `/lessons`, `/stats`, `/settings`, `/about`, `/privacy`, `/terms`, `/contact`, `/admin`, `/reset-password`, and fallback `/404` (`not-found`), dynamically updating `<title>`, meta description/robots, canonical URL, Open Graph tags, and GA4 page views. Non-practice tabs lazy-load via `React.lazy` + `Suspense`.
2. **Themes (`src/context/ThemeContext.tsx`, `src/utils/themeStorage.ts`, `index.html:76-88`):** Synchronous pre-paint inline script sets `data-theme` (`dark-neon`, `glass-light`, `claymorphism`) on `<html>` from `localStorage['keycraft_ui_theme_v1']` before React hydrates. `ThemeProvider` broadcasts `{ theme, isDarkNeon, isClay, setTheme, toggleTheme }` to `Header`, `ThemeSwitcher`, `SettingsPage`, and workspace views.
3. **Typing Loop (`src/App.tsx:249-985`, `src/utils/typingLogic.ts`, `src/data/lessons.ts`, `src/data/keyboard.ts`):**
   - `App.tsx` attaches a global `window` `keydown` / `keyup` listener (`lines 871-985`) and mirrors critical typing counters in `useRef`s (`cursorIndexRef`, `charStatesRef`, `correctCountRef`, `totalKeystrokesRef`, `errorCountRef`, `startTimeRef`, `pausedElapsedMsRef`) to avoid stale closures during rapid keystrokes.
   - Lessons (`11` lessons × `10` levels = `110` levels in `src/data/lessons.ts`) alternate between `tiles` (8-character horizontal strip) and `column-drop` (4-lane waterfall aligned to QWERTY X coordinates in `TypingDisplay.tsx`). `ensureQueueBuffer` (`App.tsx:559-578`) appends `repeatBlocks` whenever `<= 16` chars remain before `Math.max(minDurationSeconds, timeLimit)` expires (with `minDurationSeconds = 90`).
   - `KeyboardChassis.tsx` renders 5 rows (`61` keys from `KEYBOARD_ROWS`) scaled inside a `744×350` wrapper and overlays `HandsOverlay.tsx` (`744×435` SVG) driven by `getKeyInfoForChar(activeCharObj?.char)`.
   - Audio feedback runs through the Web Audio synthesizer `soundEngine` (`src/utils/soundEngine.ts`) across 5 profiles (`tactile`, `clicky`, `thock`, `gentle`, `soft`).
4. **Persistence & Sync (`src/hooks/useAuth.ts`, `src/hooks/useCloudSync.ts`, `src/services/syncService.ts`, `src/utils/cloudStorageCache.ts`):**
   - Guest history (`typing_tutor_sessions_v2`, seeded with `3` demo sessions `seed-1..3` once if null) and settings (`typing_tutor_settings_v1`) live in `localStorage`.
   - Signed-in users use per-UID localStorage caches (`keycraft_sessions_<uid>`, `keycraft_pending_sync_<uid>`, `keycraft_settings_<uid>`, `keycraft_pending_settings_<uid>`), uploading genuine non-seed sessions in chunks of 100 via idempotent upsert `(user_id, client_session_id)` and reconciling settings by `updatedAt` timestamp.

---

## 3. Project Health Score (1–10 Audit Assessment)

> *Note: Scores below reflect architectural, code, UX, accessibility, and live browser audit assessments from this review—not automated SLA guarantees.*

| Category | Score | Rationale |
| --- | --- | --- |
| **Functionality** | **7.5 / 10** | Core character typing, Backspace, line-wrap slack, 3 practice modes, audio synthesis, and offline/cloud queue work reliably; lowered by dropped `correctChars`/`totalKeystrokes` on final-char completion, timer continuing on `window.blur`, missing Speed Rush completion XP, backwards seed WPM chart, and unpersisted `troubledKeys`. |
| **Code Quality** | **6.5 / 10** | Domain utilities (`typingLogic.ts`, `syncService.ts`, `seo.ts`) are modular and unit-tested, and `tsc --strict` only flags 2 unused imports. Lowered significantly by a monolithic 1,345-line `App.tsx`, unused npm dependencies, dead components/props (`StatsBar`, `AdSlot`, `showFingerGuideLine`), and disabled strict TS compiler checks. |
| **UI Design** | **8.0 / 10** | Strong visual polish across Dark Neon, Glass Sky, and Soft Clay with cohesive card geometry, keyboard lighting, and icon-driven minimal Settings. Deducted for `StatsPage`/`LessonsPage` Clay theme fallback spots (`emerald-50`, `#08254B`, Dark Neon buttons on Contact/404) and WPM chart alignment/contrast. |
| **UX** | **6.5 / 10** | Immediate guest typing onboarding and clean Practice focus are great; however, beginners hit unstarted `0 WPM` cards on `/stats`, no focus/pause indicator or pause-on-blur protection, no confirmation before `"Reset History"`, no clickable header/footer links to `/about`/`/privacy`/`/terms`/`/contact`, and shrinking 19px mobile keys. |
| **Responsive Design** | **7.0 / 10** | **0px** horizontal overflow across all 8 tested viewports (`1920px` down to `360px`). Lowered by 190px header wrapping at `360–390px`, `87px` SVG hand cuff clipping/scrollbar at `1366×768`, truncated `"J, F, and ..."` badge title at `360px`, and `19px` key touch targets on narrow phones. |
| **SVG & Icons** | **7.5 / 10** | Crisp Lucide SVG icons, clean custom `favicon.svg` & `og-image.svg`, and responsive articulated 10-finger `HandsOverlay`. Lowered by hardcoded `viewBox` vs dynamic `px` wrapper height (`435` vs `350` = `87px` overhang), theme-dependent border inset variance (`17.5px` vs `18px`), hardcoded `L_THUMB` Space mapping, and unscaled `HandsOverlay` SVG filter/mask IDs. |
| **Performance** | **7.0 / 10** | Good typing-hotpath ref discipline (`useRef` avoids async closures) and route-level code splitting for secondary pages. Lowered by eager loading of `vendor-supabase` (`205.75 KB`) and `vendor-motion` (`122.31 KB`) on initial Practice load, `flatChars` array re-allocations during queue extension, inline CSS transitions on rapid keystrokes (`keycap` `transition-all`), and 6 Google Font families (including unused `Lora`). |
| **Accessibility** | **5.5 / 10** | Positive `aria-live`, `aria-current`, `aria-pressed`, `role="switch"`, high-contrast mode, and `#6D28D9` focus outlines in Clay; dragged down by severe WCAG AA contrast failures (`1.40:1`, `2.97:1`, `3.49:1`, `4.12:1`, `4.28:1`), missing modal focus traps/restoration, root `select-none`, non-functional `Dyslexic Font` CSS fallback (`Comic Sans MS`), and missing pause/idle announcements. |
| **Security** | **8.0 / 10** | Strong Supabase posture: RLS on all tables, server-verified JWT + `user_roles` check in `admin-api`, `sb_secret` isolation, parameterized queries, privacy-safe analytics, and `0` npm audit vulnerabilities. Lowered by missing `Content-Security-Policy` header in `public/_headers`, wildcard CORS `'*'` on Edge Functions, hardcoded personal email in committed SQL migration, and in-memory Edge Function aggregation (`admin-api`) risking resource DoS at scale. |
| **Maintainability** | **6.5 / 10** | Good existing test suite (29 unit tests) and documentation; harmed by `1,345`-line `App.tsx`, manual inline multi-theme ternary branching duplicated across 15+ files instead of semantic CSS tokens, `.aistudio/` 6.22 MB repo bloat, dual lockfiles (`bun.lock` + `package-lock.json`), and `"strict": true` disabled in `tsconfig.json`. |

---

## 4. Confirmed Bugs (Phase 2 & Live Verification)

### BUG-01 — Normal Character Drill Completion Saves `correctChars = 0` & `totalKeystrokes = 0`
- **Severity:** High
- **Affected File:** `src/App.tsx:757-764` (definition at `lines 325-355`; sibling call sites at `lines 406-415` and `832-841`)
- **Description:** `recordCompletedSession` defines optional parameters `correctChars = 0` and `keystrokesTotal = 0`. Both timer-expiration completion (`lines 406-415`) and wrong-key/Speed Rush completion (`lines 832-841`) pass all 8 arguments. However, happy-path final-character completion (`lines 757-764`) only passes 6 arguments.
- **Steps to Reproduce:**
  1. Select `Time: Min 90s (Open)` or type past `90s` until the final character in `activeLines` is entered accurately.
  2. Inspect the resulting `PracticeSession` in `localStorage['typing_tutor_sessions_v2']` or Postgres `public.practice_sessions`.
- **Expected Behavior:** `correctChars` reflects `correctCountRef.current` and `totalKeystrokes` reflects `newTotalKeystrokes`.
- **Actual Behavior:** Both default to `0` (`correct_chars: 0, total_keystrokes: 0`).
- **Root Cause:** Omitted 7th and 8th arguments in the `recordCompletedSession(...)` call at `src/App.tsx:757-764`.
- **Recommended Solution:** Pass `correctCountRef.current, newTotalKeystrokes` as arguments 7 and 8 (or construct `PracticeSession` from current refs inside a single completion helper shared across all 3 completion branches so parameters cannot drift).

---

### BUG-02 — Window Blur / Alt-Tab Does Not Pause Active Practice Timer
- **Severity:** High
- **Affected File:** `src/App.tsx:378-385`, `988-997`
- **Description:** Pressing a key starts the active typing clock (`startTimeRef.current = Date.now()`). If the user switches applications, minimizes the browser, or clicks outside (`window.blur`), `isFocused` becomes `false` (`line 989`), yet the timer `useEffect` (`line 379`) only checks `(!isPlaying || isScreenComplete || activeTab !== 'practice')`.
- **Steps to Reproduce (Verified in Chrome CDP `task-1949`):**
  1. Open Practice and type `'j'` so the clock starts (`00:01 / 01:30`).
  2. Dispatch `window.blur` (`isFocused` toggles `false`).
  3. Wait `1.6s`.
- **Expected Behavior:** Active typing timer pauses on `window.blur` / `document.visibilityState === 'hidden'` (preserving accurate Net WPM and preventing timed drills from expiring while away) and displays a clear *"Paused — Click here or press any key to resume"* banner.
- **Actual Behavior (Observed):** Timer kept ticking to `00:02 / 01:30` (`keptTickingWhileBlurred: true`).
- **Root Cause:** `isFocused` (and `visibilitychange`) is excluded from the timer pause condition at `src/App.tsx:379`.
- **Recommended Solution:** Track `isPaused` / `isFocused` & `document.hidden` inside the timer `useEffect` so losing focus accumulates elapsed time into `pausedElapsedMsRef.current` and clears `startTimeRef.current = null` until the next valid keypress or click-to-focus.

---

### BUG-03 — WPM Progression Chart Reverses Chronological Order for Seed Sessions (`41 → 38 → 34` Decline)
- **Severity:** High
- **Affected Files:** `src/utils/historyStorage.ts:5-45, 84-90, 104`; `src/pages/StatsPage.tsx:114-118`
- **Description:** New guest visitors receive 3 realistic progressive seed sessions (`seed-1`: `-2 days`, WPM `34`; `seed-2`: `-1 day`, WPM `38`; `seed-3`: `-3 hours`, WPM `41`). In `historyStorage.ts:88`, `SEED_SESSIONS` is stored oldest-first, whereas `saveSessionToStorage` (`line 104`) prepends new sessions newest-first. `StatsPage.tsx:115` assumes `practiceHistory` is always newest-first and blindly executes `[...practiceHistory].reverse()`.
- **Steps to Reproduce (Verified in `audit-clay-stats.png`):**
  1. Clear `localStorage` and open `/stats`.
  2. Inspect *"Speed Progress Over Time (WPM)"* chart.
- **Expected Behavior:** Chart plots chronologically by `timestamp` from left (`Earlier Sessions`: `34 WPM`) upward to right (`Latest Session`: `41 WPM`).
- **Actual Behavior (Observed in `audit-clay-stats.png`):** Chart plots left-to-right **`41 → 38 → 34`**, showing an inverted downward curve.
- **Root Cause:** `SEED_SESSIONS` order (`oldest → newest`) conflicts with `saveSessionToStorage` prepend order (`newest → oldest`), and `StatsPage.tsx:115` reverses array index order instead of sorting by `timestamp`.
- **Recommended Solution:** Sort `practiceHistory` explicitly by `a.timestamp - b.timestamp` inside `StatsPage.tsx:114-118` (`slice(-10)` after ascending timestamp sort) and also order `SEED_SESSIONS` newest-first `[seed-3, seed-2, seed-1]` so `Recent Practice Log` consistently shows newest at top too.

---

### BUG-04 — Speed Rush Final-Character Completion Omits `+50` Completion XP Bonus
- **Severity:** Medium
- **Affected File:** `src/App.tsx:816-843` (compare `lines 744-764`)
- **Description:** Completing the final character of a level cleanly awards `xpDelta += 50`, updates `xp`, and plays `triggerXpBonusAnim(1200)` (`lines 744-749`). Completing the final character via a mistake in `speed` mode (`lines 816-842`) opens `CompletionModal` and saves the session **without** adding the `50` completion XP to `sessionXpRef.current` or `xp`.
- **Steps to Reproduce:** Select `Mode: Speed Rush`, reach the final character of `activeLines` after `minDurationSeconds`, and press an incorrect key.
- **Expected Behavior:** Drill completion awards the same `+50` completion XP (or clearly documented rule) and keeps `sessionXpRef.current` and header `XP` consistent.
- **Actual Behavior:** Header `XP` and saved `xpEarned` exclude the completion bonus.
- **Root Cause:** Duplicate completion logic in `src/App.tsx:735-764` vs `816-842` omitted the XP award lines.
- **Recommended Solution:** Extract a single `finalizeCompletedDrill(durationSec, bonusXp)` helper invoked by character completion, Speed Rush completion, and countdown expiration.

---

### BUG-05 — Stats Page Top KPI Cards Display `0 WPM / 0s / 0 Streak` & `troubledKeys` Vanishes on Reload
- **Severity:** Medium
- **Affected Files:** `src/App.tsx:223-224, 425-454`; `src/pages/StatsPage.tsx:40, 240-318, 490`
- **Description:** Navigating to `/stats` before typing in the current session (or after a reload) displays `Net Speed: 0`, `Accuracy: 100%`, `Max Streak: 0`, `Time Typed: 0s` directly alongside `Best Speed: 41` and `Tests Taken: 3` (verified in `audit-clay-stats.png` & `audit_browser.cjs`). Meanwhile `troubledKeys` (`App.tsx:223`) is stored only in React component state and resets to `{}` on page refresh or sign-in/out.
- **Steps to Reproduce (Verified in Chrome):**
  1. Open KeyCraft cleanly (or complete a session and refresh `/stats`).
  2. Observe the 6 KPI cards and *Troubled Keys Matrix*.
- **Expected Behavior:** `/stats` summary cards represent meaningful historical/latest-session KPIs (or explicitly label *"Current Session"* vs *"Historical Avg / Latest"*) and troubled-key counts persist in `localStorage` (and optionally cloud) across reloads.
- **Actual Behavior (Observed):** Cards show `0 | 100% | 41 | 0 | 0s | 3`; *Troubled Keys Matrix* shows *"Zero Error Hotspots!"* immediately upon page reload even after prior mistakes.
- **Root Cause:** `StatsPage` reads transient live-buffer `stats` props for 4 of 6 cards and `troubledKeys` has no storage backing.
- **Recommended Solution:** Show historical averages / latest completed session on `/stats` when `stats.elapsedSeconds === 0` (or add a toggle *"All-Time Overview"* vs *"Active Drill"*), and persist aggregated `troubledKeys` in `localStorage` cleanly capped per key.

---

### BUG-06 — `LessonsPage` Completion Checkmarks Evict Oldest Levels After 100 Sessions & Ignore Accuracy
- **Severity:** Medium
- **Affected Files:** `src/utils/historyStorage.ts:104`; `src/pages/LessonsPage.tsx:36-41, 124-129, 227`
- **Description:** The curriculum contains `110` levels (`11` lessons × `10` levels). `saveSessionToStorage` truncates local history to `.slice(0, 100)`. Furthermore, `LessonsPage` derives completion strictly from presence of `lessonId-levelNumber` in `practiceHistory` with zero accuracy or completion-type validation.
- **Steps to Reproduce:** Record >100 sessions (e.g., completing all 110 levels or replaying drills). Inspect Lesson 1 Level 1 checkmark in `/lessons`.
- **Expected Behavior:** Completed level progress (`lessonId-levelNumber` badges) persists independently of the rolling 100-entry recent log, and requires a pass threshold (e.g., minimum accuracy or time/character threshold).
- **Actual Behavior:** Checkmarks beyond session #100 vanish from the 100-item log; a session ending at 20% accuracy marks a level green/complete.
- **Root Cause:** Coupling long-term curriculum mastery state solely to a bounded `.slice(0, 100)` session array.
- **Recommended Solution:** Persist a lightweight monotonic `completedLevels` map (`{ [key]: { bestWpm, bestAccuracy, completedAt } }`) derived from all sessions before truncation (and synced from up to 500 cloud sessions when authenticated).

---

### BUG-07 — Virtual Keyboard Auto-Shifts Keys When Target Wants Shift & `CapsLock` Is Non-Interactive
- **Severity:** Medium
- **Affected File:** `src/components/KeyboardChassis.tsx:72-100` (specifically lines `77-81`)
- **Description:** Clicking an on-screen key runs `const useShift = isVirtualShiftActive || Boolean(activeKeyInfo.shiftId);`. If a custom drill or future passage expects `'A'` or `'?'`, clicking unshifted `a` or `/` on-screen sends `'A'` or `'?'` automatically without touching `Shift`. Additionally, clicking virtual `CapsLock` is ignored (`NON_CHAR_KEY_IDS`), even though it renders an active LED indicator.
- **Steps to Reproduce:** Inspect `KeyboardChassis.tsx:77-81`. Whenever `activeKeyInfo.shiftId` is non-null, clicking any virtual key treats Shift as pressed.
- **Expected Behavior:** Virtual Shift depends strictly on `isVirtualShiftActive` (toggled via on-screen Shift keys), reinforcing real Shift discipline.
- **Actual Behavior:** On-screen typing ignores whether the user toggled Shift whenever `activeKeyInfo.shiftId` is set.
- **Root Cause:** `|| Boolean(activeKeyInfo.shiftId)` convenience shortcut in `src/components/KeyboardChassis.tsx:81`.
- **Recommended Solution:** Change line 81 to `const useShift = isVirtualShiftActive;` (optionally toggling Shift or hinting visibly when needed, and supporting CapsLock toggle if clicked on virtual keyboard).

---

### BUG-08 — `AuthModal` & `CompletionModal` Lack Focus Trapping, Initial Focus & Modal Shortcut Isolation
- **Severity:** Medium
- **Affected Files:** `src/App.tsx:883-909`; `src/components/CompletionModal.tsx:62-72`; `src/components/auth/AuthModal.tsx:180-191`
- **Description:** Both dialogs render `role="dialog" aria-modal="true"` overlays without moving keyboard focus inside on open, trapping `Tab`/`Shift+Tab` inside dialog boundaries, or restoring focus when closed. Meanwhile in `App.tsx:892`, any keydown from inside `[role="dialog"]` returns early *before* checking `if (isScreenComplete)` (`lines 898-909`), which disables the advertised `Redo (R)` shortcut if a user focused a button inside `CompletionModal`. `CompletionModal` also lacks `Escape` dismissal.
- **Steps to Reproduce:** Trigger `AuthModal` or `CompletionModal`, press `Tab` repeatedly, then press `R` while focus rests on `"View Full Stats Dashboard"`.
- **Expected Behavior:** Initial focus moves into the modal, `Tab`/`Shift+Tab` wraps inside the modal, `Escape` closes it, focus returns to the trigger element on close, and `Redo (R)` works reliably (when not typing in inputs).
- **Actual Behavior:** Focus escapes behind the modal backdrop onto `<header>` links; `R` is swallowed by `targetEl?.closest?.('[role="dialog"]')` at `App.tsx:892`.
- **Root Cause:** No shared accessible `<Modal>` focus-trap hook/wrapper and ordering of the `[role="dialog"]` guard before `isScreenComplete` in `App.tsx:892`.
- **Recommended Solution:** Extract a reusable `useDialogFocusTrap(isOpen, containerRef, onClose)` hook for `AuthModal`, `CompletionModal`, and `AdminUserDetailModal`; handle `isScreenComplete` shortcuts inside `CompletionModal` (or exclude `CompletionModal` from the early skip on non-input elements).

---

### BUG-09 — Verified WCAG AA Contrast Failures in `StatsPage` Across `Soft Clay` & `Glass Sky`
- **Severity:** Medium
- **Affected Files:** `src/pages/StatsPage.tsx:164-169, 176, 459, 606, 613, 683, 691`
- **Description:** Chrome 2D canvas pixel sampling (`task-1949`) measured multiple normal-sized text elements falling well below the `4.5:1` WCAG 2.1 AA threshold:
  - `Soft Clay`: `text-amber-400` (`rgb(255,185,0)`) on `#E6E6FA` (`"3 Days Active"`, `"+68 XP"`, `"+74 XP"`, `"+80 XP"` at `lines 613, 691`) = **`1.40 : 1`**
  - `Soft Clay`: `text-emerald-600` (`rgb(0,153,102)`) on `#E6E6FA` (`"96%"`, `"97%"`, `"98%"` at `lines 606, 683`) = **`2.97 : 1`**
  - `Soft Clay`: `text-rose-600` on `bg-rose-50` (`"1 Keys"` badge at `line 459`) = **`4.12 : 1`**
  - `Soft Clay`: `text-[#6D28D9]` on `#FDBCB4` (`"Focus on Accuracy"` at `line 233`) = **`4.41 : 1`**
  - `Glass Sky`: `Typing Mastery Dashboard` (`#087bee` on `#dceeff`, `line 176`) = **`3.49 : 1`**; `kc-muted` (`#64748b` on `#EAF4FF`, `line 164`) = **`4.28 : 1`**.
- **Steps to Reproduce:** Open `/stats` under `Soft Clay` or `Glass Sky` and sample foreground/background RGB pairs.
- **Expected Behavior:** >= `4.5:1` contrast for all body/label text across all themes.
- **Actual Behavior:** Amber XP/streak numbers (`1.40:1`) and emerald accuracy figures (`2.97:1`) are faint against pastel lavender `#E6E6FA`.
- **Recommended Solution:** Replace hardcoded `text-amber-400` / `text-emerald-600` / `text-rose-600` with theme-aware semantic tokens (`isDarkNeon ? 'text-[#FFD43B]' : isClay ? 'text-[#92400E]' : 'text-amber-700'`, `isClay ? 'text-[#065F46]'`, `isClay ? 'text-[#9F1239]'`), darken `.kc-muted` in Glass Sky from `#64748b` to `#475569` (`>= 6.3:1` on `#EAF4FF`), and darken Glass `.kc-badge-accent` text from `#087bee` to `#0369a1`/`#075985`.

---

### BUG-10 — Destructive `"Reset History"` Lacks Confirmation & `/about`, `/privacy`, `/terms`, `/contact` Have No UI Links
- **Severity:** Medium
- **Affected Files:** `src/pages/StatsPage.tsx:627-635`; `src/hooks/useCloudSync.ts:278-285`; `src/App.tsx:1299-1302`; `src/components/Header.tsx`
- **Description:**
  1. Clicking `"Reset History"` (`StatsPage.tsx:628`) immediately wipes `typing_tutor_sessions_v2` and resets guest XP to `250` with no confirmation prompt or undo toast. Signed-in users receive `onClearHistory={undefined}` (`App.tsx:1250`) and have no history clear/manage option at all.
  2. While `AboutPage`, `PrivacyPolicyPage`, `TermsPage`, `ContactPage` exist in `App.tsx`, `seo.ts`, and `public/sitemap.xml`, zero navigation elements in `Header.tsx` or any active screen link to them (a user clicking through the app can never discover Privacy Policy, Terms, About, or Contact).
- **Root Cause:** Confirmation state was omitted from `Reset History`, and removing the old SEO footer left legal/info pages reachable only by direct URL entry.
- **Recommended Solution:** Add a 2-step confirmation popover/modal for `"Reset History"` and restore a clean, compact single-line micro-footer (only `About • Privacy • Terms • Contact` links) at the bottom of `<div id="root > div">` or inside `AccountMenu`/`Header` overflow without the heavy SEO FAQ wall.

---

### BUG-11 — `StatsPage` `"1 Keys"` Grammar Bug, Incomplete Soft Clay Styling in Secondary Cards & Unselectable Text
- **Severity:** Low
- **Affected Files:** `src/App.tsx:1005`; `src/pages/StatsPage.tsx:459-527`; `src/pages/LessonsPage.tsx:104-140`; `src/pages/ContactPage.tsx:243`; `src/pages/ResetPasswordPage.tsx:102, 122, 200`; `src/pages/NotFoundPage.tsx:32`
- **Description:**
  - `src/App.tsx:1005` applies `select-none` to the entire app container, blocking copy/paste on `/lessons`, `/stats`, `/settings`, `/not-found`, and modal copy unless explicitly overridden with `select-text`.
  - `StatsPage.tsx:462` renders `{troubledKeysList.length} Keys` (printing `"1 Keys"` or `"0 Keys"`).
  - `LessonsPage.tsx:108` (`bg-[#08254B]`) and `line 138` (`bg-gradient-to-br from-white via-[#eff6ff] ... border-[#087bee]`), `StatsPage.tsx:474` (`bg-emerald-50/70`), and `ContactPage`/`ResetPasswordPage`/`NotFoundPage` primary buttons (`from-[#00B8FF] to-[#087BFF]`) do not have `isClay` branches, creating stark dark-blue/neon artifacts inside Soft Clay.
- **Recommended Solution:** Move `select-none` strictly onto interactive Practice elements (`TypingDisplay`, `KeyboardChassis`, pill buttons) rather than the app root; pluralize `key`/`keys`; add `isClay` styling branches cleanly to `LessonsPage`, `StatsPage`, `ContactPage`, `ResetPasswordPage`, and `NotFoundPage`.

---

### BUG-12 — Cloud-Synced `analyticsOptOut` Is Uploaded to Postgres but Never Restored on Another Device
- **Severity:** Low (Privacy / Cloud Sync Consistency)
- **Affected Files:** `src/services/syncService.ts:104, 109-136, 354-381`; `src/hooks/useCloudSync.ts:146-149`
- **Description:** `toDbSettingsRow` uploads `analytics_opt_out: isAnalyticsOptedOut()` (`syncService.ts:104`) and `fromDbSettingsRow` parses `analyticsOptOut: Boolean(row.analytics_opt_out)` (`line 134`). However, `syncOnAuthenticatedSession` (`lines 354-381`) never extracts or returns `analyticsOptOut` in its result object, and `useCloudSync.ts:146-149` only applies `res.settings`, never syncing `setAnalyticsOptOut(cloudEntry.analyticsOptOut)`.
- **Expected Behavior:** Toggling Analytics Opt-Out while signed in restores that opt-out preference on another browser/device upon login.
- **Actual Behavior:** Cloud `analytics_opt_out` column is write-only on the client sync path.
- **Recommended Solution:** Return `analyticsOptOut` from `syncOnAuthenticatedSession` when cloud settings win conflict resolution and invoke `setAnalyticsOptOut` + refresh `SettingsPage` state.

---

## 5. UI/UX Improvement Report (Phase 3 & Phase 6)

| Screen / Component | Current Problem | Why It Matters | Recommended Improvement | Expected UX Benefit |
| --- | --- | --- | --- | --- |
| **Practice Desk (`TypingDisplay.tsx`, `App.tsx`)** | No visible *"Paused"* badge or *"Click or press any key to resume"* hint when `!isFocused`; no manual Pause button; `Tab` restarts silently with no hint chip | Beginners who accidentally click outside or hit `Tab` don't understand why typing stops or why progress reset | Show a subtle translucent status pill (`Paused — press any key` when `!isFocused`) + small clickable Reset (`Tab`) / Pause button in the Practice top bar | Immediate feedback, zero confusion for beginners, prevents accidental focus-loss stalls |
| **Practice Header (`Header.tsx:74-272`)** | Wraps to 3–4 rows (`190px` tall) on `360–390px` screens, pushing the keyboard far down; uses brand `"Typing Tutor"` instead of `"KeyCraft"` (different from page titles & About/Privacy/Contact) | Wastes >25% of mobile viewport height and creates inconsistent brand naming between header and docs/SEO | Compact mobile header (single-row top bar + horizontal scrollable / single compact nav pill strip ~`100px` total) and align brand subtitle/title cleanly (`KeyCraft` / `Typing Tutor`) | +80–90px more vertical breathing room on phones; consistent brand recognition |
| **Settings Page (`SettingsPage.tsx:314, 409, 541`)** | When `Show Hands` is toggled OFF or `Key Sounds` is OFF, Opacity/Tone/Profile/Volume controls completely disappear cleanly, **but** no `Test` error sound button exists and `Opacity`/`Volume` changes emit no feedback; `volume` slider min is `0.1` instead of `0` | Users sliding volume all the way left might expect mute (`0%`) rather than stopping at `10%` (`min="0.1"`) | Keep `Key Sounds` switch for muting or allow `0` volume to auto-disable sound; keep compact cards consistent in height across both columns | Predictable audio control matching OS slider mental models |
| **Stats Page (`StatsPage.tsx:240-318, 628`)** | First 4 metric cards display `0` on reload; `Speed Progress Over Time` omits Y-axis scale / tooltip on hover/focus; `Reset History` has no confirmation | Confuses returning learners into thinking their speed dropped to `0 WPM` or losing history from a misclick | Display historical `Latest / Avg WPM` by default with clear micro-labels; add `<svg>` hover/focus tooltips showing date, lesson, WPM & accuracy; guard `Reset History` with confirmation | Trustworthy progress feedback and zero accidental data loss |
| **Stats & Lessons Empty / Loading States (`App.tsx:1211-1219`)** | `Suspense` fallback renders tiny `"Loading view..."` text pill; `/stats` chart shows plain text if `<2` sessions | Flashing plain text feels unfinished during lazy chunk fetch | Render a lightweight skeleton card matching header + 2-column grid dimensions during lazy load | Perceived instantaneous transitions and reduced layout shift |
| **Lazy/Orphaned Legal & Info Pages (`AboutPage`, `PrivacyPolicyPage`, `TermsPage`, `ContactPage`)** | Completely unreachable via UI links; `AboutPage.tsx:79` still says *"3 keyboard themes (Glass, Marble, Classic)"* omitting Interface Themes; `ContactPage.tsx:115-165` shows `"Formatted Inquiry Ready"` even when no backend/email is configured if `VITE_CONTACT_EMAIL` is unset (`line 125`) | Visitors can't locate Privacy Policy / Terms / About / Contact; beginners assume form actually emailed support | Add subtle footer links (`About`, `Privacy`, `Terms`, `Contact`), update `AboutPage.tsx:79` wording, and disable submit or label clearly *"Generate Copyable Support Message"* when `PUBLIC_CONTACT_EMAIL` is empty | Clear expectations, better AdSense/privacy compliance, accurate documentation |
| **Beginner Ergonomics & Curriculum Hints (`PracticeToolbar.tsx:343-347`, `TypingDisplay.tsx`)** | Beginners switching `Mode` see `Normal`, `Strict (Require Key)`, `Speed Rush` without hovering/explaining how `Normal` interacts with Settings' `Strict Keys` (`stopOnError`) | Two separate "Strict" concepts (`Settings -> Strict Keys` vs `Toolbar -> Mode: Strict`) overlap confusingly | Clarify in Mode dropdown subtitles: *Normal (uses Strict Keys setting)*, *Strict (always pause on typo)*, *Speed Rush (never pauses)* | Eliminates conflicting setting vs mode confusion |

---

## 6. SVG, Icons & Virtual Keyboard Report (Phase 4)

1. **`HandsOverlay.tsx:135-141` (`viewBox="0 0 744 435"`) Overflow & Overhang (`87px` measured)**
   - `KeyboardChassis.tsx:342` allocates `height: Math.round(350 * scale)`, yet `<HandsOverlay />` sits at `top-[2px]` with `viewBox="0 0 744 435"` and `h-[435px]`. The `87px` overhang spills below the scaler container (`overhangBelowScalerPx: 87`), causing laptop (`1366×768`) scrollbars (`scrollHeight: 803px`, clipped wrist cuffs in `audit-laptop-1366.png`) and excess whitespace below on small phones.
   - **Fix:** Tighten hand cuff bottom trim or include scaled hands height in the container / increase bottom clearance responsively (e.g., trim wrist cuff below `y=385` so desktop fits cleanly above `768px` fold).

2. **`src/data/keyboard.ts:78-99` vs Theme Border Inset Divergence**
   - `KEYBOARD_ROWS` precomputes key `x, y` assuming `708px` inner width (`18px` left/right inset = `border-2 + px-[16px]`) and `rowY = 26 + rIdx * 50 + 22`.
   - `KeyboardChassis.tsx:359` uses `px-[14px] border-[4px]` (`18px` horizontal, `28px` vertical!) in Soft Clay and `.neon-keyboard-chassis` uses `border: 1.5px` + `px-[16px]` (`17.5px` horizontal, `25.5px` vertical) in Dark Neon — creating a `1–2.5px` Y-coordinate offset (verified live: `KeyJ.relCenterY: 147` in Dark Neon vs formula `148`).
   - **Fix:** Standardize horizontal/vertical inset geometry (`box-sizing: border-box` with identical `border + padding` totals via outline/ring shadows instead of changing box border thickness).

3. **`src/data/keyboard.ts:260-263` Spacebar Single-Thumb Assumption**
   - `getKeyInfoForChar(' ')` hardcodes `finger: 'L_THUMB'` (`line 262`), even though `FINGER_HOME_POS` (`lines 126-133`) defines both `L_THUMB` (`x: 295`) and `R_THUMB` (`x: 425`) and many touch-typists use their right thumb (or alternate opposite thumb of previous letter).
   - **Recommended Improvement:** Allow thumb hand preference in Settings (`Left Thumb` / `Right Thumb` / `Alternate`) and position `FINGER_HOME_POS['R_THUMB']` proportionally under `J`/`Space`.

4. **`HandsOverlay.tsx` SVG Architecture & Filter Performance**
   - Currently renders a 10-path `<svg>` with `<filter id="activeFingerGlow"><feGaussianBlur stdDeviation="8" /></filter>` and CSS `transform: translate(...)` on `<g>` elements (`lines 200-203, 330-333`) + inline SVG `<path d={...}>` interpolation on every keystroke (`LP`, `LR`, `LM`, `LI`, `LT`, `RP`, `RR`, `RM`, `RI`, `RT`). Because `<g style={{ transform }}>` recalculates SVG paths + Gaussian blur filter on the main thread when changing active finger, removing or replacing heavy `feGaussianBlur` on mobile/low-power GPUs with lightweight layered semi-transparent circles improves paint smoothness.
   - **Anatomical Assessment:** Finger tips align cleanly to key centers (`dropTileRelCenterX: 423 === KeyJ.relCenterX: 423`), knuckles/curls via quadratic/cubic Beziers adapt dynamically without broken paths, and fingernails scale cleanly across the 5 skin tones — suitable for dynamic interaction once `L_THUMB`/`R_THUMB` resting ergonomics and `385px` bottom trim are refined.
   - **Accessibility & SVG Cleanliness:** `HandsOverlay.tsx` properly sets `aria-hidden="true"` (`line 134`). In `StatsPage.tsx:359-433`, the trend chart `<svg>` lacks `role="img"` and `<title>`/`aria-label` or screen-reader data table fallback (`AdminOverview.tsx` includes `<title>` per bar, `StatsPage.tsx` does not). Lucide icons are uniformly sized (`w-3.5 h-3.5` / `w-4 h-4`), though static SVGs `public/favicon.svg` and `public/og-image.svg` still reflect old Glass Sky `#168bff` / `#071e3d` branding.

---

## 7. Responsive Design Report (Phase 5 — All 8 Tested Viewports)

Measured empirically in headless Chromium (`audit_browser.cjs`):

| Viewport | Scroll Overflow | Header Height | `kbdBottom` | Scroll Height | Observations & Issues |
| --- | --- | --- | --- | --- | --- |
| **Desktop `1920×1080`** | `0 px` | `66 px` | `723 px` | `1080 px` | Spacious, centered Practice workspace (`max-w-[820px]`), zero clipping. |
| **Desktop `1440×900`** | `0 px` | `66 px` | `723 px` | `900 px` | Fits completely above the fold including hands sleeve cuffs. |
| **Laptop `1366×768`** | `0 px` | `66 px` | `723 px` | **`803 px`** | **`HandsOverlay` sleeve cuffs (`bottom: 810px` from top) clip at bottom edge of 768px screen (`audit-laptop-1366.png`)**, triggering a `35px` vertical scrollbar. Tightening header/toolbar margins or hand cuff trim eliminates scrolling on 768p laptops. |
| **Tablet `1024×768`** | `0 px` | `66 px` | `723 px` | **`803 px`** | Same `803px` vertical overflow on `768px` height displays. |
| **Tablet `768×1024`** | `0 px` | `110 px` | `763 px` | `1024 px` | Header wraps center nav pills cleanly to 2 rows (`110px` height) so brand, XP, Sign In, and nav tabs fit without horizontal overflow (`audit-tablet-768.png`). |
| **Mobile `430×932`** | `0 px` | `146 px` | `673 px` | `932 px` | Keyboard scales via `scale = 0.535` (`398px` wide); virtual key height shrinks to **`24px`**. |
| **Mobile `390×844`** | `0 px` | **`190 px`** | `698 px` | `844 px` | Header wraps to **4 rows (`190px`)**; virtual key height shrinks to **`21px`** (below WCAG 2.2 24px minimum target size). |
| **Mobile `360×740`** | `0 px` | **`190 px`** | `684 px` | **`764 px`** | Header consumes `25.7%` of height (`audit-mobile-360.png`); lesson title truncates aggressively (`"J, F, and ..."`); virtual key height shrinks to **`19px`**; hands extend past bottom edge (`764px > 740px`). |

**Additional Screen Checks:**
- `SettingsPage`, `StatsPage`, `LessonsPage` measured `0px` horizontal overflow at `1440px` and `360px`.
- In `TypingDisplay.tsx:297`, 8 tiles at `w-[35px]` + `gap-1` (`4px` × 7) = `308px` inside `328px` card inner width (`px-4`), fitting cleanly without horizontal overflow (`tileStripOverflowsCard: false`) — though any increase above `35px` or wider mobile container padding would clip at `360px`.

---

## 8. Code Quality & Architecture Report (Phase 7)

1. **Monolithic `src/App.tsx` (1,345 Lines):**
   - `App.tsx` simultaneously owns URL/history routing (`lines 115-178`), SEO/GA4 lifecycle (`180-191`), keyboard shortcut + physical keydown listener (`871-985`), core typing engine + XP gamification (`581-868`), active session timer + pause logic (`378-420`), cloud sync & auth toast orchestration (`235-288`, `1110-1142`), and all 11 route view mounts (`1147-1343`).
   - **Recommended Split:** Extract `useTypingEngine(...)` (pure state + refs + keydown handlers) and `AppBackground` (ambient mesh/SVG orbs) out of `App.tsx` so typing logic can be integration-tested directly without mounting 11 routes.
2. **Loose TypeScript Configuration (`tsconfig.json:1-28`):**
   - `"strict": true`, `"noUnusedLocals": true`, `"noUnusedParameters": true` are missing. Running `npx tsc --noEmit --strict --noUnusedLocals --noUnusedParameters` immediately caught unused `React` import in `src/App.tsx:1` and unused `ALL_KEYS` import in `src/components/HandsOverlay.tsx:3`.
3. **Duplicated Inline Multi-Theme Ternaries & CSS Dead Rules:**
   - Every UI component repeats `isDarkNeon ? '...' : isClay ? '...' : '...'` manually (`CompletionModal`, `LessonsPage`, `StatsPage`, `AccountMenu`, `PracticeToolbar`, `ThemeSwitcher`, `SettingsPage`, `AdminSidebar`). Extending Tailwind/CSS semantic utility classes (`kc-btn-primary`, `kc-pill-active`, `kc-status-success`, `kc-status-warning`, `kc-status-error`) in `src/index.css` eliminates ~200 lines of repeated conditional class strings and prevents theme regressions (such as `LessonsPage:108`, `StatsPage:474`, `ContactPage:243` missing `isClay`).
   - `src/index.css:545-550` `.keyboard-scaler` CSS media query is dead code (superseded by inline JS `scale` in `KeyboardChassis.tsx:317-331`).
4. **Dead Files & Unused Dependencies:**
   - `src/components/StatsBar.tsx` (86 lines, 0 imports).
   - `src/components/ads/AdSlot.tsx` (61 lines, 0 imports outside tests).
   - `showFingerGuideLine` setting (`src/types.ts:99`, `settingsStorage.ts:24, 92`, `cloudStorageCache.ts:277`, `syncService.ts:102, 127`).
   - `package.json`: `@google/genai`, `express`, `dotenv`, `@types/express` are completely unused (`0` imports in `src/`). `metadata.json` (`line 3, 5`) references outdated `"19-screen curriculum"` and `"MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"`. `clean` script (`rm -rf dist server.js`) fails on Windows CMD/PowerShell and references nonexistent `server.js`.
   - Repository hygiene: `.aistudio/` contains `6.22 MB` of archived PNGs and an old prototype `.tsx` file (`typing_tutor_web_app__2__51f4ac7f.tsx`) tracked inside the project folder; both `bun.lock` and `package-lock.json` exist simultaneously.

---

## 9. Performance Report (Phase 8)

Measured built `dist/assets/` artifact sizes on disk:
- **Eager Initial Chunks (~719 KB JS + 137 KB CSS uncompressed before gzip):**
  - `vendor-react` (`221.19 KB`)
  - `vendor-supabase` (`205.75 KB`) — **loaded eagerly on landing `/`**, even though unauthenticated Practice guests do not touch Supabase auth or sync unless signed in or clicking `"Sign In"`. Deferring `createClient` / `@supabase/supabase-js` dynamically until `localStorage` contains a Supabase auth session token or user opens `AuthModal` saves `~206 KB` (`54 KB` gzip) on guest first load.
  - `index` (`157.79 KB`) + `index.css` (`137.09 KB`)
  - `vendor-motion` (`122.31 KB`, `40.88 KB` gzip) — loaded upfront solely for `AnimatePresence`/`motion.div` in `TypingDisplay.tsx` (`column-drop` mode, Levels 3/5/7/9), even on Level 1 (`tiles`) where it isn't rendered! Lazy-loading the `column-drop` subcomponent or replacing those 4 CSS transform animations with pure CSS/WAAPI removes `122 KB` from the critical bundle cleanly.
- **Google Fonts Bloat (`index.html:75`):** Requests **6** font families (`Inter`, `JetBrains Mono`, `Lora`, `Nunito`, `Outfit`, `Plus Jakarta Sans`) on every load. `Lora` has **0** usages across `src/`. Removing `Lora` and trimming unused font weights saves network requests and reduces font parse blocking.
- **Typing Hot-Path Rendering:**
  - `App.tsx:284-288`: Whenever `settings` changes (e.g., dragging Hand Opacity or Volume sliders continuously), `useEffect` fires `cloudSync.persistSettingsChange(settings)` **immediately on every `onChange` slider tick**, triggering repeated `localStorage` serialization + Supabase `upsert` network calls instead of debouncing (`300-500ms`) slider writes!
  - `App.tsx:568-572`: Extending `repeatBlocks` calls `flattenLessonLines` across all prior lines + newly appended blocks (`O(N)` rebuild of the whole array) instead of appending only new `FlatChar` entries (`globalIdx` offset). Fine up to ~3,000 chars, avoidable micro-allocation.
  - `KeyboardChassis.tsx:415-432`: `KeyCap` is properly `React.memo`-ized, **but receives inline `activeKeyInfo` prop and `isHighlighted` / `fingerBgColor` cleanly**, while CSS `transition-all duration-150` (`line 183`) animates layout/paint properties on every keystroke (`translate-y`, shadows) rather than compositor-only `transition-[transform,opacity]`.
- **Backend Scalability (`supabase/functions/admin-api/index.ts:131-152, 280-288`):**
  - `overview` and `users_list` fetch up to `20,000` auth users + `100,000` `practice_sessions` + `100,000` `page_views` over HTTP inside the Edge Function and aggregate counts/sums in JavaScript loops on every request. At real user scale, this risks Edge Function memory/CPU timeouts (`150ms`–`2s` compute limits) and should be replaced with SQL aggregate RPC functions.

---

## 10. Accessibility & Security Report (Phase 9 & Phase 10)

### A. Accessibility

**Confirmed Problems:**
1. **WCAG AA Contrast Violations (`StatsPage.tsx`):** Measured `1.40:1` (`text-amber-400` on `#E6E6FA`), `2.97:1` (`text-emerald-600` on `#E6E6FA`), `4.12:1` (`rose-600` on `rose-50`), `3.49:1` (`Typing Mastery Dashboard`), and `4.28:1` (Glass Sky `kc-muted`). See **BUG-09**.
2. **Broken Modal Keyboard Trap & Missing Return Focus (`AuthModal`, `CompletionModal`, `AdminUserDetailModal`):** Tabbing moves outside `role="dialog"` into underlying controls (`BUG-08`).
3. **Fake `"Dyslexic Font"` Option (`TypingDisplay.tsx:118-120`):** Enabling *Dyslexic Font* switches font family to `"Comic Sans MS", "Chalkboard SE", "Trebuchet MS", sans-serif` — none of which ship on Linux/Android/many ChromeOS devices, silently falling back to standard sans-serif without open-source `OpenDyslexic` or increased letter/word spacing.
4. **Mobile Touch Targets Under `24×24px` (`KeyboardChassis.tsx`):** At `360px` and `390px` viewports, scaled virtual keycaps drop to **`19px`** and **`21px`** height (`Keyboard Settings` button shrinks to `<5px` text).
5. **Unreachable `"Keyboard Settings"` Link Order & Unlabeled Stats Chart (`StatsPage.tsx:359`):** Main WPM trend `<svg>` has no `aria-label` or screen-reader summary table fallback.
6. **`High Contrast` Setting Doesn't Adapt Soft Clay Text Selection / Buttons Consistently (`App.tsx:1006`, `TypingDisplay.tsx:138`, `SettingsPage.tsx`):** `SettingsPage` ignores `settings.highContrast` (`isDarkNeon` / `isClay` drive cards directly), leaving Dark Neon/Clay low-contrast states untouched on Settings/Stats/Lessons when `High Contrast` is ON.

**Potential Accessibility Risks:**
- Screen reader announcements (`TypingDisplay.tsx:160`: `aria-live="polite"`) speak `"Current character: j, position 1"` on every keystroke — polite interrupts are slow for fast typists and cannot be muted independently.
- `AdminSidebar.tsx`, `AuthModal.tsx`, and `CompletionModal.tsx` buttons don't enforce minimum `prefers-reduced-motion` suppression for JS `canvas-confetti` (`CompletionModal.tsx:44` fires confetti even when the user's OS sets `prefers-reduced-motion: reduce`!).

### B. Security & Privacy

**Verified Secure Controls (Observed & Confirmed):**
- Browser uses ONLY public `VITE_SUPABASE_PUBLISHABLE_KEY` (`.env.local` contains `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_GA4_MEASUREMENT_ID`; zero `service_role` or `sb_secret` keys in client code).
- All 6 Postgres tables enable Row Level Security (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) with `(select auth.uid()) = user_id` checks (`20261110091500_initial_keycraft_schema.sql`).
- Role escalation is blocked: `public.user_roles` revokes `INSERT`/`UPDATE`/`DELETE` from `PUBLIC`, `anon`, and `authenticated`, and `admin-api` cryptographically verifies both caller JWT (`auth.getUser`) and `email_confirmed_at` + server-side `user_roles` query (`admin-api/index.ts:105-124`).
- Privacy-first telemetry: zero raw typed text or keystrokes ever leave the browser (`analyticsService.ts:116-122`); `track-analytics` validates string lengths, enums, `ID_PATTERN`, and wall-clock deltas (`<= wallGap + 5s`, `<= 86400s`).
- `npm audit --json` reports **`0` vulnerabilities**.

**Confirmed Hardening Gaps & Risks:**
1. **Missing `Content-Security-Policy` (CSP) & `X-Frame-Options` Note (`public/_headers`):** `_headers` includes `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, and `Permissions-Policy`, but lacks a `Content-Security-Policy` restricting `script-src`, `connect-src` (`kknecjzzmxjypkrzascx.supabase.co`, `google-analytics.com`), and `object-src 'none'`.
2. **Wildcard CORS (`'Access-Control-Allow-Origin': '*'`) on `admin-api` & `track-analytics` (`supabase/functions/*/index.ts:4-8`):** Any external origin can initiate preflight/API calls against `track-analytics` (`verify_jwt = false`) or attempt `admin-api` calls if an admin token is ever leaked; restricting `Access-Control-Allow-Origin` to an allowlist of `https://keycraft-typing-tutor.pages.dev` (+ local dev origins) reduces CSRF/abuse surface.
3. **Personal Admin Email Hardcoded in Committed Migration (`supabase/migrations/20261110110500_admin_email_allowlist_trigger.sql:13`):** Plaintext personal Gmail address is committed in public Git history and inside `SUPABASE_SETUP_GUIDE.md:32`.
4. **Missing Server Rate Limiting & `track-analytics` Flood Protection (`track-analytics/index.ts`):** `track-analytics` (`verify_jwt = false`) accepts unauthenticated POSTs and inserts rows into `visitor_sessions` and `page_views` without IP/rate-limit throttling beyond 2 KB payload cap, creating DB storage exhaustion risk from automated abuse.
5. **`admin-api` In-Memory Full-Table Query Bound (`admin-api/index.ts:132-152, 280-288`):** Queries up to 100k rows into memory rather than SQL `COUNT`/`AVG`/`GROUP BY`, creating potential availability/DoS risk under high row counts.
6. **Edge Case on `vite.config.ts` vs `env` Handling:** Safe as configured; no `dangerouslySetInnerHTML`, `eval`, or unsafe HTML sinks exist anywhere in `src/` (only JSON-LD script in static `index.html:35-70`).

---

## 11. Missing Features or Incomplete Implementations

1. **`AppSettings.showFingerGuideLine` (`src/types.ts:99` + DB column `user_settings.show_finger_guide_line`):** Defined in schema, sanitized in storage/cache/sync, and stored in Postgres, **yet never rendered in `HandsOverlay.tsx` and never exposed in `SettingsPage.tsx`**.
2. **`src/components/ads/AdSlot.tsx` & `src/services/adsService.ts`:** Built for AdSense readiness and covered by `seo.test.ts`, **never imported or mounted** on non-intrusive secondary pages (`AboutPage`, `LessonsPage` bottom, etc.).
3. **Clickable Navigation to Legal / Info Pages (`About`, `Privacy Policy`, `Terms`, `Contact`):** Full pages + SEO routes exist (`App.tsx:1299-1302`, `sitemap.xml`), **disconnected from UI navigation** since footer removal.
4. **Pause Button & Idle Auto-Pause UX on Practice View:** Keyboard focus state (`isFocused`) renders a faint border ring highlight (`TypingDisplay.tsx:146-151`) without any text badge, Pause/Resume control, or `window.blur` pause (`BUG-02`).
5. **Signed-In User Account Data Deletion / Export & History Clear:** `StatsPage` `onClearHistory` is intentionally `undefined` for signed-in users (`App.tsx:1250`), leaving authenticated users no way to clear/reset practice history or delete their cloud account (`PrivacyPolicyPage.tsx:130-141` only says "reach us via Contact", yet `ContactPage` has no email configured in `.env.local`).
6. **Shift Key & Uppercase / Number-Row / Symbol Lessons (`src/data/lessons.ts`):** `Learn the Keys 1` (`11` lessons) covers lowercase `a-z`, `Space`, `.`, `,`, `;`, `\n`, while number row (`0-9`), `Shift` capitals, and coding/prose symbols (`-`, `'`, `"`, `(`, `)`) exist on the keyboard chassis and in `getKeyInfoForChar` but have no dedicated unit/lesson beyond Lesson 11 (a helpful future "Learn the Keys 2" / "Speed & Numbers" track, not blocking current scope).

---

## 12. Improvement Roadmap (Prioritized)

### P0 — Critical (Data Loss, Accuracy Bugs, Security Hygiene)
- **[P0-1] Fix `recordCompletedSession` omitted args in `src/App.tsx:757-764`** (`BUG-01`) and **unify completion flow** so Speed Rush completion (`lines 816-843`) also awards `+50` XP (`BUG-04`).
- **[P0-2] Fix `StatsPage` chronological WPM chart sorting (`src/pages/StatsPage.tsx:114-118` & `historyStorage.ts:5-45`)** (`BUG-03`).
- **[P0-3] Pause typing timer on `window.blur` / `document.visibilityState === 'hidden'`** (`BUG-02` in `src/App.tsx:378-385`) with an explicit *"Paused"* indicator.
- **[P0-4] Add `Content-Security-Policy` header in `public/_headers`** and narrow Edge Function CORS origins where appropriate.

### P1 — High (Usability, Accessibility AA, Core Typing Interactions)
- **[P1-1] Fix WCAG AA color contrast failures in `StatsPage.tsx` and `src/index.css`** (`BUG-09`: `#92400E` / `#065F46` / `#9F1239` in Clay, `#475569` & `#075985` in Glass Sky, plus `High Contrast` coverage on non-Practice pages).
- **[P1-2] Fix `/stats` KPI cards (`BUG-05`)** to show latest/historical speed instead of `0 WPM` on reload, and **persist `troubledKeys`** in `localStorage` (plus sync option).
- **[P1-3] Decouple `LessonsPage` completion state from the 100-item `historyStorage` cap (`BUG-06`)** and enforce a minimum pass accuracy threshold (e.g., `>= 80%`).
- **[P1-4] Add modal focus trapping, initial focus, `Escape` closing on `CompletionModal`, focus restoration, and fix `Redo (R)` dialog conflict (`BUG-08`)**.
- **[P1-5] Fix virtual keyboard Shift auto-conversion (`KeyboardChassis.tsx:81`, `BUG-07`)** and add confirmation modal before `"Reset History"` (`BUG-10`).
- **[P1-6] Sync `analyticsOptOut` back from Postgres `user_settings` on login (`BUG-12`)** inside `syncService.ts` / `useCloudSync.ts`.

### P2 — Medium (Responsive Polish, Architecture, Performance, Navigation)
- **[P2-1] Eliminate `1366×768` vertical hand-cuff overflow (`87px` overhang) and compact `360–390px` mobile header height (`190px` -> `~105px`)** + improve small mobile virtual keyboard usability (optionally auto-collapsing/hiding hands cleanly below `<430px` or offering portrait compact mode).
- **[P2-2] Restore compact footer or menu links** to orphaned `/about`, `/privacy`, `/terms`, `/contact` pages and fix `"Formatted Inquiry Ready"` / `AboutPage` text accuracy.
- **[P2-3] Refactor `src/App.tsx`** into focused `useTypingEngine` hook + `PracticeView` + `ThemeBackground`; turn on `"strict": true`, `"noUnusedLocals": true`, `"noUnusedParameters": true` in `tsconfig.json`.
- **[P2-4] Optimize initial bundle (`~328 KB` savings on guest Practice):** dynamically lazy-load Supabase client when session/auth needed, lazy-load `column-drop` Motion component (`122 KB`), remove unused `Lora` font (`index.html`), and debounce `persistSettingsChange` slider writes (`App.tsx:284`).
- **[P2-5] Standardize multi-theme CSS semantic utilities (`src/index.css`)** to fix missing Soft Clay branches in `LessonsPage`, `StatsPage`, `ContactPage`, `ResetPasswordPage`, and `NotFoundPage`, move `select-none` off `#root` container (`App.tsx:1005`), and suppress `canvas-confetti` under `prefers-reduced-motion: reduce`.
- **[P2-6] Fix `StatsPage` `"1 Keys"` pluralization, add `<svg>` chart tooltips + accessible title/summary, and bundle real `OpenDyslexic` or tuned accessible spacing** when `dyslexicFont` is enabled.

### P3 — Low (Cleanliness, Infrastructure, Future Scalability)
- **[P3-1] Remove dead code & unused dependencies:** Uninstall `@google/genai`, `express`, `dotenv`, `@types/express`; remove unused `StatsBar.tsx`, `src/index.css` `.keyboard-scaler`, unused `React`/`ALL_KEYS` imports; either implement `showFingerGuideLine` or deprecate it cleanly; archive/prune `.aistudio/` (`6.22 MB`) and standardize on one lockfile (`package-lock.json`); update `metadata.json`, `package.json` `"name"`, Windows-compatible `clean` script, and `dark-neon` branded `favicon.svg` / `og-image.svg`.
- **[P3-2] Move `admin-api` aggregations to Postgres RPC functions** (`overview`, `users_list`, `practice_analytics`) and add basic rate limiting on `track-analytics`.

---

## 13. Recommended Fix Order (Minimizing Regression Risk)

1. **Step 1 — Strict TypeScript Baseline & Dead-Code Cleanup (`P3-1` quick wins + `P2-3` config):** Remove unused imports (`App.tsx:1`, `HandsOverlay.tsx:3`), remove `StatsBar.tsx` and unused `package.json` packages, update `tsconfig.json` strictness flags, and confirm `npm run lint` + 29 unit tests stay green.
2. **Step 2 — Core Typing Engine Data Integrity Fixes (`P0-1`, `P0-2`, `P0-3`, `P1-6`):** Fix `recordCompletedSession` 8-arg call (`App.tsx:757`), unify completion XP bonus for Speed Rush (`line 816`), implement pause-on-blur + paused banner (`line 378`), fix chronological sort in `StatsPage.tsx:115` + `SEED_SESSIONS` order, and complete bidirectional `analyticsOptOut` sync. Write unit tests covering completion metrics, blur pause, and seed sort order!
3. **Step 3 — Stats & Curriculum Persistence Improvements (`P1-2`, `P1-3`, `P1-5`):** Add `troubledKeys` persistence, show meaningful `/stats` overview metrics on reload, decouple `110` level completion tracking from the 100-session log cap, fix `KeyboardChassis.tsx:81` Shift logic, and add confirmation dialog to `"Reset History"`.
4. **Step 4 — Accessibility & WCAG AA Theme Consistency (`P1-1`, `P1-4`, `P2-5`, `P2-6`):** Create shared dialog focus-trap hook for `AuthModal` & `CompletionModal` (preserving `R` / `Enter` / `Escape`), fix `StatsPage` Soft Clay/Glass Sky contrast tokens, fix remaining `isClay` card/button fallbacks (`LessonsPage`, `StatsPage`, `ContactPage`, `ResetPasswordPage`, `NotFoundPage`), move `select-none` off `#root`, honor `prefers-reduced-motion` on `confetti`, and fix `Dyslexic Font` fallback.
5. **Step 5 — Responsive & SVG Layout Polish (`P2-1`, `P2-2`):** Trim `HandsOverlay` cuff overhang (`87px` -> eliminates `1366×768` scrollbar), compact `360–390px` header & Practice title truncation, and add compact footer links to `/about`, `/privacy`, `/terms`, `/contact`.
6. **Step 6 — Architecture Split, Performance & Security Hardening (`P0-4`, `P2-3`, `P2-4`, `P3-2`):** Extract `useTypingEngine` from `App.tsx`, debounce settings slider sync, lazy-load Supabase client + `column-drop` Motion chunk, trim `Lora` font from `index.html`, add CSP to `public/_headers`, tighten Edge Function CORS, and migrate `admin-api` aggregations to SQL RPCs.

---

## 14. Testing Checklist (For Future Implementation Verification)

- **Automated Unit & Type Checks:**
  - [ ] Run `npx tsc --noEmit` with `"strict": true`, `"noUnusedLocals": true`, `"noUnusedParameters": true` → `0` errors.
  - [ ] Add & pass unit tests asserting normal final-char drill completion populates non-zero `correctChars` and `totalKeystrokes`.
  - [ ] Add & pass unit tests verifying `Speed Rush` completion awards `+50` completion XP identically to normal completion.
  - [ ] Add & pass unit tests verifying `SEED_SESSIONS` and `StatsPage` chart helper sort chronologically (`34 -> 38 -> 41` ascending by timestamp).
  - [ ] Add & pass unit tests verifying level completion tracking survives `>100` recorded sessions and `analyticsOptOut` syncs round-trip.
  - [ ] Run `npm run lint`, all `tsx --test` suites, and `npm run build` with `0` failures.
- **Typing Engine & Browser Functional QA (Chrome DevTools / Playwright):**
  - [ ] Start Practice drill, press valid key, trigger `window.blur` (`2s`), confirm elapsed clock stays frozen and `"Paused"` pill shows until next keypress/click.
  - [ ] Trigger completion via final char, Speed Rush error on final char, and timer expiry — verify identical XP calculation and saved `PracticeSession` fields.
  - [ ] Open `AuthModal` and `CompletionModal` via keyboard only; verify initial focus lands inside modal, `Tab`/`Shift+Tab` stays trapped, `R` restarts from `CompletionModal`, `Escape` closes cleanly, and focus returns to opener.
  - [ ] Verify clicking virtual `Shift` + virtual `KeyA` toggles uppercase cleanly without auto-shifting unshifted clicks.
  - [ ] Verify clicking `"Reset History"` shows a confirmation prompt before clearing `localStorage`.
  - [ ] Verify links to `/about`, `/privacy`, `/terms`, `/contact` exist, navigate cleanly, and allow text selection.
- **Responsive, Visual Contrast & Performance Verification:**
  - [ ] Verify `0px` horizontal overflow across `1920px`, `1440px`, `1366px`, `1024px`, `768px`, `430px`, `390px`, `360px` on all pages and all 3 themes.
  - [ ] Verify `scrollHeight <= 768px` (zero cutoff hands/cuffs) on `1366×768` Practice desktop view.
  - [ ] Verify WCAG AA contrast `>= 4.5:1` for all text/badges/metrics on `StatsPage`, `LessonsPage`, `SettingsPage`, and modals in `Dark Neon`, `Glass Sky`, and `Soft Clay`.
  - [ ] Verify guest initial load skips `@supabase/supabase-js` and `motion` downloads until needed, and inspect `network` panel for debounced slider settings writes (`<= 1` request after slider settle).
- **Security & Live Cloud Verification (Unverified Live Endpoints Noted in Audit):**
  - [ ] Verify live Supabase signup -> email verification -> password reset -> cross-device `analytics_opt_out` sync -> `#admin` dashboard SQL RPC metrics under authenticated test accounts (these live cloud DB/email flows could not be tested without live credentials during the read-only audit).
