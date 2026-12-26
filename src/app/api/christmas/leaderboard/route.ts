import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public read-only access to the existing production ranking RPC. */
export async function GET(req: NextRequest) {
  const allRequested = req.nextUrl.searchParams.get('all') === '1';
  const rawLimit = Number(req.nextUrl.searchParams.get('limit') ?? (allRequested ? 1000 : 25));
  const rawOffset = Number(req.nextUrl.searchParams.get('offset') ?? 0);
  const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), 1000) : 25;
  const offset = Number.isInteger(rawOffset) ? Math.min(Math.max(rawOffset, 0), 10000) : 0;

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc('christmas_leaderboard', { p_limit: limit, p_offset: offset });
    if (error) {
      console.error('[christmas] public leaderboard RPC failed:', error.code);
      return NextResponse.json({ error: 'leaderboard_unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }

    // Public ranking comes from the service-role call. If a verified member session
    // exists, fetch only that member's own standing through their authenticated client.
    let me: { best: number; place: number; total: number } | null = null;
    try {
      const sessionClient = createClient();
      const { data: { user } } = await sessionClient.auth.getUser();
      if (user) {
        const { data: standing } = await sessionClient.rpc('christmas_my_standing');
        const row = Array.isArray(standing) ? standing[0] : standing;
        if (row) me = { best: Number(row.best_score), place: Number(row.place), total: Number(row.total_players) };
      }
    } catch {
      // Public leaderboard remains available if optional personal standing is unavailable.
    }

    const rows = (data ?? []).map((r: any) => ({
      place: Number(r.place),
      name: String(r.display_name ?? 'Player').slice(0, 40),
      score: Number(r.score),
      achievedAt: r.achieved_at ?? null,
      isMe: Boolean(me && me.place === Number(r.place)),
    }));
    const total = Number(data?.[0]?.total_players ?? me?.total ?? 0);
    return NextResponse.json({
      rows,
      top: allRequested ? rows : rows.slice(0, 5),
      total,
      limit,
      offset,
      hasMore: offset + rows.length < total,
      me,
    }, {
      headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
    });
  } catch {
    return NextResponse.json({ error: 'leaderboard_unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
