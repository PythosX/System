import type { VercelRequest, VercelResponse } from '../_lib/types.js';
import { z } from 'zod';
import { getAuthenticatedUser, checkRateLimit } from '../_lib/supabaseAdmin.ts';
import { getAIProvider } from '../_lib/aiProvider.ts';

const ChatBodySchema = z.object({
  message: z.string().min(1).max(2000),
  mode: z.enum(['upgrade', 'exam']),
  timezone: z.string().min(1).max(64).default('UTC'),
  aiStyle: z.enum(['concise', 'balanced', 'detailed']).default('balanced'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(20)
    .default([]),
  contextSummary: z.string().max(4000).default(''),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { user, error: authError } = await getAuthenticatedUser(req.headers.authorization);
  if (!user) {
    return res.status(401).json({ error: authError || 'Unauthorized' });
  }

  if (!checkRateLimit(`ai:${user.id}`, 25, 60_000)) {
    return res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment.' });
  }

  const parsed = ChatBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request payload', details: parsed.error.flatten() });
  }

  try {
    const provider = getAIProvider();
    const result = await provider.generate(parsed.data);
    return res.status(200).json({ ...result, provider: provider.name });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI processing failed.';
    return res.status(502).json({ error: message });
  }
}
