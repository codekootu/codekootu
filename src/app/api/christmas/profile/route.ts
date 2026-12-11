import type { NextRequest } from 'next/server';
import { assertSameOrigin, json, readJson, requireUser } from '@/lib/christmas/api-guard';
import { validateName, validatePhone } from '@/lib/christmas/validation';
import { MOCK_USER, isDevMock, mockSaveProfile } from '@/lib/christmas/dev-mock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Save name + phone. Email is taken from the verified session, never from the body. */
export async function POST(req: NextRequest) {
  const blocked = assertSameOrigin(req);
  if (blocked) return blocked;

  const mock = isDevMock();
  const { supabase, user } = mock ? { supabase: null, user: MOCK_USER } : await requireUser();
  if (!user) return json({ error: 'unauthorized' }, 401);

  const body = (await readJson(req)) as { displayName?: unknown; phone?: unknown } | null;
  if (!body || typeof body !== 'object') return json({ error: 'bad_request' }, 400);

  const name = validateName(body.displayName);
  const phone = validatePhone(body.phone);
  if (!name.ok) return json({ error: 'invalid', field: 'displayName', message: name.error }, 422);
  if (!phone.ok) return json({ error: 'invalid', field: 'phone', message: phone.error }, 422);

  if (mock) {
    mockSaveProfile(name.value, phone.value);
    return json({ ok: true, displayName: name.value, phone: phone.value });
  }

  // Uses the player's own JWT => RLS + the identity trigger apply.
  const { error } = await supabase!.from('game_profiles').upsert(
    {
      user_id: user.id,
      email: user.email,
      display_name: name.value,
      phone: phone.value,
    },
    { onConflict: 'user_id' }
  );
  if (error) {
    console.error('[christmas] profile upsert failed:', error.code, error.message);
    return json({ error: 'save_failed' }, 500);
  }
  return json({ ok: true, displayName: name.value, phone: phone.value });
}
