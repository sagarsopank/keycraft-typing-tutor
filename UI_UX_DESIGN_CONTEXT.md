# KeyCraft Typing Tutor: UI/UX Master Design Specification & Context

> **Audience**: AI UI/UX Designers, Product Architects, Design Engineers, and Frontend Specialists (Claude, GPT, v0, Lovable, Cursor, Windsurf, Figma AI, etc.).  
> **Purpose**: This document provides an exhaustive, authoritative context of KeyCraft's product identity, user experience architecture, design system, component hierarchy, behavioral invariants, and redesign opportunities. Any AI tool can ingest this file to understand the current implementation and formulate a cohesive, production-ready UI/UX redesign.

---

## 1. Executive Summary & Product Vision

### 1.1 What is KeyCraft?
**KeyCraft** is a modern, high-performance, distraction-free touch typing platform. It teaches muscle memory, typing rhythm, accuracy, and endurance using an interactive 3D virtual keyboard with animated real-time hand and finger guidance.

### 1.2 Core Target Users
1. **Beginners & Students**: Learning proper finger placement on the home row (`ASDF JKL;`), transitioning away from hunt-and-peck typing.
2. **Intermediate Typists**: Overcoming plateaus, targeting specific weak keys, building stamina on long passages.
3. **Speed & Ergonomics Enthusiasts**: Practicing 60-second speed benchmarks, tracking WPM/CPM, practicing with custom code snippets or literary prose.
4. **Accessible / Neurodiverse Learners**: Learners requiring high-contrast mode, OpenDyslexic typography, sound customization, and motion sensitivity controls.

### 1.3 Key Value Propositions
* **Zero Barrier to Entry**: Works immediately offline without requiring login; full feature set accessible to guests.
* **3D Hand Biomechanics**: Anatomically calibrated hand rigs dynamically highlight the exact finger and shift-hand chord required for the next character.
* **Pure Typing Focus**: Header and toolbar areas are ultra-compact (40px desktop, 44px touch) with zero visual clutter.
* **Monochrome Aesthetic**: Restrained, calm visual language in Light and Dark modes where color is strictly reserved for actionable feedback (errors, finger mapping, completion stats).
* **Robust Offline-First Architecture**: Progress persists locally in `localStorage` and synchronizes seamlessly with Supabase cloud when authenticated.

---

## 2. Technical Stack & UI Architecture

* **Frontend Framework**: React 19 + TypeScript (Strict Mode).
* **Build Tooling & Bundler**: Vite 8.3 + Rolldown/ESBuild with custom static prerendering for 11 SEO routes.
* **Styling**: Tailwind CSS v4 + Semantic CSS Variables (`design-system.css`, `student.css`, `layout.css`, `app.css`).
* **3D Hand Engine**: Three.js (`three` + `@types/three`), custom glTF rig loader, inverse kinematics finger positioning.
* **Audio Engine**: Custom Web Audio API synthesizer (`SoundEngine`) simulating mechanical clicky, tactile, thock, and gentle switches.
* **Icons**: Lucide React (`lucide-react`).
* **Dialogs & Primitives**: Radix UI headless primitives (`@radix-ui/react-dialog`, `@radix-ui/react-select`, `@radix-ui/react-dropdown-menu`).
* **Visual Effects**: Canvas Confetti (`canvas-confetti`) scoped strictly to celebration milestones.
* **Data & Cloud Backend**: Supabase JS Client (`@supabase/supabase-js`) for cloud synchronization, session history, and auth.

---

## 3. Global Design System & Token Foundation

KeyCraft uses a **monochrome-first design philosophy**. Screens avoid decorative gradients, glows, neon outlines, and floating widgets. High-contrast and low-cognitive-load surfaces allow the user's focus to stay 100% locked on typing rhythm.

### 3.1 Color Modes & Palettes

| Token | Light Mode (`default`) | Dark Mode (`[data-color-mode="dark"]`) | High Contrast Light | High Contrast Dark |
|---|---|---|---|---|
| **Main Background** (`--kc-bg-main`) | `#FAFAFA` (Soft warm white) | `#111113` (Near black) | `#FFFFFF` (Pure white) | `#000000` (Pure black) |
| **Card Surface** (`--kc-bg-card`) | `#FFFFFF` | `#1B1B1F` (Charcoal) | `#FFFFFF` | `#000000` |
| **Secondary Surface** (`--kc-bg-secondary`) | `#F1F1F3` | `#25252B` | `#F1F1F1` | `#191919` |
| **Primary Text** (`--kc-text-primary`) | `#18181B` (Zinc 900) | `#F4F4F5` (Zinc 100) | `#000000` | `#FFFFFF` |
| **Secondary Text** (`--kc-text-secondary`) | `#62626C` (Zinc 500) | `#A8A8B3` (Zinc 400) | `#303030` | `#DDDDDD` |
| **Border Color** (`--kc-border-color`) | `#DEDEE3` | `#38383F` | `#444444` | `#BBBBBB` |
| **Primary Button / Accent** | `#18181B` (Text: `#FFF`) | `#F4F4F5` (Text: `#18181B`) | `#000000` | `#FFFFFF` |
| **Success State** (`--kc-success`) | `#166B46` (Soft: `#ECF8F0`) | `#89D9AE` (Soft: `#163427`) | `#006600` | `#00FF00` |
| **Danger / Mistake** (`--kc-danger`) | `#B42336` (Soft: `#FDEEF0`) | `#FDA4AF` (Soft: `#3D222A`) | `#CC0000` | `#FF4444` |
| **Warning / Caution** (`--kc-warning`) | `#855000` (Soft: `#FFF5E3`) | `#F1CF8A` (Soft: `#362E1F`) | `#884400` | `#FFAA00` |

### 3.2 Typography Tokens
* **Interface Font**: System UI sans-serif: `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.
* **Typing Practice Fonts**: 39 user-selectable typefaces via Google Fonts + local fallback + OpenDyslexic:
  * Defaults: `Raleway`, `Roboto Mono`, `Fira Code`, `JetBrains Mono`, `Inter`.
  * Accessibility: `OpenDyslexic` (bundled locally in `.woff2`).
* **Metrics & Tabular Data**: Always rendered with `tabular-nums` (`font-variant-numeric: tabular-nums`) to prevent layout jitter as numbers change.

### 3.3 Spatial System & Corner Radii
* **Base Spacing Grid**: 4px / 8px / 12px / 16px / 20px / 24px / 32px / 48px.
* **Control Heights**:
  * Desktop Focus Headers: `40px` height.
  * Desktop Toolbar Controls / Buttons: `32px` height (`min-h-[32px]`).
  * Standard Form Controls: `40px` height.
  * Touch Tap Targets (`@media (pointer: coarse)`): `44px` minimum height/width.
* **Corner Radii (`border-radius`)**:
  * Buttons & Dropdowns: `8px` (`rounded-lg`).
  * Cards, Containers & Toolbars: `12px` (`rounded-xl`).
  * Modals & Drawers: `16px` (`rounded-2xl`).

### 3.4 Zero-Scrollbar Design Policy
KeyCraft strictly suppresses visible browser scrollbar tracks, thumbs, and scroll arrows across the entire application:
```css
html, body, * {
  scrollbar-width: none !important;
  -ms-overflow-style: none !important;
}
*::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}
```
**Important**: All containers remain fully scrollable via mouse wheel, trackpad gestures, touch swipe, and keyboard navigation (Page Up / Page Down).

---

## 4. Route & Page-Level UX Breakdown

KeyCraft features 11 static SEO-indexed routes and distinct functional workspaces:

```mermaid
flowchart TD
    Home["/ (Landing Page)"] --> Lessons["/lessons (Curriculum)"]
    Home --> Practice["/practice (Core Guided Practice)"]
    Home --> Passages["/passages (Timed Endurance)"]
    Home --> SpeedTest["/typing-test (60s Benchmark)"]
    Home --> Stats["/stats (Metrics & Insights)"]
    
    Practice --> StudentHome["/student (Student Home)"]
    Practice --> Settings["/settings (Preferences)"]
    Practice --> Admin["/admin (Role-Gated Dashboard)"]
```

### 4.1 Route 1: Landing Page (`/` or `LandingPage.tsx`)
* **Hero Section**:
  * High-clarity typography introducing KeyCraft.
  * Primary CTA: `"Start learning"` (routes to `/practice`).
  * Secondary CTA: `"Take a speed test"` (routes to `/typing-test`).
  * Interactive 8-Key Demo (`ASDF JKL;`): Live interactive typing test directly in the hero allowing prospective users to test finger mechanics without navigating away.
  * Live Fact Counters: Intersection-observed counters displaying `11 Lessons`, `110 Levels`, and `03 Practice Modes`.
* **Curriculum Pathway Cards**: Visual preview of the progressive 11-lesson curriculum.
* **Interactive Feature Showcase**: Tabbed component showcasing real-time feedback, rhythm training, weak key detection, and analytics.
* **Student Testimonials & Reviews**: Grid of user quotes and rating badges.
* **Interactive FAQ Accordion**: Expandable `<details>` items answering common questions about touch typing, privacy, and free access.
* **Footer**: Canonical links, copyright, theme switcher, and legal links.

### 4.2 Route 2: Core Guided Practice (`/practice` or `App.tsx`)
* **Top Header (`.kc-focus-header`)**:
  * 40px desktop / 44px mobile height.
  * Contains `Settings` button, `ThemeSwitcher` (Light/Dark toggle), and `AccountMenu`.
* **Session Navigation**: Sleek breadcrumb link `← Back to lessons` / `Student Home`, with live WPM and accuracy display if enabled.
* **Practice Toolbar (`PracticeToolbar.tsx`)**:
  * Compact single-row desktop selector (`32px` height):
    1. `Lesson Selector ▾` (e.g. `1. J, F, and Space ▾`).
    2. `Level Selector ▾` (e.g. `Level 1 / 10 ▾`).
    3. `Time Selector ▾` (e.g. `Time: 01:30 ▾`).
    4. `Mode Selector ▾` (`Normal`, `Strict`, `Speed`).
* **Typing Display Card (`TypingDisplay.tsx`)**:
  * Supports two visual styles:
    1. **Tiles Mode**: Line-wrapped characters with active cursor box, error highlights, and completed character status.
    2. **Falling Game Mode**: Animated falling letters with combo multiplier gauge and ground hit detection.
* **3D Hand & Keyboard Chassis (`KeyboardChassis.tsx` & `Hands3DSceneController`)**:
  * Exact 744 × 350 geometry matching real mechanical key layouts.
  * Animated hands with finger length hierarchy, rest poses, tactile keycap bumps, and dual-hand Shift chords.

### 4.3 Route 3: Curriculum Overview (`/lessons` or `LessonsPage.tsx`)
* **Curriculum Sections**:
  1. *Starting Out*: Home row, index finger extensions (`F`, `J`, `Space`, `U`, `R`, `K`, `D`).
  2. *Reaching Out*: Top and bottom row letters, common punctuation.
  3. *The Home Stretch*: Shift keys, capital letters, numbers, symbols.
* **Lesson Cards**: Displays lesson title, keys introduced, completion checkmarks (10 levels per lesson), best WPM, and start/resume actions.
* **Weak-Key Drill Banner**: If the user has troubled keys recorded, displays a one-click CTA to practice a generated drill.

### 4.4 Route 4: Timed Passage Practice (`/passages` or `PassagePracticePage.tsx`)
* **Top Header Integration**:
  * Uses React `createPortal` to mount all activity controls directly into the top 40px focus header:
    * `Passage Selector ▾` (`[BookOpen] Morning at the Harbour Market 99w ▾`).
    * `Duration Selector ▾` (`[Clock] 5 min ▾` with 5, 10, 15 min presets).
    * `Options ▾` (`Strict/Smooth Mode`, `Show/Hide Keyboard`, `Custom Text Editor`).
    * `Pause / Resume` button (dynamic).
    * `Restart` button (`[RotateCcw] Restart`).
    * `Finish & Analyze` button (appears when keystrokes >= 15).
* **Workspace**:
  * No redundant toolbars or headings; typing card sits directly below the header.
  * Real-time metrics HUD: WPM, Accuracy, Time Left countdown, Keystroke count.
  * Text stream container with automatic vertical scrolling tracking the active line.
* **Post-Session Analysis Modal**:
  * Summary metrics: Net WPM, Accuracy, Gross CPM, Error count.
  * Weak-Key Breakdown: Sorted list of missed keys with frequency and finger suggestions.
  * Actionable Coaching Tips: AI-driven advice based on error distribution (e.g. rhythm consistency vs top-row reaches).

### 4.5 Route 5: 60-Second Speed Test (`/typing-test` or `TypingSpeedTestPage.tsx`)
* **Purpose**: Standardized 1-minute touch-typing speed benchmark.
* **Features**:
  * Procedurally generated unique, non-repeating passage lines for every test.
  * Punctuation toggle (Include/Exclude capital letters and punctuation).
  * Prominent 60-second animated timer bar and live WPM tachometer.
  * Speed Tier Classification: Beginner (<30), Intermediate (30–49), Fluent (50–69), Pro (70–89), Elite (90–109), Godlike (110+).

### 4.6 Route 6: Statistics & History (`/stats` or `StatsPage.tsx`)
* **Summary Metric Cards**: Lifetime XP earned, Total practice time (hours/mins), All-time Average WPM, Top WPM record, Average accuracy.
* **Weak Key Practice Engine**: Visual list of troubled keys; button to immediately generate a custom targeted practice session.
* **Progress Chart**: SVG/Recharts line chart illustrating WPM progression and accuracy over recent sessions.
* **Session History Table**: Paginated history table with date, exercise type, duration, WPM, accuracy, and XP earned.

### 4.7 Route 7: Settings (`/settings` or `SettingsPage.tsx`)
* Categorized settings groups:
  1. **Practice Experience**: Font Family picker (39 Google Fonts + OpenDyslexic), Font size (Small, Standard, Large, Extra Large), Stop-on-error toggle, Live HUD toggle.
  2. **Guidance & 3D Hands**: Show/Hide hands, Hand opacity slider (20% to 100%), Skin tone selector (Fair, Medium-Light, Golden, Deep, Cyber), Keycap bump highlights.
  3. **Audio Feedback**: Master sound toggle, Volume slider (0% to 100%), Switch Sound Profile (Tactile, Clicky, Thock, Gentle, Soft).
  4. **Appearance & Accessibility**: Light / Dark mode toggle, High Contrast mode, Dyslexic font toggle.
  5. **Cloud & Account**: Sync status, Last sync time, Manual sync button, Sign out.

### 4.8 Route 8: Admin Dashboard (`/admin` or `AdminPage.tsx`)
* Protected route for administrators.
* Displays daily active sessions, retention charts, aggregate visitor analytics (non-PII, cookieless), database health, and sync queue status.

---

## 5. Protected UX Invariants & Rules (DO NOT BREAK)

When designing or proposing a UI/UX redesign, the following engineering invariants **must never be compromised**:

1. **Strict Active Typing Focus (`returnFocusToActiveTyping`)**:
   * Any button, dropdown item, modal close action, or empty-space click **must immediately return keyboard focus** to the active typing cursor.
   * Buttons must include `data-return-to-typing` attributes.
   * Keystrokes must never be eaten by unfocused container clicks or closed modals.
2. **3D Hand Kinematics & Geometry**:
   * The virtual keyboard has a fixed logical geometry of **744 × 350 units**.
   * Hand bones, inverse kinematics, finger length hierarchy, and key-center coordinate mappings depend on this geometry. Do not alter the aspect ratio of the 3D keyboard chassis.
3. **Scoring & Character Consumption Integrity**:
   * Every character is consumed once.
   * In *Strict Mode*, mistakes lock the cursor until corrected. In *Smooth Mode*, mistakes are marked red and the cursor advances.
   * Mobile virtual keyboards and composition input (`compositionend`) must only commit when text is finalized.
4. **Offline-First Resilience**:
   * All user progress, level unlocks, and settings must remain fully functional when the browser is completely offline.
   * No UI state should block practice waiting for a network API response.
5. **Universal Zero-Scrollbars**:
   * The website must never show native browser scrollbars (tracks, thumbs, arrows), while remaining 100% scrollable via wheel, touch, and keyboard.

---

## 6. UI/UX Strengths & Known Pain Points (Redesign Opportunities)

### 6.1 Current Strengths
* **Ultra-Fast & Responsive**: Zero layout shift, sub-50ms input latency, instant sound feedback.
* **Distraction-Free Workspace**: Reclaiming vertical space by moving passage controls into the 40px focus header gives maximum visibility to the typing card and hands.
* **Accessibility-Conscious**: Built-in OpenDyslexic typeface, high-contrast black/white overrides, and full `prefers-reduced-motion` support.

### 6.2 Key Areas for UI/UX Elevation (For the Designer AI)
1. **Visual Depth & Micro-Interactions**:
   * While the monochrome system is clean, secondary surfaces in dark mode (`#1B1B1F`) can benefit from subtle micro-borders, refined border gradients, or subtle tactile depth.
   * Active key-press animations on the on-screen keyboard could feature refined tactile depression shadows.
2. **Onboarding & First-Time User Experience (FTUE)**:
   * First-time visitors on `/practice` currently start directly on Lesson 1 Level 1. A lightweight, 5-second interactive tooltip introducing the hand positions and sound toggle would improve conversion.
3. **Gamification & Achievement Aesthetics**:
   * Level completion cards and XP streak milestones could feature elevated badges, refined celebratory soundscapes, and milestone progress rings.
4. **Mobile & Small-Screen Ergonomics**:
   * On mobile devices (< 640px), the 3D hands are automatically hidden or scaled down. Designing an ultra-refined mobile-specific thumb typing mode or gesture-friendly review mode would be a significant upgrade.
5. **Stats & Data Visualization Craft**:
   * The Progress Chart in `/stats` can be enhanced with interactive hover tooltips, rolling WPM averages, and comparison benchmark overlays (e.g. "You type faster than 78% of typists").

---

## 7. Recommended Redesign Plan Structure

When an incoming AI UI/UX designer creates a redesign proposal for KeyCraft, it should organize its plan around these phases:

```mermaid
flowchart LR
    P1["Phase 1: Design Tokens & Visual Craft"] --> P2["Phase 2: Navigation & Header Hierarchy"]
    P2 --> P3["Phase 3: Typing Workspace Polish"]
    P3 --> P4["Phase 4: Curriculum & Gamification"]
    P4 --> P5["Phase 5: Analytics & Stats Dashboard"]
```

1. **Phase 1: Design Tokens & Visual Craft**:
   * Refine semantic color variables, border contrast ratios, typography scale, and card surfaces in both Light and Dark modes.
2. **Phase 2: Navigation & Header Hierarchy**:
   * Polish the 40px focus header and responsive mobile drawer, ensuring action controls (`Options`, `Passage`, `Duration`, `Settings`) feel balanced and intuitive.
3. **Phase 3: Core Workspace & Typing Card Polish**:
   * Refine the typography of the active character cursor, error flashing animation, line-height, and falling game stage.
4. **Phase 4: Curriculum & Gamification UI**:
   * Elevate `/lessons` level cards, unlock animations, XP milestone cards, and achievement badges.
5. **Phase 5: Analytics & Stats Dashboard**:
   * Modernize `/stats` with rich interactive chart states, heatmaps of the keyboard showing weak keys, and exportable progress summaries.

---

*Document compiled and verified against KeyCraft v1.0.0 codebase.*
