import { json } from '@/lib/christmas/api-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The 2026 event is closed; original game code and historical records remain archived. */
export async function POST() {
  return json({ error: 'event_closed', message: 'The Christmas Arcade 2026 event has ended.' }, 410);
}
