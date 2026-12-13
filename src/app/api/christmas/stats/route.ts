import { json } from '@/lib/christmas/api-guard';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public aggregate only: no names, emails, or phone numbers. */
export async function GET() {
  const admin = createAdminClient();
  const { count, error } = await admin.from('game_profiles').select('user_id', { count: 'exact', head: true });
  if (error) {
    console.error('[christmas] stats failed:', error.code, error.message);
    return json({ error: 'stats_unavailable' }, 500);
  }
  return json({ membersSoFar: count ?? 0 });
}
