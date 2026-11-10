# KeyCraft Supabase Setup & Production Guide

Welcome! This guide explains your KeyCraft backend in simple, everyday English and walks you through the exact steps needed to manage accounts, set yourself as the first Admin, and deploy KeyCraft online.

---

## 1. What Is Already Configured For You

Your Supabase backend has already been created and deployed to a dedicated Supabase project:

- **Supabase Project Name:** `KeyCraft`
- **Project Reference ID:** `kknecjzzmxjypkrzascx`
- **Region:** `ap-south-1` (Mumbai)
- **Project URL:** `https://kknecjzzmxjypkrzascx.supabase.co`
- **Database Tables Deployed:**
  - `profiles` — display names & signup timestamps
  - `user_roles` — protected account roles (`user` or `admin`)
  - `practice_sessions` — per-user typing drills (WPM, accuracy, XP, time, level progress)
  - `user_settings` — cloud-synced keyboard theme, sound profile, font size, accessibility, analytics opt-out
  - `visitor_sessions` & `page_views` — privacy-safe traffic and estimated browsing time
- **Edge Functions Deployed & Active:**
  - `track-analytics` — records anonymous/authenticated page visits and active-tab time safely
  - `admin-api` — powers the protected `#admin` dashboard (checks Admin role on the server every time)
- **Local Environment File (`.env.local`):**
  - Already created locally in your project root with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
  - `.env.local` is ignored by Git (via `.gitignore`), so your keys are never accidentally pushed to GitHub.

> **Important Security Note:** KeyCraft ONLY uses the public Supabase **Publishable Key** in the browser. Powerful keys (`service_role` / `sb_secret_`) never exist anywhere in browser code. Every user can only see and edit their own data thanks to PostgreSQL Row Level Security (RLS).

---

## 2. How Admin Access Works (Pre-Configured for `sagarkomelwar24@gmail.com`)

Your designated Admin email (`sagarkomelwar24@gmail.com`) is **already pre-configured** inside PostgreSQL (`private.admin_emails` + trigger `on_auth_user_admin_allowlist_sync` on `auth.users`). **You do not need to run any manual SQL to activate Admin access.**

### Step 1: Activate Your Admin Account
1. Start the app locally (double-click `Open KeyCraft in Chrome.bat`, or run `npm run dev` in this folder).
2. Click **Sign In** in the top-right corner of the header and switch to **Create Account**.
3. Register using `sagarkomelwar24@gmail.com` and a strong password (at least 8 characters with letters and numbers).
4. Open your Gmail inbox (`sagarkomelwar24@gmail.com`) and click the Supabase **Confirm your mail** link.
5. As soon as your email is confirmed and you sign in, the database trigger automatically upgrades your account to `admin`.

### Step 2: Where to See & Open the Admin Dashboard
Once signed in with `sagarkomelwar24@gmail.com`:
1. In the **top center navigation bar**, an **Admin** pill button (with a shield icon) appears automatically next to Settings.
2. In the **top-right Account Menu** dropdown, you will see your **Admin** role badge and an **Admin Dashboard** menu item.
3. You can also navigate directly to `http://localhost:3000/#admin`.

### Step 3: Optional — Adding Another Admin Later
Only verified accounts in `public.user_roles` with `role = 'admin'` can access Admin data. To add another admin in the future, run this in Supabase **SQL Editor**:

```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('<PASTE-TARGET-USER-UUID-HERE>', 'admin')
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
```

---

## 3. Configure Email Verification & Password Reset URLs

When a user verifies their email or clicks a Forgot Password link, Supabase redirects them back to KeyCraft. Make sure Supabase knows your local and live website URLs:

1. In Supabase Dashboard, go to **Authentication** &rarr; **URL Configuration**.
2. Set **Site URL** to:
   - While testing locally: `http://localhost:3000`
   - Once hosted live online: your production domain (e.g., `https://keycraft.yourdomain.com`)
3. Under **Redirect URLs**, add every address where KeyCraft runs:
   - `http://localhost:3000`
   - `http://localhost:3000/**`
   - `https://your-live-domain.com/**` (once deployed)
4. Click **Save Changes**.

---

## 4. Deploying KeyCraft Online (Hosting-Agnostic)

KeyCraft is a standard Vite + React static Single Page Application (`npm run build` outputs to `dist/`). You can host `dist/` on **Vercel, Netlify, Cloudflare Pages, Firebase Hosting, or any static host**.

When setting up your hosting provider:
1. Build command: `npm run build`
2. Output directory: `dist`
3. Add these **two Environment Variables** in your hosting provider's dashboard (exact values are inside your local `.env.local` file):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
4. **Never** add `SUPABASE_SERVICE_ROLE_KEY` to Vercel/Netlify frontend environment variables. Edge Functions inside Supabase already receive it automatically on the server.
5. After deploying, add your live URL to Supabase **Authentication &rarr; URL Configuration** (Section 3 above).

---

## 5. Recommended Future Enhancements (Optional)

Everything needed for launch is ready today. Once live with real learners, consider these optional future additions:

- **Custom Domain SMTP Email (`Authentication -> SMTP Settings`):** Free Supabase projects limit built-in auth emails per hour. Connecting Resend, Postmark, or Brevo lets you send high-deliverability verification & reset emails from `noreply@yourdomain.com`.
- **Google OAuth One-Click Sign-In:** Can be enabled later in Supabase Auth Providers without changing any database tables.
- **CSV Export in Admin Dashboard:** Export user summaries or weekly reports directly from `#admin`.
- **Keyboard Practice Streaks & Leaderboards:** Add an opt-in weekly WPM leaderboard table using a privacy-safe public display name view.
