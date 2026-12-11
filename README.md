# SYSTEM — Cinematic AI Productivity & Exam Management System

A production-oriented, manhwa-inspired personal productivity and adaptive study management web application built with React 19, TypeScript, Tailwind CSS 4, Motion, GSAP, Supabase, and Netlify Functions.

## Core Features

- **Dual-Mode Architecture**:
  - **Upgrade Mode**: Quest Center (tasks, priorities, subtasks, recurring rules, list & board views, undo), Goal System (Main Missions with milestone-calculated progress), Chronicle (monthly calendar & timezone-aware reminders), and Memory Vault (pinned & categorized notes).
  - **Exam Mode (Training Room)**: Exam onboarding, subject & syllabus topic management, balanced study plan generator (reserves 20% buffer time, schedules revision & mock tests, documents assumptions), built-in Study Timer, and adaptive missed-session rescheduling.
- **AI Companion & Voice System**:
  - 4-state animated **AI Orb** (`idle`, `listening`, `thinking`, `responding`).
  - Push-to-talk Speech-to-Text (`SpeechRecognition` / `webkitSpeechRecognition`) with manual text fallback.
  - Optional Text-to-Speech (`speechSynthesis`) with mute controls.
  - Secure server-side Gemini adapter (`/api/ai/chat`) returning structured actions executed via `/api/ai/execute` with ownership checks.
- **RPG Progression & Insights**:
  - Level and XP calculated strictly from real completed tasks, milestones, and study sessions.
  - Recharts analytics in Insights.
- **PWA & Web Push Notifications**:
  - Service Worker (`public/sw.js`), Web App Manifest (`public/manifest.webmanifest`), and server-side due-reminder processor (`api/reminders/process.ts`).

---

## Asset Inventory

All local assets are organized under `public/assets/` and mapped in `src/config/assets.ts`:

- **Fonts** (`public/assets/fonts/`, SIL Open Font License 1.1):
  - `Orbitron` (Variable 400–900 + static) — system headings, labels, level indicators
  - `Space Grotesk` (Variable 300–700 + static) — main headings & readable UI text
  - `Oxanium` (Variable 200–800 + static) — navigation & tabular statistics
  - `Michroma` (Regular 400) — system badges
- **Videos** (`public/assets/videos/`):
  - `system-core-bg.mp4` (1920x1080, 30fps, 4.05 MB) — Main System & Dashboard backdrop
  - `hud-interface-frame.mp4` (1920x1080, 30fps, 0.71 MB) — HUD overlay
  - `upgrade-atmosphere.mp4` (1920x1080, 60fps, 13.82 MB) — Onboarding atmosphere
  - `exam-training-bg.mp4` (1920x1080, 30fps, 14.55 MB) — Exam Mode Training Room backdrop
  - `milestone-celebration.mp4` (4096x2160, 30fps, 17.57 MB) — Milestone celebration
  - `mode-transition.mp4` (3840x2160, 30fps, 29.77 MB) — Mode transition
  - `auth-portal-bg.mp4` (1920x1080, 30fps, 32.18 MB) — Authentication portal
  - `chronicle-ambient.mp4` (3840x2160, 24fps, 38.77 MB) — Chronicle ambient
  - `vault-ambient.mp4` (1920x1080, 30fps, 50.46 MB) — Memory Vault ambient

---

## Installation & Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your credentials:
   ```bash
   cp .env.example .env.local
   ```
   - `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` (client-safe)
   - `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
   - `GEMINI_API_KEY` (server-side only)
   - `VITE_VAPID_PUBLIC_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (for Web Push)

3. **Run development server**:
   ```bash
   npm run dev
   ```
   > **Note**: If Supabase keys are not yet configured, the Auth screen displays a clear configuration notice and lets you explore the app in an explicitly labelled **Local Demo Mode**.

---

## Supabase Setup

1. Create a new Supabase project.
2. Open the **SQL Editor** in Supabase and run `supabase/migrations/001_initial_schema.sql`.
3. This creates all 13 tables (`profiles`, `tasks`, `goals`, `goal_milestones`, `reminders`, `notes`, `exam_profiles`, `subjects`, `topics`, `study_sessions`, `assistant_conversations`, `assistant_messages`, `push_subscriptions`), `updated_at` triggers, auto-profile creation trigger, and **Row Level Security (RLS)** policies on every user-owned table.

---

## Netlify Deployment & Push Notifications (Free-plan compatible)

This repository is configured for Netlify. The existing API handlers remain in `api/`; thin Netlify adapters in `netlify/functions/` expose the same endpoints. The scheduled reminder function calls the existing reminder processor every five minutes.

### Browser-only deployment

1. Push the updated project files to the root of your GitHub repository. If you are applying the migration to an existing repository, upload/replace the files while preserving the rest of the project.
2. In Netlify, choose **Add new project -> Import an existing project**, connect GitHub, and select this repository.
3. In build settings, use:
   - **Base directory:** leave blank (repository root; `package.json` must be at the root).
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions` (also configured in `netlify.toml`).
4. Add the environment variables listed below in **Site configuration -> Environment variables**. Give the `VITE_` variables build-time availability and give server-only variables Functions/runtime availability. Do not put secrets in `netlify.toml`.
5. Deploy the site. Netlify builds the Vite frontend and deploys the API and scheduled functions.
6. After the first published deployment, open **Functions** in the Netlify site dashboard and confirm `reminders-scheduled` appears with a **Scheduled** label. Use **Run now** to test it once. Scheduled functions run only for published deploys, not deploy previews.

### Environment variables

Create these in Netlify. Use the values from your own Supabase, Google AI Studio, and VAPID configuration; never copy example or placeholder values.

| Variable | Used by |
|---|---|
| `VITE_SUPABASE_URL` | Frontend build |
| `VITE_SUPABASE_ANON_KEY` | Frontend build |
| `VITE_VAPID_PUBLIC_KEY` | Frontend build / browser push |
| `SUPABASE_URL` | Netlify Functions |
| `SUPABASE_SERVICE_ROLE_KEY` | Netlify Functions; secret |
| `GEMINI_API_KEY` | Netlify Functions; secret |
| `GEMINI_MODEL` | Netlify Functions |
| `VAPID_PUBLIC_KEY` | Netlify Functions |
| `VAPID_PRIVATE_KEY` | Netlify Functions; secret |
| `VAPID_SUBJECT` | Netlify Functions; e.g. `mailto:you@example.com` |
| `CRON_SECRET` | Protects manual reminder endpoint; secret |

`CRON_SECRET` should be a long, random value. The scheduled function supplies it internally when calling the existing reminder processor. Keep the same value private; do not put it in frontend variables.

### API routes retained

The frontend continues using its existing URLs; `netlify.toml` rewrites them to Netlify Functions:

- `POST /api/ai/chat`
- `POST /api/ai/execute`
- `POST /api/account/delete`
- `GET` or `POST /api/reminders/process` (protect manual calls with `CRON_SECRET`)

### Reminder timing and limits

`reminders-scheduled.mjs` runs every five minutes using UTC cron time. Netlify Scheduled Functions are available on all Netlify pricing plans, but each scheduled invocation has a 30-second execution limit. The processor currently fetches up to 50 due reminders per run. If a large number of reminders or push subscriptions causes an invocation to exceed the limit, the processor will need batching/queueing. Scheduled functions run only on published deploys.

### Security and cleanup

- Do not upload `.env`, `.env.local`, or any file containing real credentials to GitHub. Use `.env.example` only as a blank variable-name reference.
- If a real `.env` file or secret was committed to a public repository, rotate those credentials in the relevant provider dashboards. Removing the file from the latest commit alone does not invalidate exposed keys.
- Remove the old `vercel.json` from the GitHub repository after switching to Netlify; Netlify uses `netlify.toml` instead.
- Keep `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `VAPID_PRIVATE_KEY`, and `CRON_SECRET` server-side only.

### Supabase setup

The app still requires its Supabase project and schema. In the Supabase dashboard, open **SQL Editor** and run `supabase/migrations/001_initial_schema.sql` if it has not already been applied. Do not run the migration again on a live database without checking whether its statements are safe to re-run.

---

## Testing & Verification

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint check
npm test            # Vitest + React Testing Library suite
npm run build       # Production Vite bundle
```
