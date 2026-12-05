'use server';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { headers } from 'next/headers';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function submitIdeaAction(data: any) {
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );

  // SECURITY: identity comes from the verified session, never from the browser payload.
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Please sign in to submit an idea.' };

  const title = str(data?.title, 150);
  const description = str(data?.description, 5000);
  if (title.length < 3 || description.length < 10) {
    return { success: false, error: 'Please provide a title and a fuller description.' };
  }

  // Grab the IP address from Next.js headers
  const headersList = headers();
  const ip = (headersList.get('x-forwarded-for') || 'Unknown IP').split(',')[0].trim();

  // SECURITY: whitelist fields; status is ALWAYS 'Received' so nobody can self-approve
  // (approved ideas now appear publicly on /projects).
  const { error } = await supabase.from('ideas').insert({
    user_id: user.id,
    title,
    description,
    category: str(data?.category, 80) || null,
    archetype: str(data?.archetype, 80) || null,
    urgency: str(data?.urgency, 40) || null,
    status: 'Received',
    ip_address: ip,
  });

  if (error) {
    return { success: false, error: 'Could not submit your idea. Please try again.' };
  }

  return { success: true };
}
