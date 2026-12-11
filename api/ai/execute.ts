import type { VercelRequest, VercelResponse } from '../_lib/types.js';
import { z } from 'zod';
import { getAuthenticatedUser, getSupabaseAdmin } from '../_lib/supabaseAdmin.ts';

const ExecuteBodySchema = z.object({
  type: z.enum([
    'create_task',
    'update_task',
    'complete_task',
    'delete_task',
    'create_reminder',
    'update_reminder',
    'create_goal',
    'update_goal',
    'save_note',
    'complete_study_session',
    'reschedule_study_session',
  ]),
  params: z.record(z.unknown()),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { user, error: authError } = await getAuthenticatedUser(req.headers.authorization);
  const admin = getSupabaseAdmin();
  if (!user || !admin) {
    return res.status(401).json({ error: authError || 'Unauthorized' });
  }

  const parsed = ExecuteBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid action payload', details: parsed.error.flatten() });
  }

  const { type, params } = parsed.data;

  try {
    switch (type) {
      case 'create_task': {
        const title = String(params.title || '').trim();
        if (!title) return res.status(400).json({ error: 'Task title is required.' });
        const { data, error } = await admin
          .from('tasks')
          .insert({
            user_id: user.id,
            title,
            description: params.description ? String(params.description) : null,
            priority: ['critical', 'high', 'normal', 'low'].includes(String(params.priority))
              ? String(params.priority)
              : 'normal',
            category: params.category ? String(params.category) : 'General',
            due_at: params.due_at ? String(params.due_at) : null,
            timezone: params.timezone ? String(params.timezone) : 'UTC',
          })
          .select()
          .single();
        if (error) throw error;
        return res.status(200).json({ executed: type, record: data });
      }

      case 'complete_task': {
        const taskId = String(params.id || '');
        if (!taskId) return res.status(400).json({ error: 'Task id is required.' });
        const { data, error } = await admin
          .from('tasks')
          .update({ status: 'completed', completed_at: new Date().toISOString() })
          .eq('id', taskId)
          .eq('user_id', user.id)
          .select()
          .single();
        if (error) throw error;
        return res.status(200).json({ executed: type, record: data });
      }

      case 'delete_task': {
        const taskId = String(params.id || '');
        if (!taskId) return res.status(400).json({ error: 'Task id is required.' });
        const { error } = await admin
          .from('tasks')
          .delete()
          .eq('id', taskId)
          .eq('user_id', user.id);
        if (error) throw error;
        return res.status(200).json({ executed: type, deletedId: taskId });
      }

      case 'create_reminder': {
        const title = String(params.title || '').trim();
        const scheduledAt = String(params.scheduled_at || '').trim();
        if (!title || !scheduledAt) {
          return res.status(400).json({ error: 'Reminder title and scheduled_at are required.' });
        }
        const { data, error } = await admin
          .from('reminders')
          .insert({
            user_id: user.id,
            title,
            message: params.message ? String(params.message) : null,
            scheduled_at: scheduledAt,
            timezone: params.timezone ? String(params.timezone) : 'UTC',
          })
          .select()
          .single();
        if (error) throw error;
        return res.status(200).json({ executed: type, record: data });
      }

      case 'create_goal': {
        const title = String(params.title || '').trim();
        if (!title) return res.status(400).json({ error: 'Goal title is required.' });
        const { data, error } = await admin
          .from('goals')
          .insert({
            user_id: user.id,
            title,
            description: params.description ? String(params.description) : null,
            target_date: params.target_date ? String(params.target_date) : null,
          })
          .select()
          .single();
        if (error) throw error;
        return res.status(200).json({ executed: type, record: data });
      }

      case 'save_note': {
        const title = String(params.title || '').trim();
        const content = String(params.content || '');
        if (!title) return res.status(400).json({ error: 'Note title is required.' });
        const { data, error } = await admin
          .from('notes')
          .insert({
            user_id: user.id,
            title,
            content,
            category: params.category ? String(params.category) : 'General',
            pinned: Boolean(params.pinned),
          })
          .select()
          .single();
        if (error) throw error;
        return res.status(200).json({ executed: type, record: data });
      }

      case 'complete_study_session': {
        const sessionId = String(params.id || '');
        if (!sessionId) return res.status(400).json({ error: 'Study session id is required.' });
        const { data, error } = await admin
          .from('study_sessions')
          .update({ status: 'completed', completed_at: new Date().toISOString() })
          .eq('id', sessionId)
          .eq('user_id', user.id)
          .select()
          .single();
        if (error) throw error;
        return res.status(200).json({ executed: type, record: data });
      }

      case 'reschedule_study_session': {
        const sessionId = String(params.id || '');
        const scheduledStart = String(params.scheduled_start || '');
        if (!sessionId || !scheduledStart) {
          return res.status(400).json({ error: 'Study session id and scheduled_start are required.' });
        }
        const { data, error } = await admin
          .from('study_sessions')
          .update({ status: 'planned', scheduled_start: scheduledStart })
          .eq('id', sessionId)
          .eq('user_id', user.id)
          .select()
          .single();
        if (error) throw error;
        return res.status(200).json({ executed: type, record: data });
      }

      default:
        return res.status(400).json({ error: `Unsupported action type: ${type}` });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Action execution failed.';
    return res.status(500).json({ error: message });
  }
}
