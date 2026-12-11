import type { NextRequest } from 'next/server';
import { assertSameOrigin, json, requireUser } from '@/lib/christmas/api-guard';
import { createAdminClient } from '@/lib/supabase/admin';
import { ENGINE_VERSION, MAX_TICKS } from '@/lib/christmas/engine';
import { isDevMock, mockStart } from '@/lib/christmas/dev-mock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Begin a run: the SERVER picks the seed and timestamps the start. */
export async function POST(req: NextRequest) {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;

  if (isDevMock()) {
    const r = mockStart();
    return json(r.body, r.status);
  }

  const { user } = await requireUser();
  if (!user) return json({ error: 'unauthorized' }, 401);

  const admin = createAdminClient();
  const { data, error } = await admin.rpc('christmas_start_run', {
    p_user_id: user.id,
    p_engine_version: ENGINE_VERSION,
  });

  if (error) {
    if (error.message.includes('rate_limited')) return json({ error: 'rate_limited' }, 429);
    if (error.message.includes('profile_required')) return json({ error: 'profile_required' }, 409);
    console.error('[christmas] start failed:', error.code, error.message);
    return json({ error: 'start_failed' }, 500);
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return json({ error: 'start_failed' }, 500);

  return json({
    sessionId: row.o_session_id,
    seed: Number(row.o_seed),
    engineVersion: ENGINE_VERSION,
    maxTicks: MAX_TICKS,
  });
}
