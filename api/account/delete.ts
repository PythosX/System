import type { VercelRequest, VercelResponse } from '../_lib/types.js';
import { getAuthenticatedUser, getSupabaseAdmin } from '../_lib/supabaseAdmin.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { user, error: authError } = await getAuthenticatedUser(req.headers.authorization);
  const admin = getSupabaseAdmin();

  if (!user || !admin) {
    return res.status(401).json({ error: authError || 'Unauthorized' });
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.status(200).json({ deleted: true });
}
