import handler from '../../api/reminders/process.ts';
import { createNetlifyHandler } from '../_lib/legacy-adapter.mjs';

// Retains the existing /api/reminders/process endpoint for protected manual
// calls. Set CRON_SECRET in Netlify environment variables in production.
export default createNetlifyHandler(handler);
