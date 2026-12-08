import { createClient } from '@supabase/supabase-js';

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function getAuthenticatedUser(authHeader: string | string[] | undefined) {
  const headerVal = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!headerVal || !headerVal.startsWith('Bearer ')) {
    return { user: null, error: 'Missing or invalid Authorization header.' };
  }
  const token = headerVal.slice(7).trim();
  if (!token) {
    return { user: null, error: 'Empty bearer token.' };
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return { user: null, error: 'Server Supabase configuration is missing.' };
  }

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    return { user: null, error: error?.message || 'Invalid session token.' };
  }

  return { user: data.user, error: null };
}

// Simple per-instance sliding window rate limiter for serverless functions
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}
