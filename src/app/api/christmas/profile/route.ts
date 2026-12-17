import type { NextRequest } from 'next/server';
import { assertSameOrigin, json, readJson, requireUser } from '@/lib/christmas/api-guard';
import { validateName, validatePhone, normalizeName } from '@/lib/christmas/validation';
import { createAdminClient } from '@/lib/supabase/admin';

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

  // Google metadata is read from the verified Supabase session, never from the browser body.
  // A mismatch creates an admin-review signal only; it does not restrict play or scoring.
  const googleName = user.googleName ? normalizeName(user.googleName) : null;
  const nameMismatch = Boolean(googleName && normalizeName(name.value).toLocaleLowerCase() !== googleName.toLocaleLowerCase());
  const admin = createAdminClient();
  const { error } = await admin.from('game_profiles').upsert({
    user_id: user.id,
    email: user.email,
    display_name: name.value,
    phone: phone.value,
    google_name: googleName,
    name_mismatch: nameMismatch,
    review_status: nameMismatch ? 'pending' : 'clear',
    review_reason: nameMismatch ? 'Entered display name differs from Google profile name.' : null,
  }, { onConflict: 'user_id' });
  if (error) {
    console.error('[christmas] profile save failed:', error.code, error.message);
    return json({ error: 'save_failed' }, 500);
  }
  return json({ ok: true, displayName: name.value, phone: phone.value });
}
