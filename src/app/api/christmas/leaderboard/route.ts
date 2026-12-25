import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Public read-only access to the existing production ranking RPC. */
export async function GET(req: NextRequest) {
  const rawLimit = Number(req.nextUrl.searchParams.get('limit') ?? 25);
  const rawOffset = Number(req.nextUrl.searchParams.get('offset') ?? 0);
  const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 25;
  const offset = Number.isInteger(rawOffset) ? Math.min(Math.max(rawOffset, 0), 10000) : 0;

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc('christmas_leaderboard', { p_limit: limit, p_offset: offset });
    if (error) {
      console.error('[christmas] public leaderboard RPC failed:', error.code);
      return NextResponse.json({ error: 'leaderboard_unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
    const rows = (data ?? []).map((r: any) => ({
      place: Number(r.place),
      name: String(r.display_name ?? 'Player').slice(0, 40),
      score: Number(r.score),
      achievedAt: r.achieved_at ?? null,
      isMe: Boolean(r.is_me),
    }));
    const total = Number(data?.[0]?.total_players ?? 0);
    return NextResponse.json({ rows, top: rows.slice(0, 5), total, limit, offset, hasMore: offset + rows.length < total }, {
      headers: { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=60', 'X-Content-Type-Options': 'nosniff' },
    });
  } catch {
    return NextResponse.json({ error: 'leaderboard_unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
