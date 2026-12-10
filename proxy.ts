import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const CATEGORY_PATHS: Record<string, string> = {
  bags: '/bags',
  belts: '/belts',
  wallets: '/wallets',
};

const VERCEL_HOST = 'klumit-online.vercel.app';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Pages on the vercel.app address move to the real domain. /api and /auth stay: webhooks, the
  // reminders cron and login links call this address directly.
  if (
    request.headers.get('host') === VERCEL_HOST &&
    (request.method === 'GET' || request.method === 'HEAD') &&
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/auth/')
  ) {
    return NextResponse.redirect(`https://www.klumit-online.co.il${pathname}${request.nextUrl.search}`, 308);
  }

  // הסר /en מהתחלת ה-URL אם הוא קיים
  if (pathname.startsWith('/en')) {
    const newPathname = pathname.replace(/^\/en/, '') || '/';
    const url = request.nextUrl.clone();
    url.pathname = newPathname;
    return NextResponse.redirect(url);
  }

  // Plain category tabs moved to their own pages; filtered or searched views stay on /products
  const { searchParams } = request.nextUrl;
  const categoryPath = CATEGORY_PATHS[(searchParams.get('tab') || searchParams.get('category') || '').toLowerCase()];
  if (pathname === '/products' && categoryPath && !searchParams.has('vendor') && !searchParams.has('q')) {
    const url = request.nextUrl.clone();
    url.pathname = categoryPath;
    url.searchParams.delete('tab');
    url.searchParams.delete('category');
    return NextResponse.redirect(url, 308);
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Allow the site to load locally without Supabase credentials
  if (!supabaseUrl || !supabaseAnonKey) {
    return response;
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          // הגדרת cookie expiry ארוך - 30 ימים (בשניות)
          const cookieOptions: CookieOptions = {
            ...options,
            maxAge: options.maxAge || 60 * 60 * 24 * 30, // 30 ימים
            httpOnly: options.httpOnly ?? true,
            secure: options.secure ?? process.env.NODE_ENV === 'production',
            sameSite: options.sameSite ?? 'lax',
            path: options.path ?? '/',
          };
          
          request.cookies.set({
            name,
            value,
            ...cookieOptions,
          });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({
            name,
            value,
            ...cookieOptions,
          });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value: '',
            ...options,
          });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({
            name,
            value: '',
            ...options,
          });
        },
      },
    }
  );

  // קריאה ל-getUser היא קריטית - היא זו שמרעננת את הטוקן ומפעילה את ה-cookies.set למעלה
  // הוספת error handling למניעת קריסות על שגיאות רשת
  let user = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data?.user) {
      user = data.user;
    }
  } catch (err) {
    // שגיאת רשת - לא נעצור את ה-request, פשוט נמשיך בלי user
    // זה יכול לקרות אם Supabase לא זמין או שיש בעיות רשת
    console.error('Error getting user in proxy:', err);
  }

  // הגנה על נתיבים: אם המשתמש לא מחובר ומנסה לגשת לחשבון
  if (!user && request.nextUrl.pathname.startsWith('/account')) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/login';
    return NextResponse.redirect(url);
  }

  // אם יש משתמש ומנסים לגשת ל-login (מונע את הלופ של לוגין כשיש כבר משתמש)
  if (user && request.nextUrl.pathname.startsWith('/auth/login')) {
    const url = request.nextUrl.clone();
    url.pathname = '/account';
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};

