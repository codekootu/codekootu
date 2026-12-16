import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        // Supabase Auth passkeys are currently experimental and explicitly opt-in.
        experimental: { passkey: true },
      },
    }
  )
}
