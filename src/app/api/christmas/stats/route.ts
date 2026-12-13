import { json } from '@/lib/christmas/api-guard';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public aggregate only: no names, emails, or phone numbers. */
export async function GET() {
  try {
    const admin = createAdminClient();
    const { count, error } = await admin
      .from('game_profiles')
      .select('user_id', { count: 'exact', head: true });

    if (error) {
      console.error('[christmas] stats query failed:', error.code, error.message);
      return json({ membersSoFar: null, unavailable: true });
    }
    return json({ membersSoFar: count ?? 0 });
  } catch (error) {
    // Missing server credentials must not take down the public countdown page.
    console.error('[christmas] stats service unavailable:', error instanceof Error ? error.message : 'unknown error');
    return json({ membersSoFar: null, unavailable: true });
  }
}
