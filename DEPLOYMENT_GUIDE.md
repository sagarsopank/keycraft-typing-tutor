# KeyCraft Deployment Guide ($0 Hosting & Automatic Updates)

Welcome! This guide explains how your KeyCraft website is hosted for **$0/month**, how automatic updates work via GitHub, and how to connect your own `.com` domain whenever you are ready.

---

## 1. Hosting Provider & Cost Summary

- **Selected Hosting Provider:** **Cloudflare Pages** (Free Plan)
- **Current Monthly Cost:** **$0 / month** (No credit card required)
- **Live Fallback Production URL:** **https://keycraft-typing-tutor.pages.dev**
- **Latest Verified Deployment URL:** **https://a88ea952.keycraft-typing-tutor.pages.dev**

### Why Cloudflare Pages Was Chosen
- **Unlimited Static Bandwidth ($0 Egress):** No surprise charges if traffic spikes, unlike credit-pool limits (e.g., Netlify Free ~300 credits / ~15 GB) or non-commercial restrictions (Vercel Hobby / GitHub Pages).
- **Commercial Use Allowed on Free Tier:** You can run KeyCraft publicly as a live product on the $0 plan.
- **Private GitHub Repository Supported for $0:** Unlike GitHub Pages Free (which requires paid plans for private repos), your code stays private on GitHub.
- **Built-In Global CDN & Automatic HTTPS SSL:** Fast worldwide loading with free TLS certificates.

### Cloudflare Pages Free Tier Limits
- **Bandwidth / Static Requests:** Unlimited
- **Builds:** Up to 500 builds/month (1 concurrent build, 20-minute max build time)
- **Custom Domains:** Up to 100 custom domains per project (with free SSL)
- **Files & Asset Size:** Up to 20,000 files per deployment, max 25 MiB per file

---

## 2. GitHub Repository & Production Configuration

- **GitHub Repository:** `https://github.com/sagarsopank/keycraft-typing-tutor` (**Private**)
- **Production Branch:** `main`
- **Local Backup Branch Created Before Cloud Deployment:** `backup/pre-cloud-deploy`
- **Cloudflare Pages Project Name:** `keycraft-typing-tutor` (Account ID: `7a520ffd1c80cf1a3a462c0792be511f`)
- **Node.js Version Pinned:** `22.14.0` via [`.node-version`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/.node-version) (required by Vite 8)
- **Build Command:** `npm run build`
- **Build Output Directory:** `dist`
- **SPA Routing & Headers:** Cloudflare Pages automatically serves `index.html` fallback (since no `404.html` exists) and applies caching + security headers from [`public/_headers`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/_headers).

---

## 3. Environment Variables Configuration

KeyCraft connects to your existing Supabase backend (`https://kknecjzzmxjypkrzascx.supabase.co`) using ONLY public frontend variables:

| Variable Name | Where Configured | Purpose | Secret? |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | `.env.local` & GitHub Actions Variables | Your Supabase API endpoint | Public |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `.env.local` & GitHub Actions Variables | Public browser key protected by RLS | Public |
| `VITE_SITE_URL` | GitHub Actions Variables *(Optional)* | Canonical base URL (defaults to `https://keycraft-typing-tutor.pages.dev`) | Public |
| `VITE_CONTACT_EMAIL` | GitHub Actions Variables *(Optional)* | Public support email displayed on `/contact` | Public |
| `VITE_GOOGLE_SITE_VERIFICATION` | GitHub Actions Variables *(Optional)* | Google Search Console HTML `<meta>` verification token | Public |
| `VITE_GA4_MEASUREMENT_ID` | `.env.local` & GitHub Actions Variables (`G-WM89M9EPTL`) | Google Analytics 4 Measurement ID | Public |
| `VITE_ADSENSE_CLIENT_ID` | GitHub Actions Variables *(Optional)* | Google AdSense Publisher ID (`ca-pub-...`) | Public |
| `VITE_ADSENSE_SLOT_ID` | GitHub Actions Variables *(Optional)* | Google AdSense Ad Unit Slot ID | Public |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub Repository Secrets | Target Cloudflare account for deploy | Secret |
| `CLOUDFLARE_API_TOKEN` | GitHub Repository Secrets *(Pending 1-step setup)* | Authorizes GitHub Actions to deploy | Secret |

> **Security Guarantee:** `.env.local` is ignored by Git ([`.gitignore`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/.gitignore)) and never committed. No `service_role` or `sb_secret_` keys exist anywhere in GitHub or your built website bundle.

---

## 4. How Automatic Continuous Deployment Works

Your workflow file [`.github/workflows/deploy.yml`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/.github/workflows/deploy.yml) runs automatically whenever changes are pushed to `main` (within GitHub Free's 2,000 free Linux build minutes/month):

1. Checks out your latest code from GitHub.
2. Installs dependencies cleanly via `npm ci` (using Node `22.14.0` + [`.npmrc`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/.npmrc)).
3. Runs TypeScript verification (`npm run lint`) and **all 26 automated tests** (`npx tsx --test ...`). If anything fails, deployment stops immediately so **broken code never replaces your live site**.
4. Builds `dist/` (`npm run build`).
5. Deploys `dist/` to Cloudflare Pages (`keycraft-typing-tutor`) once `CLOUDFLARE_API_TOKEN` is saved in GitHub Secrets.

### Where to Check Status & Build Errors
- **GitHub Actions Tab:** `https://github.com/sagarsopank/keycraft-typing-tutor/actions` — shows every test, build step, and deployment log.
- **Cloudflare Pages Dashboard:** `https://dash.cloudflare.com/7a520ffd1c80cf1a3a462c0792be511f/pages/view/keycraft-typing-tutor` — shows every live deployment URL and version history.

### How to Restore an Earlier Working Deployment (Rollback)
1. Open **Cloudflare Dashboard** &rarr; **Workers & Pages** &rarr; **`keycraft-typing-tutor`** &rarr; **Deployments**.
2. Find any previous deployment that worked cleanly, click **`...`** (three dots) on the right &rarr; click **Rollback to this deployment**.
3. The live URL switches back within seconds.

---

## 5. Custom `.com` Domain Guide (Once Ready)

Hosting is **$0**, CDN is **$0**, and SSL is **$0**, but registering a `.com` domain always has an annual registry fee:
- **Cloudflare Registrar (Best at-cost rate):** **~$10.44 – $11.00/year** (same price for initial registration & yearly renewal, free WHOIS privacy, free SSL).
- **Porkbun:** **~$11.81/year** (transparent renewal, allows external nameservers).
- **Namecheap:** First-year promo (~$11–$12), renews higher (**~$18.68 – $20.18/year**).

**DNS Safety Rule:** If you later bring an existing `.com` domain used for business email (Google Workspace, Zoho Mail, etc.), always back up MX, SPF, DKIM, and DMARC TXT records before switching DNS/nameservers.

---

## 6. Pending Manual Actions (Only What Requires Your Browser Account UI)

1. **Enable Automatic Push-to-Deploy from GitHub (1-time token):**
   - Go to **Cloudflare Dashboard** &rarr; **My Profile** &rarr; **API Tokens** &rarr; **Create Token** &rarr; **Create Custom Token**.
   - Grant permission: **Account** &rarr; **Cloudflare Pages** &rarr; **Edit**, then copy the token.
   - Go to **GitHub** (`https://github.com/sagarsopank/keycraft-typing-tutor/settings/secrets/actions/new`), create secret **`CLOUDFLARE_API_TOKEN`**, and paste the token. *(Never paste tokens in chat.)*
2. **Allow Production Domain in Supabase Email Verification & Password Reset Links:**
   - Open your **KeyCraft** Supabase project (`kknecjzzmxjypkrzascx`) &rarr; **Authentication** &rarr; **URL Configuration**.
   - Set **Site URL** to: `https://keycraft-typing-tutor.pages.dev`
   - Add these **Redirect URLs**:
     - `https://keycraft-typing-tutor.pages.dev/**`
     - `https://*.keycraft-typing-tutor.pages.dev/**`
     - `http://localhost:3000/**`
   - Click **Save Changes**.
3. **Google Search Console, GA4 & AdSense Configuration:**
   - **Search Console (Verification File Live):** [`public/googlea67e8e17861e6bb8.html`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/googlea67e8e17861e6bb8.html) is live at `https://keycraft-typing-tutor.pages.dev/googlea67e8e17861e6bb8.html`. Click **Verify** in Google Search Console, then submit `https://keycraft-typing-tutor.pages.dev/sitemap.xml`.
   - **GA4 (Live):** Measurement ID `G-WM89M9EPTL` is saved in `.env.local` and GitHub Actions Variables (`VITE_GA4_MEASUREMENT_ID`) and verified active in live production.
   - **Google AdSense:** AdSense requires a custom top-level domain (such as `.com`) before approval; do not apply using only `.pages.dev`. Once on a custom domain, set `VITE_ADSENSE_CLIENT_ID` (`ca-pub-...`) and `VITE_ADSENSE_SLOT_ID` in GitHub Variables and replace [`public/ads.txt`](file:///c:/Users/Administrator/Desktop/Keycraft%20Typing%20Bakcups/public/ads.txt).
4. **Custom `.com` Domain (Optional Next Step):**
   - Let me know whether you already own a `.com` domain or what domain name you would like to check before registering.
