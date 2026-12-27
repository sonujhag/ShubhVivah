# ShubhVivah — All-India Multi-Community Matrimony App

A mobile-first, Shaadi.com-style matrimony MVP built with **Angular 19 (standalone + signals)**, **Tailwind CSS**, **PWA**, **Capacitor (Android)**, and **Supabase (Auth + PostgreSQL + RLS + Storage + Realtime)**.

Works on **Web, PWA, and Android APK** from one codebase!

## Key Features

- **All-India / All-Communities:** Supports all major religions, communities, mother tongues, and all Indian states/UTs + NRI.
- **Privacy-First Architecture:** Phone & Email live in a separate `profile_contacts` table strictly protected by Row Level Security — unlocked ONLY for mutually accepted (non-blocked) matches!
- **4-Step Onboarding Wizard:** Basic & community details, career & location, family & lifestyle, partner preferences & photo privacy.
- **Smart Match Score (%):** Calculates compatibility against partner preferences (`Age`, `Religion`, `Community`, `Mother Tongue`, `Location`, `Diet`, `Marital Status`, `Height`, `Income`).
- **Photo Manager with Auto-Compression:** Client-side compression (~150 KB/photo) so Supabase Free 1 GB Storage holds 6,500+ photos, plus `Visible to All` vs `Accepted Matches Only` privacy!
- **Interests & Matching Flow:** Send, Accept, Decline, Cancel, Shortlist, and "Who Viewed Me".
- **Real-Time 1-to-1 Chat:** Instant messaging for accepted matches via Supabase Realtime.
- **1-Click WhatsApp & Call:** Unlocked on mutual accepted match.
- **Safety & Admin Moderation:** Block, Report, Hide Profile, and Admin Panel (Verify blue tick, Suspend, Review reports).

## Setup (3 Minutes)

1. Create a **new** free Supabase project (e.g. `shubhvivah`) at [supabase.com](https://supabase.com). *(Free plan allows 2 active projects — separate from GymFlow!)*
2. Open **SQL Editor → New Query**, paste and run [`supabase/schema.sql`](./supabase/schema.sql).
3. *(For fast testing)* Go to **Authentication → Sign In / Providers → Email** → turn **Confirm email = OFF**.
4. Go to **Settings → API Keys**, copy your Project URL & Publishable/Anon key, and paste into:
   - `src/environments/environment.ts`
   - `src/environments/environment.prod.ts`
5. *(Optional)* Make yourself Admin via SQL Editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'YOUR_EMAIL@example.com';
   ```

## Run Locally (Port 4300 — won't clash with GymFlow's 4200!)

```powershell
cd shubhvivah
npm run start:mobile
```

- PC: `http://localhost:4300`
- Phone (same Wi-Fi): `http://<YOUR_PC_IP>:4300`

## Cloud Android APK Build (GitHub Actions)

Push `shubhvivah` to a new GitHub repo (e.g. `shubhvivah-app`). `.github/workflows/build-apk.yml` automatically builds and uploads **`shubhvivah-android-apk`** (`app-debug.apk`) in ~2 minutes — no Android Studio required!
