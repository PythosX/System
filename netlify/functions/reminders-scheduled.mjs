import reminderHandler from '../../api/reminders/process.ts';
import { invokeLegacyHandler } from '../_lib/legacy-adapter.mjs';

/**
 * Netlify invokes this function on the configured UTC schedule.
 * It calls the same reminder processor as the API endpoint, without making
 * an HTTP request back to the deployed site.
 */
export default async function scheduledReminders() {
  const headers = {};
  if (process.env.CRON_SECRET) {
    headers['x-cron-secret'] = process.env.CRON_SECRET;
  }

  const result = await invokeLegacyHandler(reminderHandler, {
    method: 'GET',
    headers,
    body: null,
    url: 'https://internal.invalid/api/reminders/process',
  });

  console.log('Scheduled reminder run:', JSON.stringify({
    status: result.statusCode,
    ...(result.body && typeof result.body === 'object' ? result.body : {}),
  }));

  if (result.statusCode >= 400) {
    throw new Error(`Reminder processing failed with status ${result.statusCode}.`);
  }

  return new Response(null, { status: 200 });
}

export const config = {
  schedule: '*/5 * * * *',
};
