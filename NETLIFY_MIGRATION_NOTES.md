# SYSTEM — Netlify migration patch

This patch is designed to be merged into the existing repository root. It does not replace the application or its existing `api/` handlers.

## Files in this patch

- `netlify.toml` — Vite build, function directory, API rewrites, and SPA fallback.
- `netlify/functions/_legacy-adapter.mjs` — adapter for existing `(req, res)` handlers.
- `netlify/functions/ai-chat.mjs` — keeps `/api/ai/chat`.
- `netlify/functions/ai-execute.mjs` — keeps `/api/ai/execute`.
- `netlify/functions/account-delete.mjs` — keeps `/api/account/delete`.
- `netlify/functions/reminders-process.mjs` — keeps `/api/reminders/process` for protected manual calls.
- `netlify/functions/reminders-scheduled.mjs` — invokes the same reminder processor every five minutes.
- `.env.example` — blank list of required environment variable names.
- `README.md` — updated Netlify setup and deployment guide.
- `src/features/calendar/ChroniclePage.tsx` and `src/features/settings/SettingsPage.tsx` — hosting instructions updated from Vercel Cron to Netlify Scheduled Functions.

## Apply using GitHub's browser interface

1. Open the existing repository on GitHub.
2. Upload the files/folders from this ZIP to the repository root, allowing GitHub to replace files with the same paths.
3. Keep all existing application files and folders. Do not replace the whole repository with only this patch.
4. In GitHub, delete the old `vercel.json` file. Netlify reads `netlify.toml` instead.
5. If `.env` is tracked in GitHub, delete it from the repository. Then rotate any credentials that were exposed. Do not upload `.env` from your local project.
6. Import the repository into Netlify and follow the Netlify section in `README.md`.

## Netlify settings

- Base directory: repository root (leave blank)
- Build command: `npm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions`
- Node: 22 (also set in `netlify.toml`)

## Important behavior

The scheduled function is configured for `*/5 * * * *` (every five minutes, UTC). Netlify Scheduled Functions are only triggered for published deploys and have a 30-second runtime limit. The app's existing reminder processor fetches up to 50 due reminders each run. Confirm the scheduled function is visible in Netlify's Functions dashboard after publishing.

The API handlers still depend on the existing Supabase schema, server environment variables, Gemini key, and VAPID configuration. This patch does not create provider accounts or configure database credentials.
