# ShubhVivah — All-India Matrimony Platform

<p align="center">
  <strong>A modern, privacy-first matrimony application built for all Indian communities.</strong><br/>
  One codebase powering <strong>Web</strong>, <strong>Installable PWA</strong>, and <strong>Native Android APK</strong>.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Angular-19-DD0031?style=flat-square&logo=angular&logoColor=white" alt="Angular 19" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Capacitor-7_Android-119EFF?style=flat-square&logo=capacitor&logoColor=white" alt="Capacitor Android" />
  <img src="https://img.shields.io/badge/Supabase-Auth_·_DB_·_Storage_·_Realtime-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/CI-GitHub_Actions_APK-2088FF?style=flat-square&logo=githubactions&logoColor=white" alt="GitHub Actions" />
</p>

---

## Highlights

- **Inclusive Multi-Community Discovery:** Supports all major religions, communities, mother tongues, and all Indian states/UTs including NRI profiles.
- **Privacy-by-Design Security:** Public biodata (`profiles`) is strictly decoupled from contact details (`profile_contacts`). PostgreSQL Row Level Security (RLS) ensures phone numbers and emails are **never exposed** unless both users have a mutually accepted, non-blocked match.
- **Real-Time 1-to-1 Messaging:** Instant chat powered by Supabase Realtime (`postgres_changes`), gated at the database layer to matched participants only.
- **Smart Compatibility Scoring:** Calculates live percentage match scores across age, height, marital status, religion, community, mother tongue, location, diet, and income preferences.
- **Optimized Media Pipeline:** Client-side canvas compression optimizes uploaded photos (~150 KB/image) before saving to Supabase Storage, with per-profile visibility controls (`All Members` / `Accepted Matches Only`).
- **Safety & Moderation Suite:** Built-in profile verification badges (`is_verified` trigger-protected), user blocking (atomically revokes interests & shortlists), abuse reporting, profile hide toggle, and an Admin moderation dashboard.
- **Mobile-First Cross-Platform:** Responsive desktop sidebar + mobile bottom navigation, PWA Service Worker support, and automated cloud Android APK builds via GitHub Actions.

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Client["Cross-Platform Client (Angular 19 + Signals)"]
    Web["Web / PWA"]
    APK["Android App (Capacitor 7)"]
  end

  subgraph Backend["Supabase Backend (Zero Custom Server)"]
    Auth["Supabase Auth"]
    PG["PostgreSQL + Strict RLS"]
    RT["Realtime (Live Chat)"]
    Store["Storage (profile-photos)"]
  end

  Web --> Auth & PG & RT & Store
  APK --> Auth & PG & RT & Store
```

### Database Schema (`supabase/schema.sql`)
- `profiles` · Public-safe biodata (trigger-protected admin flags)
- `profile_contacts` · Isolated private phone/email/WhatsApp (mutual-match RLS)
- `profile_photos` · Storage metadata & privacy visibility
- `partner_preferences` · Matching criteria for compatibility scoring
- `interests` · Request/accept/decline workflow with canonical uniqueness
- `shortlists` · `profile_views` · `blocks` · `reports`
- `conversations` · `messages` · Realtime-enabled 1-to-1 chat
- `admins` · Role-gated moderation & verification

### Atomic RPC Functions (`SECURITY INVOKER`)
- `send_interest` · Prevents duplicate, self, and blocked requests
- `respond_interest` · Atomically accepts interest and creates a chat conversation
- `get_or_create_conversation` · Strictly verifies mutual match before opening chat
- `record_profile_view` · Upserts latest visit timestamp
- `block_user` · Blocks user and cleans up active interests/shortlists atomically

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | Angular 19 (Standalone Components, Signals, Lazy Routes), TypeScript |
| Styling | Tailwind CSS 3.4 (Mobile-first, custom rose-crimson & gold design system) |
| Offline / Install | Angular Service Worker (PWA Manifest & Caching) |
| Mobile Runtime | Capacitor 7 (Android WebView, custom launcher icons & splash screens) |
| Backend | Supabase (PostgreSQL, Row Level Security, Auth, Storage, Realtime) |
| CI/CD | GitHub Actions (automated Android APK builds) |

---

## Local Development

```bash
npm install
npm run start:mobile   # Starts dev server on http://0.0.0.0:4300
```

Configure your Supabase credentials in `src/environments/environment.ts` and `src/environments/environment.prod.ts`, then run `supabase/schema.sql` in your Supabase SQL Editor.

```bash
npm run build          # Production build + PWA service worker
npm run cap:sync       # Sync compiled assets to Capacitor Android project
```

---

## Cloud Android APK Build

Every push to `main` triggers [`.github/workflows/build-apk.yml`](./.github/workflows/build-apk.yml), which builds a production Angular bundle, syncs Capacitor Android, compiles `app-debug.apk` with Gradle + Java 21, and uploads it as a downloadable artifact (`shubhvivah-android-apk`).

---

## Author

Built by **Sonu Jha** — [GitHub](https://github.com/sonujhag)
