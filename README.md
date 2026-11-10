# KeyCraft — Interactive Touch Typing Tutor

KeyCraft is an interactive touch-typing tutor built with React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion React, and a Supabase backend.

## Features

- **Structured Curriculum (`Learn the Keys 1`):** 11 progressive lessons × 10 levels (110 levels total) with 90-second minimum mastery targets.
- **Dual Drill Modes:** 8-tile horizontal progression strip and 4-lane column-drop waterfall animations aligned directly to the virtual QWERTY keyboard.
- **Visual & Audio Guidance:** Translucent animated hand/finger guides across 5 skin tones, 3 keyboard finishes (`Glass`, `Marble`, `Classic`), WCAG high-contrast & dyslexia-friendly fonts, and Web Audio synthesized switch profiles.
- **Optional Cloud Accounts & Sync (Supabase):** Guest mode works immediately with zero login required; signed-in users sync sessions, XP, and preferences across devices.
- **Protected Admin Dashboard (`#admin`):** Server-verified role checks for platform overview, user progress inspection, privacy-safe visitor analytics, and health monitoring.

## Local Development

```bash
npm install --legacy-peer-deps
npm run dev
```

Copy `.env.example` to `.env.local` and set your public Supabase project values (`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`).

## Scripts

- `npm run lint` — TypeScript check (`tsc --noEmit`)
- `npx tsx --test src/utils/typingLogic.test.ts src/utils/storage.test.ts src/services/syncService.test.ts src/services/analyticsService.test.ts src/services/authAndAdmin.test.ts` — Unit test suite
- `npm run build` — Production build to `dist/`
