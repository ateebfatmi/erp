import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isPublicRoute = createRouteMatcher([
  '/',
  '/features',
  '/pricing',
  '/about',
  '/contact',
  '/demo',
  '/onboarding(.*)',
  '/verify/tc(.*)',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/health',
  '/api/webhooks(.*)',
  '/api/admissions/inquiry',
]);

const handler = clerkMiddleware(async (auth, request) => {
  const hostname = request.headers.get('host') || '';

  // Extract and sanitize tenant subdomain (e.g. dpga.platformdomain.com -> dpga)
  const appDomain = process.env.NEXT_PUBLIC_APP_DOMAIN || 'platformdomain.com';
  let rawSlug = 'dpga';

  if (hostname.includes(`.${appDomain}`)) {
    rawSlug = hostname.replace(`.${appDomain}`, '').split(':')[0];
  }
  const tenantSlug = rawSlug.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'dpga';

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-tenant-slug', tenantSlug);

  if (!isPublicRoute(request)) {
    if (request.nextUrl.pathname.startsWith('/api/')) {
      const { userId } = await auth();
      if (!userId) {
        return NextResponse.json(
          { error: 'Unauthorized: Authentication required.' },
          { status: 401 }
        );
      }
    } else {
      await auth.protect();
    }
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
});

export default handler;
export const proxy = handler;

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
