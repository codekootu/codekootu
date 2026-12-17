import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { canAccessChristmasGame } from '@/lib/christmas/launch';
import { isBlockedChristmasEmail } from '@/lib/christmas/blocked-emails';

const NO_STORE = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Content-Type-Options': 'nosniff',
};

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/**
 * CSRF / cross-origin guard for state-changing requests.
 * Cookies are SameSite=Lax already; on top of that we require a same-origin Origin
 * header and a JSON content type (which forces a CORS preflight for other sites).
 */
export function assertSameOrigin(req: NextRequest): NextResponse | null {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (!origin || !host) return json({ error: 'forbidden' }, 403);
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return json({ error: 'forbidden' }, 403);
  }
  if (originHost !== host) return json({ error: 'forbidden' }, 403);
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return json({ error: 'forbidden' }, 403);
  if (!(req.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) {
    return json({ error: 'unsupported_media_type' }, 415);
  }
  return null;
}

/** Read a JSON body with a hard size cap. */
export async function readJson(req: Request, maxBytes = 64 * 1024): Promise<unknown | null> {
  const declaredLength = Number(req.headers.get('content-length') ?? 0);
  if (declaredLength > maxBytes) return null;

  const reader = req.body?.getReader();
  if (!reader) return null;

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

/**
 * A flagged identity is denied access to the game and game APIs until an admin
 * explicitly changes review_status to 'reviewed'. The profile submission route
 * can still create the initial flag because profiles without a review row pass.
 */
export async function isIdentityReviewBlocked(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from('game_profiles')
    .select('review_status')
    .eq('user_id', userId)
    .maybeSingle();

  // If the migration has not been applied yet, don't lock out every player.
  if (error) {
    console.error('[christmas] identity review lookup failed:', error.code, error.message);
    return false;
  }

  return data?.review_status === 'pending' || data?.review_status === 'high_priority';
}

/** Verified user (JWT validated by Supabase Auth, not just read from the cookie). */
export async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user || !user.email || isBlockedChristmasEmail(user.email) || !canAccessChristmasGame(user)) {
    return { supabase, user: null as null, identityReviewBlocked: false };
  }

  if (await isIdentityReviewBlocked(supabase, user.id)) {
    return { supabase, user: null as null, identityReviewBlocked: true };
  }

  const metadata = user.user_metadata ?? {};
  const isGoogleAccount = user.app_metadata?.provider === 'google'
    || (Array.isArray(user.app_metadata?.providers) && user.app_metadata.providers.includes('google'));
  const googleName = isGoogleAccount
    ? (typeof metadata.full_name === 'string' ? metadata.full_name : typeof metadata.name === 'string' ? metadata.name : null)
    : null;
  return {
    supabase,
    identityReviewBlocked: false,
    user: { id: user.id, email: user.email.toLowerCase(), googleName },
  };
}
