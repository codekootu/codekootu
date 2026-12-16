import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public pages and API routes perform their own authorization where needed.
  // Avoid a network round-trip to Supabase on every public request.
  if (
    pathname === '/login' ||
    pathname === '/team/login' ||
    pathname.startsWith('/auth') ||
    (!pathname.startsWith('/team') && !pathname.startsWith('/portal'))
  ) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request: { headers: request.headers } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options });
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value: '', ...options });
        },
      },
    }
  );

  // getUser() validates the JWT with Supabase Auth; never trust cookie contents alone.
  const { data: { user } } = await supabase.auth.getUser();

  if (pathname.startsWith('/team')) {
    if (!user) {
      return NextResponse.redirect(new URL('/team/login', request.url));
    }

    // Authentication alone is not Team membership. Deny by default if the
    // profile is missing or the account belongs only to the public portal.
    const { data: teamProfile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError || !teamProfile?.role || teamProfile.role === 'public') {
      // Keep a valid public-portal session intact; deny only the Team route.
      return NextResponse.redirect(new URL('/team/login?error=team-access-required', request.url));
    }
  }

  if (pathname.startsWith('/portal') && !user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|html)$).*)',
  ],
};
