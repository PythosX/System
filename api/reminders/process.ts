import type { VercelRequest, VercelResponse } from '../_lib/types.js';
import webpush from 'web-push';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const rawAuth = Array.isArray(req.headers.authorization)
      ? req.headers.authorization[0]
      : req.headers.authorization;
    const provided = req.headers['x-cron-secret'] || rawAuth?.replace('Bearer ', '');
    if (provided !== cronSecret) {
      return res.status(401).json({ error: 'Invalid cron secret' });
    }
  }

  const admin = getSupabaseAdmin();
  const vapidPublic = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:admin@example.com';

  if (!admin || !vapidPublic || !vapidPrivate) {
    return res.status(503).json({
      error: 'Push delivery is not configured. Missing Supabase Admin or VAPID keys.',
    });
  }

  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

  const nowIso = new Date().toISOString();
  const { data: dueReminders, error: fetchError } = await admin
    .from('reminders')
    .select('*')
    .eq('status', 'pending')
    .lte('scheduled_at', nowIso)
    .limit(50);

  if (fetchError) {
    return res.status(500).json({ error: fetchError.message });
  }

  let sentCount = 0;
  let failedCount = 0;

  for (const reminder of dueReminders || []) {
    // Atomic claim to prevent duplicate delivery across concurrent workers
    const { data: claimed } = await admin
      .from('reminders')
      .update({ status: 'processing' })
      .eq('id', reminder.id)
      .eq('status', 'pending')
      .select()
      .maybeSingle();

    if (!claimed) continue;

    const { data: subscriptions } = await admin
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', reminder.user_id);

    if (!subscriptions || subscriptions.length === 0) {
      await admin
        .from('reminders')
        .update({
          status: 'failed',
          retry_count: (reminder.retry_count || 0) + 1,
          last_error: 'No active push subscription registered for user.',
        })
        .eq('id', reminder.id);
      failedCount++;
      continue;
    }

    let delivered = false;
    let lastError = '';

    for (const sub of subscriptions) {
      try {
        await webpush.sendNotification(
          sub.subscription_data as webpush.PushSubscription,
          JSON.stringify({
            title: `SYSTEM // ${reminder.title}`,
            body: reminder.message || 'Scheduled reminder is due.',
            url: '/chronicle',
            tag: `reminder-${reminder.id}`,
          })
        );
        delivered = true;
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Web Push error';
      }
    }

    if (delivered) {
      await admin
        .from('reminders')
        .update({
          status: 'sent',
          delivered_at: new Date().toISOString(),
          last_error: null,
        })
        .eq('id', reminder.id);
      sentCount++;
    } else {
      const nextRetry = (reminder.retry_count || 0) + 1;
      await admin
        .from('reminders')
        .update({
          status: nextRetry < 3 ? 'pending' : 'failed',
          retry_count: nextRetry,
          last_error: lastError,
        })
        .eq('id', reminder.id);
      failedCount++;
    }
  }

  return res.status(200).json({
    processed: (dueReminders || []).length,
    sent: sentCount,
    failed: failedCount,
  });
}
