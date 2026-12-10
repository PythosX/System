# SYSTEM — Cinematic AI Productivity & Exam Management System

A production-oriented, manhwa-inspired personal productivity and adaptive study management web application built with React 19, TypeScript, Tailwind CSS 4, Motion, GSAP, Supabase, and Vercel Serverless Functions.
<br>
vercel need premium to deploy 
domain moving to netlify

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

## Vercel Deployment & Push Notifications

1. Push this repository to GitHub/GitLab and import it in **Vercel**.
2. Add all variables from `.env.example` in **Vercel Project Settings -> Environment Variables**.
3. Generate VAPID keys for Web Push:
   ```bash
   npx web-push generate-vapid-keys
   ```
4. `vercel.json` configures a cron job hitting `/api/reminders/process` every 5 minutes (`*/5 * * * *`).
   - **Hosting limitation**: On Vercel Hobby plans, cron jobs are limited in frequency (typically once per day); for 5-minute reminder precision, use Vercel Pro or an external scheduler calling `POST /api/reminders/process` with `Authorization: Bearer <CRON_SECRET>`.

---

## Testing & Verification

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint check
npm test            # Vitest + React Testing Library suite
npm run build       # Production Vite bundle
```
