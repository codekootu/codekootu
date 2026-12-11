import { createClient } from '@supabase/supabase-js';

/**
 * Service-role client — SERVER ONLY (route handlers / server actions).
 * The key lives in SUPABASE_SERVICE_ROLE_KEY (no NEXT_PUBLIC_ prefix, so Next never
 * ships it to the browser). Never import this file from a 'use client' module.
 */
export function createAdminClient() {
  if (typeof window !== 'undefined') {
    throw new Error('createAdminClient() must never run in the browser');
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase service role is not configured');
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
