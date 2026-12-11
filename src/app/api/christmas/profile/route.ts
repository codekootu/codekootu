import type { NextRequest } from 'next/server';
import { assertSameOrigin, json, readJson, requireUser } from '@/lib/christmas/api-guard';
import { validateName, validatePhone } from '@/lib/christmas/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Save name + phone. Email is taken from the verified session, never from the body. */
export async function POST(req: NextRequest) {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;

  const { supabase, user } = await requireUser();
  if (!user) return json({ error: 'unauthorized' }, 401);

  const body = (await readJson(req)) as { displayName?: unknown; phone?: unknown } | null;
  if (!body || typeof body !== 'object') return json({ error: 'bad_request' }, 400);

  const name = validateName(body.displayName);
  const phone = validatePhone(body.phone);
  if (!name.ok) return json({ error: 'invalid', field: 'displayName', message: name.error }, 422);
  if (!phone.ok) return json({ error: 'invalid', field: 'phone', message: phone.error }, 422);

  // Uses the player's own JWT => RLS + the identity trigger apply.
  // NOTE: not .upsert(): its ON CONFLICT DO UPDATE would SET user_id/email too, and those
  // columns are (deliberately) not updatable by players -> "permission denied" (42501).
  const changes = { display_name: name.value, phone: phone.value };
  const updateExisting = () => supabase.from('game_profiles').update(changes).eq('user_id', user.id);

  const { data: existing, error: lookupErr } = await supabase
    .from('game_profiles')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (lookupErr) {
    console.error('[christmas] profile lookup failed:', lookupErr.code, lookupErr.message);
    return json({ error: 'save_failed' }, 500);
  }

  let error;
  if (existing) {
    ({ error } = await updateExisting());
  } else {
    ({ error } = await supabase
      .from('game_profiles')
      .insert({ user_id: user.id, email: user.email, ...changes }));
    // two tabs saving at once: the other insert won, so just update
    if (error?.code === '23505') ({ error } = await updateExisting());
  }
  if (error) {
    console.error('[christmas] profile save failed:', error.code, error.message);
    return json({ error: 'save_failed' }, 500);
  }
  return json({ ok: true, displayName: name.value, phone: phone.value });
}
